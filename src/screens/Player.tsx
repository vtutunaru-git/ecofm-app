import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEMO, SLOGAN } from '../config';
import { useContent } from '../content';
import { fmtTime, minutes } from '../lib/format';
import { fmtMin } from '../lib/schedule';
import { PHASE_TEXT } from '../MiniPlayer';
import { useNav } from '../nav';
import { isActive, usePlayer } from '../player/PlayerContext';
import { useStore } from '../store';
import { radius, space, useTheme } from '../theme';
import { Btn, Chip, Cover, Icon, IconName, PlayGlyph, PlayMark, T, Wordmark } from '../ui';

function Slider({ value, max, onSeek }: { value: number; max: number; onSeek: (s: number) => void }) {
  const t = useTheme();
  const [w, setW] = useState(1);
  const [drag, setDrag] = useState<number>();
  const v = drag ?? value;
  const at = (x: number) => Math.max(0, Math.min(1, x / w)) * max;
  const pct = max ? Math.min(100, (v / max) * 100) : 0;
  return (
    <View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 44, justifyContent: 'center' }}
        accessible accessibilityRole="adjustable" accessibilityLabel="Poziția în episod" accessibilityValue={{ text: `${fmtTime(v)} din ${fmtTime(max)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => onSeek(value + (e.nativeEvent.actionName === 'increment' ? 15 : -15))}
        onStartShouldSetResponder={() => max > 0} onMoveShouldSetResponder={() => max > 0} onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => setDrag(at(e.nativeEvent.locationX))} onResponderMove={(e) => setDrag(at(e.nativeEvent.locationX))}
        onResponderRelease={(e) => { onSeek(at(e.nativeEvent.locationX)); setDrag(undefined); }} onResponderTerminate={() => setDrag(undefined)}>
        <View pointerEvents="none" style={{ height: 6, borderRadius: 3, backgroundColor: t.inkSurface }}><View style={{ height: 6, borderRadius: 3, width: `${pct}%`, backgroundColor: t.lime }} /></View>
        <View pointerEvents="none" style={{ position: 'absolute', left: `${pct}%`, marginLeft: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: t.lime }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="small" c={t.onInkMuted}>{fmtTime(v)}</T><T v="small" c={t.onInkMuted}>{fmtTime(max)}</T></View>
    </View>
  );
}

const Tool = ({ icon, label, value, onPress, on }: { icon: IconName; label: string; value: string; onPress: () => void; on?: boolean }) => {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, paddingVertical: space.m, borderRadius: radius.m, backgroundColor: t.inkSurface, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={20} color={on ? t.lime : t.onInk} /><T v="smallStrong" c={t.onInk}>{label}</T><T v="small" c={on ? t.lime : t.onInkMuted}>{value}</T>
    </Pressable>
  );
};

export default function Player() {
  const t = useTheme();
  const nav = useNav();
  const { top, bottom } = useSafeAreaInsets();
  const p = usePlayer();
  const { alarm, quality } = useStore();
  const [sleepOpen, setSleepOpen] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!p.sleepAt) return;
    const id = setInterval(() => tick((x) => x + 1), 5000);
    return () => clearInterval(id);
  }, [p.sleepAt]);
  const live = p.mode === 'live';
  const on = isActive(p.phase);
  const { podcasts } = useContent();
  const show = podcasts.find((x) => x.id === p.episode?.showId);
  const left = p.sleepAt ? Math.max(1, Math.ceil((p.sleepAt - Date.now()) / 60000)) : 0;
  const status = PHASE_TEXT[p.phase];

  return (
    <View style={{ flex: 1, backgroundColor: t.ink, paddingTop: top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <Btn icon="chevron-down" label="Închide playerul" color={t.onInk} onPress={nav.goBack} />
        <Wordmark h={16} eco={t.lime} fm={t.onInk} />
        <Btn icon="share-2" label="Distribuie" color={t.onInk} onPress={() => Share.share({ message: live ? `Ascult ${p.slot?.show ?? 'EcoFM'} la EcoFM: https://ecofm.md/asculta-live/` : `${p.episode?.title}, la EcoFM: https://ecofm.md/category/radio/podcasturi/` }).catch(() => {})} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: bottom + space.xl, gap: space.xl }}>
        {live ? (
          <>
            <View style={{ alignItems: 'center', paddingTop: space.l }}><PlayMark size={248} phase={p.phase} onPress={p.toggleLive} label={on ? 'Oprește radioul' : 'Ascultă în direct'} /></View>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <T v="smallStrong" c={t.lime}>{p.slot ? `În direct, ${fmtMin(p.slot.start)}–${fmtMin(p.slot.end)}` : 'În direct'}</T>
              <T v="display" c={t.onInk} style={{ textAlign: 'center' }}>{p.slot?.show ?? 'Muzică la EcoFM'}</T>
              {!!p.slot?.hosts && <T v="label" c={t.onInkMuted}>cu {p.slot.hosts}</T>}
              <T v="body" c={status ? t.lime : t.onInk} accessibilityLiveRegion="polite" style={{ textAlign: 'center', paddingTop: space.s }}>
                {status ?? (p.track ? [p.track.artist, p.track.title].filter(Boolean).join(' – ') : SLOGAN)}
              </T>
            </View>
          </>
        ) : (
          <>
            <View style={{ alignItems: 'center', paddingTop: space.l }}><Cover id={show?.id ?? ''} uri={show?.image ?? ''} size={232} /></View>
            <View style={{ gap: 4 }}>
              <T v="smallStrong" c={t.lime}>{show?.title}</T>
              <T v="title" c={t.onInk}>{p.episode?.title}</T>
              {!!status && <T v="small" c={t.onInkMuted} accessibilityLiveRegion="polite">{p.phase === 'connecting' ? 'Se încarcă…' : status}</T>}
            </View>
            <View>
              <Slider value={p.position} max={p.duration} onSeek={p.seek} />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Pressable onPress={p.cycleRate} accessibilityRole="button" accessibilityLabel={`Viteză ${p.rate}`} style={{ width: 56, height: 48, justifyContent: 'center' }}><T v="label" c={t.onInk}>{String(p.rate).replace('.', ',')}×</T></Pressable>
                <Btn icon="rotate-ccw" label="Înapoi 15 secunde" color={t.onInk} size={26} onPress={() => p.seek(p.position - 15)} />
                <Pressable onPress={p.toggle} accessibilityRole="button" accessibilityLabel={on ? 'Pauză' : 'Redă'} style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: t.lime, alignItems: 'center', justifyContent: 'center' }}><PlayGlyph on={on} size={32} color={t.onLime} /></Pressable>
                <Btn icon="rotate-cw" label="Înainte 15 secunde" color={t.onInk} size={26} onPress={() => p.seek(p.position + 15)} />
                <Btn icon="radio" label="Treci la radioul în direct" color={t.onInk} style={{ width: 56 }} onPress={p.playLive} />
              </View>
            </View>
          </>
        )}

        <View style={{ gap: space.m }}>
          <View style={{ flexDirection: 'row', gap: space.s }}>
            <Tool icon="moon" label="Adormire" value={left ? `în ${left} min` : 'oprită'} on={!!left} onPress={() => setSleepOpen(!sleepOpen)} />
            <Tool icon="clock" label="Alarmă" value={alarm.on ? fmtMin(alarm.h * 60 + alarm.m) : 'oprită'} on={alarm.on} onPress={() => nav.navigate('Alarm')} />
            {live && <Tool icon="activity" label="Sunet" value={quality === "high" ? "128 kbps" : "48 kbps"} on={quality === 'low'} onPress={() => p.setQuality(quality === 'high' ? 'low' : 'high')} />}
          </View>
          {sleepOpen && (
            <View style={{ gap: space.s }}>
              <T v="small" c={t.onInkMuted}>{left ? `Redarea se oprește peste ${minutes(left)}.` : 'Oprește redarea singură după:'}</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
                {[15, 30, 45, 60, 90].map((m) => <Chip key={m} dark label={`${m} min`} on={false} onPress={() => { p.setSleep(m); setSleepOpen(false); }} />)}
                {!!left && <Chip dark label="Anulează" on onPress={() => { p.setSleep(0); setSleepOpen(false); }} />}
              </View>
            </View>
          )}
        </View>

        {live && p.next && (
          <View style={{ gap: 4 }}>
            <T v="heading" c={t.onInk}>Urmează</T>
            <T v="body" c={t.onInkMuted}>{fmtMin(p.next.start)}  {p.next.show}{p.next.hosts ? `, cu ${p.next.hosts}` : ''}</T>
          </View>
        )}
        {live && !!p.recent.length && (
          <View style={{ gap: space.s }}>
            <T v="heading" c={t.onInk}>Ce s-a auzit până acum</T>
            {p.recent.map((x, i) => <View key={i}><T v="label" c={t.onInk}>{x.title}</T>{!!x.artist && <T v="small" c={t.onInkMuted}>{x.artist}</T>}</View>)}
          </View>
        )}
        {DEMO && <T v="small" c={t.onInkMuted}>Previzualizare fără sunet. Radioul se aude în aplicația instalată.</T>}
      </ScrollView>
    </View>
  );
}
