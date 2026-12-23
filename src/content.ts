import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Content, CONTENT_URL, DEFAULT_CONTENT, DEMO } from './config';
import { fillPodcasts, mergeContent } from './lib/content';

const KEY = 'ecofm:content';
let content: Content = DEFAULT_CONTENT;
let raw = '';
const subs = new Set<() => void>();
export const getContent = () => content;
export const useContent = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), getContent, getContent);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function apply(json: string) {
  if (json === raw) return;
  content = mergeContent(DEFAULT_CONTENT, JSON.parse(json));
  raw = json;
  subs.forEach((f) => f());
}

const saved = AsyncStorage.getItem(KEY).then((s) => { if (s) apply(s); }).catch(() => {});

/** Citește aplicatie.json de pe site. Dacă lipsește sau e greșit, rămâne ultima variantă bună. */
export async function loadContent() {
  if (DEMO) return;
  await saved;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20_000);
  try {
    const r = await fetch(`${CONTENT_URL}?t=${Math.floor(Date.now() / 600_000)}`, { signal: ctl.signal });
    if (!r.ok) return;
    const file = JSON.parse((await r.text()).replace(/^\uFEFF/, ''));
    const load = async (url: string) => {
      const known = content.podcasts.find((p) => p.feed === url);
      if (known) return `<title>${esc(known.title)}</title><itunes:image href="${esc(known.image)}"/>`;
      const f = await fetch(url, { signal: ctl.signal });
      if (!f.ok) throw new Error(`HTTP ${f.status}`);
      return f.text();
    };
    const json = JSON.stringify(await fillPodcasts(file, load));
    apply(json);
    await AsyncStorage.setItem(KEY, json);
  } catch {
  } finally {
    clearTimeout(timer);
  }
}
