import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fmtDate, fmtTime, minutes } from '../src/lib/format';
import { parseHtml, stripTags, youtubeId } from '../src/lib/html';
import { parseFeed } from '../src/lib/rss';
import { FALLBACK_SCHEDULE, nextAiring, nowAndNext, parseSchedule, stationNow } from '../src/lib/schedule';

test('articol WordPress real: paragrafe, link, îngroșat', () => {
  const b = parseHtml('\n<p><strong>Ghețarii au pierdut <a href="https://wgms.ch/x/">408 miliarde</a> (WGMS).</strong></p>\n\n\n<p>Al doilea &#8211; paragraf&nbsp;aici.</p>');
  assert.equal(b.length, 2);
  assert.deepEqual((b[0] as any).spans.map((s: any) => [s.text, !!s.bold, s.href]), [['Ghețarii au pierdut ', true, undefined], ['408 miliarde', true, 'https://wgms.ch/x/'], [' (WGMS).', true, undefined]]);
  assert.equal((b[1] as any).spans[0].text, 'Al doilea – paragraf aici.');
});
test('imagini, liste, citate, YouTube; scripturile și linkurile periculoase dispar', () => {
  const b = parseHtml('<script>alert(1)</script><figure><img src="https://a/b.jpg"/><figcaption>Foto</figcaption></figure><ul><li>unu</li><li><p>doi</p></li></ul><blockquote><p>citat</p></blockquote><iframe src="https://www.youtube.com/embed/oYxNcU2TBHo?feature=oembed"></iframe><p><a href="javascript:x()">rău</a></p>');
  assert.deepEqual(b.map((x) => x.type), ['img', 'li', 'li', 'quote', 'embed', 'p']);
  assert.equal((b[0] as any).caption, 'Foto');
  assert.equal((b[4] as any).kind, 'youtube');
  assert.equal((b[5] as any).spans[0].href, undefined);
});
test('HTML stricat nu blochează aplicația', () => {
  for (const s of ['', '<p', '</p></strong>', '<p>a<b>b', '&#99999999;&bogus;', '<'.repeat(500)]) assert.ok(Array.isArray(parseHtml(s)));
  assert.equal(stripTags('<p>a <b>b</b> , c</p>'), 'a b, c');
  assert.equal(youtubeId('https://youtu.be/E--ZkYc1iMA'), 'E--ZkYc1iMA');
});
test('flux RSS de podcast', () => {
  const e = parseFeed(`<rss><channel><title>X</title><item><title><![CDATA[Vechi]]></title><guid>1</guid><pubDate>Tue, 08 Dec 2026 10:00:00 GMT</pubDate><enclosure url="https://x/a.mp3?a=1&amp;b=2" type="audio/mpeg"/><itunes:duration>39:17</itunes:duration></item>
  <item><title>RETRO Altfel &#124; 12 martie</title><guid isPermaLink="false">2</guid><pubDate>Tue, 22 Dec 2026 10:00:00 GMT</pubDate><enclosure length="1" url="http://x/b.mp3"></enclosure><itunes:duration>01:01:03</itunes:duration></item><item><title>fără audio</title></item></channel></rss>`, 's');
  assert.deepEqual(e.map((x) => [x.title, x.duration, x.audio]), [['RETRO Altfel | 12 martie', 3663, 'https://x/b.mp3'], ['Vechi', 2357, 'https://x/a.mp3?a=1&b=2']]);
});
test('grila: emisiunea curentă și următoarea, la ora Chișinăului', () => {
  const marti = new Date('2026-12-22T21:08:00+02:00');
  assert.deepEqual(stationNow(marti), { day: 1, min: 1268 });
  const r = nowAndNext(FALLBACK_SCHEDULE, marti);
  assert.equal(r.now?.show, 'Intersecții');
  assert.equal(r.next?.show, 'Insomnia');
  const luni = nowAndNext(FALLBACK_SCHEDULE, new Date('2026-12-21T18:15:00+02:00'));
  assert.equal(luni.now?.show, 'Între DA și NU');
  assert.equal(nowAndNext(FALLBACK_SCHEDULE, new Date('2026-12-26T13:10:00+02:00')).now, undefined);
  const dum = nowAndNext(FALLBACK_SCHEDULE, new Date('2026-12-27T23:00:00+02:00'));
  assert.equal(dum.next?.day, 0);
});
test('memento: ora corectă, inclusiv peste schimbarea orei', () => {
  const s = { day: 0, start: 18 * 60 + 10 };
  assert.equal(nextAiring(s, new Date('2026-12-22T21:08:00+02:00')).toISOString(), '2026-12-28T16:10:00.000Z');
  assert.equal(nextAiring(s, new Date('2027-03-27T12:00:00+02:00')).toISOString(), '2027-03-29T15:10:00.000Z');
});
test('grila goală sau lipsă nu strică nimic', () => {
  assert.deepEqual(parseSchedule({}), []);
  assert.deepEqual(nowAndNext([]), {});
});
test('formate în română', () => {
  assert.deepEqual([1, 5, 19, 20, 45, 101, 120].map(minutes), ['un minut', '5 minute', '19 minute', '20 de minute', '45 de minute', '101 minute', '120 de minute']);
  assert.equal(fmtTime(3663), '1:01:03');
  assert.equal(fmtTime(2357), '39:17');
  assert.equal(fmtDate('2026-12-22T08:00:00'), '22 decembrie 2026');
});
