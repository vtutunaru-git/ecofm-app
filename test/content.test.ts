import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DEFAULT_CONTENT as D } from '../src/config';
import { fillPodcasts, mergeContent } from '../src/lib/content';
import { planReminders } from '../src/lib/reminders';
import { FALLBACK_SCHEDULE as G } from '../src/lib/schedule';

const now = new Date('2026-12-23T00:31:00+02:00');
const slot = G.find((s) => s.show === 'Între DA și NU' && s.day === 0)!;
const r = { day: slot.day, start: slot.start, show: slot.show };

test('fișierul livrat pentru site este identic cu valorile din aplicație', () => {
  assert.deepEqual(mergeContent(D, JSON.parse(readFileSync('aplicatie.json', 'utf8'))), D);
  assert.deepEqual(JSON.parse(readFileSync('aplicatie.json', 'utf8')), D);
});
test('un podcast nou apare, intrările greșite sunt ignorate', () => {
  const nou = { id: 'nou', title: 'Podcast nou', feed: 'https://anchor.fm/s/x/podcast/rss', image: 'https://a/b.jpg' };
  const c = mergeContent(D, { podcasts: [nou, { id: 'rau', title: 'x', feed: 'javascript:1', image: '' }, null, nou], contact: { phone: '+373 22 000 000', phoneLabel: '022 000 000' } });
  assert.deepEqual(c.podcasts, [nou]);
  assert.equal(c.contact.phone, '+37322000000');
  assert.equal(c.contact.email, D.contact.email);
  assert.equal(c.videoShows, D.videoShows);
});
test('fișier gol sau stricat: rămân listele din aplicație', () => {
  for (const x of [null, 5, [], {}, { podcasts: [] }, { podcasts: 'x', contact: 3 }]) assert.deepEqual(mergeContent(D, x), D);
});
test('memento: emisiunea mutată la altă oră', () => {
  const g = G.map((s) => (s.id === slot.id ? { ...s, id: '0-1140', start: 1140 } : s));
  assert.deepEqual(Object.keys(planReminders({ [slot.id]: r }, g, now)), ['0-1140']);
});
test('memento: grila neschimbată nu schimbă nimic', () => {
  const a = planReminders({ [slot.id]: r }, G, now);
  assert.deepEqual(planReminders(a, G, now), a);
});
test('memento: alt program pe același interval nu preia memento-ul', () => {
  const g = G.filter((s) => s.show !== slot.show).concat({ ...slot, show: 'Altceva' });
  const a = planReminders({ [slot.id]: r }, g, now);
  assert.equal(a[slot.id].show, slot.show);
  assert.deepEqual(planReminders(a, g, new Date(now.getTime() + 15 * 86400000)), {});
});
test('memento: două zile ale aceleiași emisiuni nu se contopesc', () => {
  const g = G.map((s) => (s.show === slot.show ? { ...s, id: `${s.day}-1140`, start: 1140 } : s));
  assert.deepEqual(Object.keys(planReminders({ '0-1090': r, '2-1090': { ...r, day: 2 } }, g, now)).sort(), ['0-1140', '2-1140']);
});
test('show nou: ajunge linkul RSS, titlul și coperta vin din flux', async () => {
  const xml = '<rss><channel><title><![CDATA[Show & nou]]></title><image><url>http://a/mic.jpg</url><title>alt titlu</title></image><itunes:image href="https://a/coperta.jpg"/><item><title>Episod</title></item></channel></rss>';
  const feed = 'https://anchor.fm/s/abc/podcast/rss';
  const load = async (u: string) => { if (u !== feed) throw new Error('404'); return xml; };
  const c = mergeContent(D, await fillPodcasts({ podcasts: [...D.podcasts, { feed }, 'https://lipsa/rss', { feed: 'greșit' }] }, load));
  assert.equal(c.podcasts.length, D.podcasts.length + 1);
  assert.deepEqual(c.podcasts.at(-1), { id: feed, feed, title: 'Show & nou', image: 'https://a/coperta.jpg' });
});
