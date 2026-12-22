/**
 * Supraveghetorul fluxului live.
 *
 * Android oprește temporizatoarele JavaScript când ecranul e stins, așa că aici nu există
 * niciun setTimeout: totul avansează prin tick(), chemat de evenimentele playerului nativ.
 */
export type LivePhase = 'idle' | 'connecting' | 'playing' | 'reconnecting' | 'offline' | 'paused';

export type PlayerSignal = {
  playing: boolean;
  buffering: boolean;
  /** Playerul a ieșit din redare fără să ceară cineva: eroare sau sfârșit de flux. */
  dropped: boolean;
};

type Deps = {
  open: (url: string) => void;
  resume: () => void;
  pause: () => void;
  urls: () => string[];
  onPhase: (phase: LivePhase) => void;
  now?: () => number;
};

export const CONNECT_TIMEOUT = 12_000;
export const STALL_TIMEOUT = 8_000;
const SETTLE = 1_000;
const STABLE_AFTER = 20_000;
const STALE_BUFFER = 20_000;
const OFFLINE_PROBE = 30_000;
const BACKOFF = [500, 1_000, 2_000, 4_000, 8_000, 15_000, 30_000];

export class LiveSupervisor {
  phase: LivePhase = 'idle';
  attempt = 0;
  private wanted = false;
  private online = true;
  private openedAt = 0;
  private stalledAt = 0;
  private playingSince = 0;
  private pausedAt = 0;
  private retryAt = 0;

  constructor(private d: Deps) {}

  private now() {
    return this.d.now ? this.d.now() : Date.now();
  }
  private set(p: LivePhase) {
    if (p === this.phase) return;
    this.phase = p;
    this.d.onPhase(p);
  }

  play() {
    this.wanted = true;
    this.attempt = 0;
    const t = this.now();
    if (this.phase === 'paused' && t - this.pausedAt < STALE_BUFFER) {
      this.openedAt = t;
      this.stalledAt = 0;
      this.set('connecting');
      this.d.resume();
      return;
    }
    this.connect('connecting');
  }

  pause() {
    this.wanted = false;
    this.retryAt = 0;
    this.pausedAt = this.now();
    this.d.pause();
    this.set('paused');
  }

  /** Se trece la un episod: supraveghetorul se dă la o parte. */
  release() {
    this.wanted = false;
    this.retryAt = 0;
    this.set('idle');
  }

  setOnline(online: boolean) {
    const back = online && !this.online;
    this.online = online;
    if (!this.wanted) return;
    if (back && this.phase !== 'playing') {
      this.attempt = 0;
      this.connect('reconnecting');
    }
  }

  signal(s: PlayerSignal) {
    const t = this.now();
    if (!this.wanted) {
      // Redare pornită din ecranul de blocare, din căști sau după un apel telefonic.
      if (s.playing && !s.buffering && this.phase === 'paused') {
        if (t - this.pausedAt > STALE_BUFFER) return this.play();
        this.wanted = true;
        this.playingSince = t;
        this.set('playing');
      }
      return;
    }
    if (s.dropped) {
      if (!this.retryAt && t - this.openedAt >= SETTLE) this.scheduleRetry();
      return this.tick();
    }
    if (this.retryAt) return this.tick();
    if (s.playing && !s.buffering) {
      this.stalledAt = 0;
      if (this.phase !== 'playing') this.playingSince = t;
      this.set('playing');
    } else if (s.buffering) {
      if (this.phase === 'playing' && !this.stalledAt) this.stalledAt = t;
    } else if (this.phase === 'playing') {
      // Oprit de utilizator din notificare sau de un apel telefonic.
      this.wanted = false;
      this.pausedAt = t;
      this.set('paused');
      return;
    }
    this.tick();
  }

  tick() {
    if (!this.wanted) return;
    const t = this.now();
    if (this.retryAt) {
      if (t >= this.retryAt) this.connect('reconnecting');
      return;
    }
    if (this.phase === 'playing') {
      if (this.stalledAt && t - this.stalledAt > STALL_TIMEOUT) this.scheduleRetry();
      else if (!this.stalledAt && t - this.playingSince > STABLE_AFTER) this.attempt = 0;
    } else if (t - this.openedAt > CONNECT_TIMEOUT) {
      this.scheduleRetry();
    }
  }

  private scheduleRetry() {
    const t = this.now();
    this.stalledAt = 0;
    if (this.online) {
      this.retryAt = t + BACKOFF[Math.min(this.attempt, BACKOFF.length - 1)];
      this.attempt++;
      this.set('reconnecting');
    } else {
      this.retryAt = t + OFFLINE_PROBE;
      this.set('offline');
    }
  }

  private connect(phase: LivePhase) {
    const urls = this.d.urls();
    this.retryAt = 0;
    this.stalledAt = 0;
    this.openedAt = this.now();
    this.set(phase);
    // Două încercări pe fluxul ales, apoi două pe celălalt.
    this.d.open(urls[Math.floor(this.attempt / 2) % urls.length]);
  }
}
