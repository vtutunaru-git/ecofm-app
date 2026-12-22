import { decode, stripTags } from './html';

export type Episode = {
  id: string;
  showId: string;
  title: string;
  description: string;
  date: number;
  duration: number;
  audio: string;
};

const pick = (xml: string, tag: string) => {
  const m = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'));
  if (!m) return '';
  const cdata = m[1].match(/<!\[CDATA\[([\s\S]*?)\]\]>/);
  return (cdata ? cdata[1] : decode(m[1])).trim();
};

/** „00:39:17", „39:17" sau secunde. */
export function parseDuration(s: string): number {
  if (!/^[\d:]+$/.test(s)) return 0;
  return s.split(':').reduce((acc, p) => acc * 60 + Number(p), 0);
}

export function parseFeed(xml: string, showId: string): Episode[] {
  const out: Episode[] = [];
  for (const item of xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []) {
    const audio = item.match(/<enclosure[^>]*\surl="([^"]+)"/i)?.[1];
    if (!audio) continue;
    out.push({
      id: pick(item, 'guid') || audio,
      showId,
      title: decode(pick(item, 'title')),
      description: stripTags(pick(item, 'description')),
      date: Date.parse(pick(item, 'pubDate')) || 0,
      duration: parseDuration(pick(item, 'itunes:duration')),
      audio: decode(audio).replace(/^http:/, 'https:'),
    });
  }
  return out.sort((a, b) => b.date - a.date);
}
