import { SHOW_NAMES, STATION_TZ } from '../config';

/** weekday: 0 = luni … 6 = duminică. Minute de la miezul nopții, ora Chișinăului. */
export type Slot = { id: string; day: number; start: number; end: number; show: string; hosts: string; image?: string };

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DAY_NAMES = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];
export const DAY_SHORT = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'];

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};
export const fmtMin = (m: number) =>
  `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function parseSchedule(json: any): Slot[] {
  const out: Slot[] = [];
  DAYS.forEach((name, day) => {
    for (const s of json?.schedule?.[name] ?? []) {
      const start = toMin(s.start);
      const end = toMin(s.end) || 1440;
      const raw = String(s.show?.name ?? 'EcoFM');
      const hosts = (s.show?.hosts ?? []).map((h: any) => h.name).filter((n: string) => n && n !== 'EcoFM');
      out.push({
        id: `${day}-${start}`,
        day,
        start,
        end,
        show: SHOW_NAMES[raw] ?? raw,
        hosts: hosts.join(', '),
        image: s.show?.image_url || s.show?.avatar_url || undefined,
      });
    }
  });
  return out.sort((a, b) => a.day - b.day || a.start - b.start);
}

/** Ziua și minutul curent la Chișinău, oriunde s-ar afla ascultătorul. */
export function stationNow(at: Date = new Date()): { day: number; min: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: STATION_TZ, weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(at).map((x) => [x.type, x.value]),
  );
  return { day: DAYS.indexOf(p.weekday), min: (Number(p.hour) % 24) * 60 + Number(p.minute) };
}

export function nowAndNext(slots: Slot[], at: Date = new Date()): { now?: Slot; next?: Slot } {
  if (!slots.length) return {};
  const { day, min } = stationNow(at);
  const t = day * 1440 + min;
  const now = slots.find((s) => s.day * 1440 + s.start <= t && t < s.day * 1440 + s.end);
  const next = slots.find((s) => s.day * 1440 + s.start > t) ?? slots[0];
  return { now, next };
}

/** Momentul real al următoarei difuzări, corect și pentru cei din alt fus orar. */
export function nextAiring(slot: Pick<Slot, 'day' | 'start'>, at: Date = new Date()): Date {
  const n = stationNow(at);
  let delta = slot.day * 1440 + slot.start - (n.day * 1440 + n.min);
  if (delta <= 0) delta += 7 * 1440;
  const guess = new Date(Math.floor(at.getTime() / 60000) * 60000 + delta * 60000);
  // Corecție dacă între timp se schimbă ora.
  const got = stationNow(guess).min;
  let fix = slot.start - got;
  if (fix > 720) fix -= 1440;
  if (fix < -720) fix += 1440;
  return new Date(guess.getTime() + fix * 60000);
}

const w: [string, string, string, string?][] = [
  ['00:00', '08:00', 'Insomnia'], ['08:00', '11:00', 'Eco START!', 'Alex Nistiriuc'],
  ['11:00', '14:00', 'EcoLOGICA', 'Irina Suruceanu'], ['14:00', '18:00', 'EcoFamily'],
  ['18:00', '18:10', 'Cand vine seara...'], ['18:10', '18:50', '*'], ['18:50', '21:00', 'Cand vine seara...'],
  ['21:00', '00:00', 'Intersectii'],
];
const sat: typeof w = [
  ['00:00', '09:00', 'Insomnia'], ['09:00', '10:00', 'Eco WEEKEND'], ['10:00', '10:45', "''La inaltime cu CALM''", 'Ana Moraru'],
  ['10:45', '13:00', 'Eco WEEKEND'], ['13:30', '14:00', 'Eco WEEKEND'], ['14:00', '21:00', 'Weekend in doi - Tu si EcoFM'],
  ['21:00', '00:00', 'Eco Green PARTY!', 'DJ MOONZIM and Guests'],
];
const sun: typeof w = [
  ['00:00', '09:00', 'Insomnia'], ['09:00', '13:00', 'Eco WEEKEND'], ['13:30', '14:00', 'Eco WEEKEND'],
  ['14:00', '21:00', 'Weekend in doi - Tu si EcoFM'], ['21:00', '00:00', 'Intersectii'],
];

/** Grila din 22.12.2026, folosită doar la prima pornire fără internet. */
export const FALLBACK_SCHEDULE: Slot[] = parseSchedule({
  schedule: Object.fromEntries(
    DAYS.map((d, i) => [
      d,
      (i < 5 ? w : i === 5 ? sat : sun).map(([start, end, name, host]) => ({
        start,
        end,
        show: name === '*'
          ? i % 2 === 0
            ? { name: 'Intre DA si NU', hosts: [{ name: 'Veaceslav Tutunaru' }, { name: 'Alex Nistiriuc' }] }
            : { name: 'Podcastul de la radio', hosts: [] }
          : { name, hosts: host ? [{ name: host }] : [] },
      })),
    ]),
  ),
});
