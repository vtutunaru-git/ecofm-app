import type { Content } from '../config';
import { parseChannel } from './rss';

const https = (u: unknown): u is string => typeof u === 'string' && /^https:\/\/\S+$/.test(u);
const text = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
const list = (x: any, ok: (i: any) => boolean, key: string) => {
  if (!Array.isArray(x)) return null;
  const seen = new Set();
  const good = x.filter((i) => i && ok(i) && !seen.has(i[key]) && seen.add(i[key]));
  return good.length ? good : null;
};
const cat = (i: any) => Number.isInteger(i.id) && i.id > 0 && text(i.name);

/** Pentru un show nou ajunge linkul RSS: id-ul, titlul și coperta se completează din flux. */
export async function fillPodcasts(j: any, load: (url: string) => Promise<string>): Promise<any> {
  if (!Array.isArray(j?.podcasts)) return j;
  const podcasts = await Promise.all(
    j.podcasts.map(async (x: any) => {
      const p = typeof x === 'string' ? { feed: x } : x;
      if (!p || !https(p.feed)) return null;
      const out = { ...p, id: text(p.id) ? p.id : p.feed };
      if (text(p.title) && https(p.image)) return out;
      try {
        const c = parseChannel(await load(p.feed));
        return { ...out, title: text(p.title) ? p.title : c.title, image: https(p.image) ? p.image : c.image };
      } catch {
        return null;
      }
    }),
  );
  return { ...j, podcasts };
}

/** Ia din fișier doar ce e scris corect; pentru rest rămân valorile din aplicație. */
export function mergeContent(base: Content, j: any): Content {
  if (!j || typeof j !== 'object') return base;
  const c = j.contact ?? {};
  return {
    podcasts: list(j.podcasts, (i) => text(i.id) && text(i.title) && https(i.feed) && https(i.image), 'id') ?? base.podcasts,
    videoShows: list(j.videoShows, cat, 'id') ?? base.videoShows,
    newsCategories: list(j.newsCategories, cat, 'id') ?? base.newsCategories,
    frequencies: list(j.frequencies, (i) => text(i.city) && text(i.mhz), 'city') ?? base.frequencies,
    contact: {
      email: text(c.email) && c.email.includes('@') ? c.email : base.contact.email,
      phoneLabel: text(c.phoneLabel) && text(c.phone) ? c.phoneLabel : base.contact.phoneLabel,
      phone: text(c.phoneLabel) && text(c.phone) ? c.phone.replace(/[^\d+]/g, '') : base.contact.phone,
      address: text(c.address) ? c.address : base.contact.address,
    },
  };
}
