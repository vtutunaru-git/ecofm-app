import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { Quality } from './config';
import type { Post } from './lib/api';
import type { Slot } from './lib/schedule';

export type Alarm = { on: boolean; h: number; m: number; days: number[] };
export type Reminder = Pick<Slot, 'day' | 'start' | 'show'> & { at?: string; missingSince?: number };
export type Look = 'auto' | 'light' | 'dark';
export type State = {
  quality: Quality;
  look: Look;
  alarm: Alarm;
  reminders: Record<string, Reminder>;
  alerts: boolean;
  seenAlerts: number[];
  saved: Post[];
  positions: Record<string, number>;
};

const KEY = 'ecofm:v1';
let state: State = {
  quality: 'high', look: 'auto', alarm: { on: false, h: 7, m: 0, days: [0, 1, 2, 3, 4] },
  reminders: {}, alerts: false, seenAlerts: [], saved: [], positions: {},
};
const subs = new Set<() => void>();
export const getState = () => state;
export const ready = AsyncStorage.getItem(KEY)
  .then((s) => {
    if (s) state = { ...state, ...JSON.parse(s) };
    subs.forEach((f) => f());
  })
  .catch(() => {});

export function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
  return AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}
export const useStore = () =>
  useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), getState, getState);

export function toggleSaved(p: Post) {
  const has = state.saved.some((x) => x.id === p.id);
  setState({ saved: has ? state.saved.filter((x) => x.id !== p.id) : [p, ...state.saved].slice(0, 60) });
}
export function savePosition(id: string, sec: number) {
  const { [id]: _, ...rest } = state.positions;
  const keep = Object.entries(rest).slice(-59);
  setState({ positions: Object.fromEntries(sec > 5 ? [...keep, [id, Math.floor(sec)]] : keep) });
}
