/** Transformă HTML-ul articolelor WordPress în blocuri native. Fără WebView. */
export type Span = { text: string; bold?: boolean; italic?: boolean; href?: string };
export type Block =
  | { type: 'p' | 'h' | 'quote' | 'li'; spans: Span[] }
  | { type: 'img'; src: string; caption?: string }
  | { type: 'embed'; kind: 'youtube' | 'audio' | 'web'; url: string };

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—',
  bdquo: '„', rdquo: '”', ldquo: '“', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', shy: '',
};

export function decode(s: string): string {
  return s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e: string) => {
    if (e[0] !== '#') return NAMED[e] ?? m;
    const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });
}

export const stripTags = (s: string) =>
  decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').replace(/ ([,.!?;:])/g, '$1').trim();

const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? decode(m[2] ?? m[3] ?? '') : undefined;
};

export const safeUrl = (u?: string) => (u && /^(https?:|mailto:|tel:)/i.test(u) ? u : undefined);

export function youtubeId(url: string) {
  return url.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:.*&)?v=|shorts\/)|youtu\.be\/)([\w-]{11})/)?.[1];
}

export function parseHtml(html: string): Block[] {
  const out: Block[] = [];
  let spans: Span[] = [];
  let type: 'p' | 'h' | 'quote' | 'li' = 'p';
  let bold = 0;
  let italic = 0;
  let quote = 0;
  let caption = false;
  const links: (string | undefined)[] = [];

  const flush = () => {
    if (spans.length) {
      spans[0] = { ...spans[0], text: spans[0].text.replace(/^\s+/, '') };
      const last = spans.length - 1;
      spans[last] = { ...spans[last], text: spans[last].text.replace(/\s+$/, '') };
      const kept = spans.filter((s) => s.text);
      const prev = out[out.length - 1];
      if (kept.length) {
        if (caption && prev?.type === 'img') prev.caption = kept.map((s) => s.text).join('');
        else out.push({ type, spans: kept });
      }
    }
    spans = [];
  };

  const clean = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, '');
  for (const tok of clean.match(/<[^>]+>|[^<]+/g) ?? []) {
    if (tok[0] !== '<') {
      const text = decode(tok).replace(/\s+/g, ' ');
      if (text === ' ' && !spans.length) continue;
      spans.push({
        text,
        ...(bold > 0 && { bold: true }),
        ...(italic > 0 && { italic: true }),
        ...(links[links.length - 1] && { href: links[links.length - 1] }),
      });
      continue;
    }
    const m = tok.match(/^<(\/)?([a-z][\w-]*)/i);
    if (!m) continue;
    const close = !!m[1];
    const name = m[2].toLowerCase();
    const step = close ? -1 : 1;
    if (name === 'strong' || name === 'b') bold = Math.max(0, bold + step);
    else if (name === 'em' || name === 'i') italic = Math.max(0, italic + step);
    else if (name === 'a') close ? links.pop() : links.push(safeUrl(attr(tok, 'href')));
    else if (name === 'br') spans.length && spans.push({ text: '\n' });
    else if (name === 'img') {
      flush();
      const src = safeUrl(attr(tok, 'data-src') ?? attr(tok, 'src'));
      if (src) out.push({ type: 'img', src });
    } else if (name === 'iframe' || (name === 'source' && !close)) {
      flush();
      const url = safeUrl(attr(tok, 'data-src') ?? attr(tok, 'src'));
      if (!close && url)
        out.push({
          type: 'embed',
          kind: youtubeId(url) ? 'youtube' : /\.(mp3|m4a|aac)|spotify|podcasts\.apple/i.test(url) ? 'audio' : 'web',
          url,
        });
    } else if (name === 'figcaption') {
      flush();
      caption = !close;
    } else if (name === 'blockquote') {
      flush();
      quote = Math.max(0, quote + step);
      type = quote ? 'quote' : 'p';
    } else if (/^(p|div|h[1-6]|li|ul|ol|figure|section|table|tr|td)$/.test(name)) {
      flush();
      if (close) type = quote ? 'quote' : 'p';
      else type = /^h\d/.test(name) ? 'h' : name === 'li' ? 'li' : name === 'p' && (type as string) === 'li' ? 'li' : quote ? 'quote' : 'p';
    }
  }
  flush();
  return out;
}
