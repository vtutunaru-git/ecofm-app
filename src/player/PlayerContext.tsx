import NetInfo from '@react-native-community/netinfo';
import { AudioPlayer, AudioStatus, createAudioPlayer, requestNotificationPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { DEMO, SLOGAN, STREAMS, Quality } from '../config';
import { getContent, loadContent } from '../content';
import { nowPlaying, schedule, Track } from '../lib/api';
import { LivePhase, LiveSupervisor } from '../lib/reconnect';
import type { Episode } from '../lib/rss';
import { FALLBACK_SCHEDULE, nowAndNext, Slot } from '../lib/schedule';
import { syncReminders } from '../notify';
import { getState, ready, savePosition, setState } from '../store';

export type Phase = LivePhase | 'error';
type Ctx = {
  mode: 'live' | 'episode';
  phase: Phase;
  episode?: Episode;
  position: number;
  duration: number;
  rate: number;
  track: Track | null;
  recent: Track[];
  slots: Slot[];
  slot?: Slot;
  next?: Slot;
  reloadSchedule: () => Promise<void>;
  sleepAt: number;
  toggleLive: () => void;
  playLive: () => void;
  playEpisode: (e: Episode) => void;
  toggle: () => void;
  seek: (s: number) => void;
  cycleRate: () => void;
  setQuality: (q: Quality) => void;
  setSleep: (minutes: number) => void;
};
const C = createContext<Ctx>(null!);
export const usePlayer = () => useContext(C);

export const isActive = (p: Phase) => p !== 'idle' && p !== 'paused' && p !== 'error';
const RATES = [1, 1.25, 1.5, 2, 0.8];
const STATION = { title: 'EcoFM în direct', artist: SLOGAN };

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<'live' | 'episode'>('live');
  const [phase, setPhase] = useState<Phase>('idle');
  const [episode, setEpisode] = useState<Episode>();
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [track, setTrack] = useState<Track | null>(null);
  const [recent, setRecent] = useState<Track[]>([]);
  const [slots, setSlots] = useState<Slot[]>(FALLBACK_SCHEDULE);
  const [minute, setMinute] = useState(0);
  const [sleepAt, setSleepAt] = useState(0);

  const player = useRef<AudioPlayer | null>(null);
  const sup = useRef<LiveSupervisor>(null!);
  const live = useRef({ mode, episode, sleepAt: 0, startAt: 0, savedAt: 0, metaAt: 0, gridAt: 0, rate: 1, position: 0, finished: false });
  live.current.mode = mode;
  live.current.episode = episode;

  const ensure = useCallback(() => {
    if (!player.current) {
      player.current = createAudioPlayer(null, { updateInterval: 500, keepAudioSessionActive: true });
      player.current.addListener('playbackStatusUpdate', (s) => onStatus.current(s));
    }
    return player.current;
  }, []);

  if (!sup.current) {
    sup.current = new LiveSupervisor({
      open: (url) => {
        if (DEMO) return;
        const p = ensure();
        p.replace({ uri: url });
        p.setPlaybackRate(1);
        p.play();
        p.setActiveForLockScreen(true, STATION, { isLiveStream: true });
        live.current.metaAt = 0;
      },
      resume: () => player.current?.play(),
      pause: () => player.current?.pause(),
      urls: () => {
        const q = getState().quality;
        return [STREAMS[q], STREAMS[q === 'high' ? 'low' : 'high']];
      },
      onPhase: (p) => live.current.mode === 'live' && setPhase(p),
    });
  }

  const reloadSchedule = useCallback(async () => {
    live.current.gridAt = Date.now();
    const r = await schedule().catch(() => null);
    if (!r) return;
    setSlots(r.data);
    if (!r.stale && !DEMO) await syncReminders(r.data).catch(() => {});
  }, []);

  const refreshMeta = useCallback(async () => {
    live.current.metaAt = Date.now();
    try {
      const { now, recent } = await nowPlaying();
      if (now) setTrack(now);
      setRecent(recent);
      if (now && live.current.mode === 'live')
        player.current?.updateLockScreenMetadata({ title: now.title, artist: now.artist || STATION.title });
    } catch {}
  }, []);

  const pauseAll = useCallback(() => {
    if (live.current.mode === 'live') sup.current.pause();
    else {
      player.current?.pause();
      setPhase('paused');
    }
  }, []);

  /** Bate la fiecare eveniment nativ, deci și cu ecranul stins. */
  const heartbeat = useCallback(() => {
    const l = live.current;
    if (l.sleepAt && Date.now() >= l.sleepAt) {
      l.sleepAt = 0;
      setSleepAt(0);
      pauseAll();
      return;
    }
    if (l.mode === 'live') {
      sup.current.tick();
      if (sup.current.phase === 'playing' && Date.now() - l.metaAt > 20_000) refreshMeta();
    }
  }, [pauseAll, refreshMeta]);

  const onStatus = useRef<(s: AudioStatus) => void>(() => {});
  onStatus.current = (s) => {
    const l = live.current;
    const dropped = !!s.error || !!s.didJustFinish || s.playbackState === 'idle' || s.playbackState === 'ended' || s.playbackState === 'failed';
    if (l.mode === 'live') sup.current.signal({ playing: s.playing, buffering: s.isBuffering, dropped });
    else if (l.episode) {
      if (l.startAt && s.isLoaded) {
        const at = l.startAt;
        l.startAt = 0;
        player.current?.seekTo(at).catch(() => {});
      }
      if (s.duration > 0) setDuration(s.duration);
      if (s.isLoaded && !l.startAt) {
        setPosition(s.currentTime);
        l.position = s.currentTime;
      }
      if (s.didJustFinish) {
        l.finished = true;
        savePosition(l.episode.id, 0);
        setPhase('paused');
      } else if (s.error) {
        setPhase('error');
      } else if (s.isBuffering && s.playing) setPhase('connecting');
      else if (s.playing) {
        setPhase('playing');
        if (Date.now() - l.savedAt > 10_000) {
          l.savedAt = Date.now();
          savePosition(l.episode.id, s.currentTime);
        }
      } else if (s.isLoaded) setPhase((p) => (p === 'error' ? p : 'paused'));
    }
    heartbeat();
  };

  useEffect(() => {
    if (!DEMO)
      setAudioModeAsync({
        playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix',
        allowsRecording: false, shouldRouteThroughEarpiece: false,
      }).catch(() => {});
    reloadSchedule();
    loadContent();
    refreshMeta();
    const net = NetInfo.addEventListener((n) => sup.current.setOnline(n.isConnected !== false));
    const beat = setInterval(heartbeat, 1000);
    const clock = setInterval(() => setMinute((m) => m + 1), 30_000);
    const app = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      setMinute((m) => m + 1);
      refreshMeta();
      if (Date.now() - live.current.gridAt > 10 * 60_000) {
        reloadSchedule();
        loadContent();
      }
    });
    return () => {
      net();
      clearInterval(beat);
      clearInterval(clock);
      app.remove();
      player.current?.remove();
      player.current = null;
    };
  }, [heartbeat, refreshMeta, reloadSchedule]);

  // Previzualizarea din browser nu are sunet: simulăm doar pornirea.
  useEffect(() => {
    if (!DEMO || phase !== 'connecting') return;
    const t = setTimeout(() => (mode === 'live' ? sup.current.signal({ playing: true, buffering: false, dropped: false }) : setPhase('playing')), 900);
    return () => clearTimeout(t);
  }, [phase, mode]);
  useEffect(() => {
    if (!DEMO || mode !== 'episode' || phase !== 'playing') return;
    const t = setInterval(() => setPosition((p) => p + rate), 1000);
    return () => clearInterval(t);
  }, [mode, phase, rate]);

  const askNotif = () => {
    // Fără acest acord, Android 13+ nu arată comenzile în ecranul de blocare.
    if (Platform.OS === 'android') requestNotificationPermissionsAsync().catch(() => {});
  };

  const playLive = useCallback(() => {
    askNotif();
    const l = live.current;
    if (l.mode === 'episode' && l.episode && !l.finished) savePosition(l.episode.id, l.position);
    l.mode = 'live';
    setMode('live');
    ready.then(() => sup.current.play());
  }, []);

  const playEpisode = useCallback((e: Episode) => {
    askNotif();
    const l = live.current;
    if (l.mode === 'episode' && l.episode && l.episode.id !== e.id && !l.finished) savePosition(l.episode.id, l.position);
    l.mode = 'episode';
    l.episode = e;
    l.finished = false;
    l.startAt = getState().positions[e.id] ?? 0;
    l.position = l.startAt;
    sup.current.release();
    setMode('episode');
    setEpisode(e);
    setPosition(l.startAt);
    setDuration(e.duration);
    setPhase('connecting');
    if (DEMO) return;
    const p = ensure();
    const show = getContent().podcasts.find((x) => x.id === e.showId);
    p.replace({ uri: e.audio });
    p.setPlaybackRate(l.rate);
    p.play();
    p.setActiveForLockScreen(true, { title: e.title, artist: show?.title ?? 'EcoFM', artworkUrl: show?.image }, { showSeekBackward: true, showSeekForward: true });
  }, [ensure]);

  const toggleLive = useCallback(() => {
    if (live.current.mode === 'live' && isActive(sup.current.phase)) sup.current.pause();
    else playLive();
  }, [playLive]);

  const toggle = useCallback(() => {
    const l = live.current;
    if (l.mode === 'live') return toggleLive();
    if (isActive(phase)) {
      pauseAll();
      if (l.episode) savePosition(l.episode.id, l.position);
    } else if (phase === 'error' || l.finished) {
      if (l.episode) playEpisode(l.episode);
    } else {
      setPhase('connecting');
      player.current?.play();
    }
  }, [phase, pauseAll, playEpisode, toggleLive]);

  const seek = useCallback((s: number) => {
    const to = Math.max(0, duration ? Math.min(s, duration - 1) : s);
    setPosition(to);
    live.current.position = to;
    player.current?.seekTo(to).catch(() => {});
  }, [duration]);

  const cycleRate = useCallback(() => {
    const r = RATES[(RATES.indexOf(live.current.rate) + 1) % RATES.length];
    live.current.rate = r;
    setRate(r);
    if (live.current.mode === 'episode') player.current?.setPlaybackRate(r);
  }, []);

  const setQuality = useCallback((q: Quality) => {
    setState({ quality: q });
    if (live.current.mode === 'live' && isActive(sup.current.phase)) sup.current.play();
  }, []);

  const setSleep = useCallback((min: number) => {
    const at = min ? Date.now() + min * 60_000 : 0;
    live.current.sleepAt = at;
    setSleepAt(at);
  }, []);

  const { now: slot, next } = useMemo(() => nowAndNext(slots), [slots, minute]);
  return (
    <C.Provider value={{ mode, phase, episode, position, duration, rate, track, recent, slots, slot, next, reloadSchedule, sleepAt, toggleLive, playLive, playEpisode, toggle, seek, cycleRate, setQuality, setSleep }}>
      {children}
    </C.Provider>
  );
}
