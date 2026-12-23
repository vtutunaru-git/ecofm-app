import type { Reminder } from '../store';
import { nextAiring, Slot } from './schedule';

const WEEK = 7 * 1440;
const FORGET = 14 * 86_400_000;
const pos = (x: { day: number; start: number }) => x.day * 1440 + x.start;

/** Ora locală a telefonului la care trebuie să sune; se schimbă și odată cu fusul orar. */
export function localKey(s: Pick<Slot, 'day' | 'start'>, now = new Date()) {
  const d = nextAiring(s, now);
  return `${d.getDay()}-${d.getHours()}-${d.getMinutes()}`;
}

/**
 * Potrivește memento-urile cu grila nouă: aceeași emisiune, cel mai apropiat interval.
 * O emisiune absentă din grilă e păstrată 14 zile, pentru săptămânile cu program special.
 */
export function planReminders(old: Record<string, Reminder>, slots: Slot[], now = new Date()): Record<string, Reminder> {
  const out: Record<string, Reminder> = {};
  const put = (s: Slot) => (out[s.id] = { day: s.day, start: s.start, show: s.show, at: localKey(s, now) });
  const moved: [string, Reminder][] = [];
  for (const [id, r] of Object.entries(old)) {
    const same = slots.find((s) => s.id === id && s.show === r.show);
    if (same) put(same);
    else moved.push([id, r]);
  }
  for (const [id, r] of moved) {
    const dist = (s: Slot) => {
      const d = Math.abs(pos(s) - pos(r));
      return Math.min(d, WEEK - d) + (s.day === r.day ? 0 : WEEK);
    };
    const free = slots.filter((s) => s.show === r.show && !out[s.id]).sort((a, b) => dist(a) - dist(b));
    if (free[0]) put(free[0]);
    else if (!slots.some((s) => s.show === r.show) && !out[id]) {
      const since = r.missingSince ?? now.getTime();
      if (now.getTime() - since < FORGET) out[id] = { ...r, at: localKey(r, now), missingSince: since };
    }
  }
  return out;
}
