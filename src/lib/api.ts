import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEMO, NOT_A_TRACK, PodcastDef, SITE, STREAM_STATUS } from '../config';
import * as demo from '../demo';
import { decode, stripTags } from './html';
import { Episode, parseFeed } from './rss';
import { FALLBACK_SCHEDULE, parseSchedule, Slot } from './schedule';

export type Post = {
  id: number;
  title: string;
  excerpt: string;
  html: string;
  link: string;
  date: string;
  categories: number[];
  image?: string | number;
};
export type Track = { artist: string; title: string };

async function get(url: string, ms = 12_000): Promise<Response> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r;
  } finally {
    clearTimeout(t);
  }
}

export type Loaded<T> = { data: T; stale: boolean };

/** Rețea întâi; dacă pică, ultima versiune salvată pe telefon. */
async function cached<T>(key: string, load: () => Promise<T>): Promise<Loaded<T>> {
  try {
    const data = await load();
    AsyncStorage.setItem('c:' + key, JSON.stringify(data)).catch(() => {});
    return { data, stale: false };
  } catch (e) {
    const old = await AsyncStorage.getItem('c:' + key).catch(() => null);
    if (old) return { data: JSON.parse(old), stale: true };
    throw e;
  }
}

export function mapPost(p: any): Post {
  const media = p._embedded?.['wp:featuredmedia']?.[0];
  return {
    id: p.id,
    title: decode(p.title?.rendered ?? '').trim(),
    excerpt: stripTags(p.excerpt?.rendered ?? ''),
    html: p.content?.rendered ?? '',
    link: p.link,
    date: p.date,
    categories: p.categories ?? [],
    image: media?.media_details?.sizes?.medium_large?.source_url ?? media?.source_url,
  };
}

const FIELDS = '_fields=id,date,link,title,excerpt,content,categories,_links,_embedded&_embed=wp:featuredmedia';
export const PAGE = 12;

export async function posts(category: number, page = 1, search = ''): Promise<Loaded<Post[]>> {
  if (DEMO) return { data: page > 1 ? [] : demo.posts(category, search), stale: false };
  const url =
    `${SITE}/wp-json/wp/v2/posts?categories=${category}&per_page=${PAGE}&page=${page}&${FIELDS}` +
    (search ? `&search=${encodeURIComponent(search)}` : '');
  const load = async () => (await (await get(url)).json()).map(mapPost) as Post[];
  return page === 1 && !search ? cached(`posts:${category}`, load) : { data: await load(), stale: false };
}

/** Articolele fixate de redacție („Stick to the top of the blog"): sursa alertelor. */
export async function stickyPosts(): Promise<Post[]> {
  const url = `${SITE}/wp-json/wp/v2/posts?sticky=true&per_page=3&_fields=id,date,link,title,excerpt,categories`;
  return (await (await get(url)).json()).map(mapPost);
}

export async function post(id: number): Promise<Post> {
  return mapPost(await (await get(`${SITE}/wp-json/wp/v2/posts/${id}?${FIELDS}`)).json());
}

export async function episodes(p: PodcastDef): Promise<Loaded<Episode[]>> {
  if (DEMO) return { data: demo.episodes(p.id), stale: false };
  return cached(`feed:${p.id}`, async () => parseFeed(await (await get(p.feed, 20_000)).text(), p.id));
}

export async function schedule(): Promise<Loaded<Slot[]>> {
  if (DEMO) return { data: FALLBACK_SCHEDULE, stale: false };
  try {
    return await cached('schedule', async () => {
      const s = parseSchedule(await (await get(`${SITE}/wp-json/radio/schedule`)).json());
      if (!s.length) throw new Error('grilă goală');
      return s;
    });
  } catch {
    return { data: FALLBACK_SCHEDULE, stale: true };
  }
}

export function parseTrack(raw: string): Track | null {
  const s = decode(raw).replace(/\uFFFD/g, '').replace(/\s+/g, ' ').trim();
  if (!s || NOT_A_TRACK.some((r) => r.test(s))) return null;
  const i = s.indexOf(' - ');
  return i < 0 ? { artist: '', title: s } : { artist: s.slice(0, i).trim(), title: s.slice(i + 3).trim() };
}

export function parseStatus(json: any): { now: Track | null; recent: Track[] } {
  const src = json?.icestats?.source;
  const list: any[] = Array.isArray(src) ? src : src ? [src] : [];
  const live = list.find((s) => /\/ecoFM$/.test(s.listenurl)) ?? list.find((s) => s.title);
  const history = (live?.playlist?.trackList ?? []).map((t: any) => parseTrack(String(t?.title ?? '')));
  const now = parseTrack(String(live?.title ?? ''));
  const recent: Track[] = [];
  for (const t of history.reverse() as (Track | null)[]) {
    if (!t || (now && t.title === now.title && t.artist === now.artist)) continue;
    if (!recent.some((r) => r.title === t.title && r.artist === t.artist)) recent.push(t);
  }
  return { now, recent };
}

export async function nowPlaying() {
  if (DEMO) return demo.nowPlaying;
  return parseStatus(await (await get(STREAM_STATUS, 8_000)).json());
}
