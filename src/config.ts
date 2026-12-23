/** Tot ce ține de postul EcoFM stă aici. Pentru schimbări uzuale nu trebuie atins alt fișier. */

export const SITE = 'https://ecofm.md';

export const STREAMS = {
  /** MP3, 128 kbps */
  high: 'https://astreaming.ecofm.md:8443/ecoFM',
  /** AAC+, 48 kbps */
  low: 'https://astreaming.ecofm.md:8443/stream.aac',
} as const;
export type Quality = keyof typeof STREAMS;

export const STREAM_STATUS = 'https://astreaming.ecofm.md:8443/status-json.xsl';
export const STATION_TZ = 'Europe/Chisinau';
export const SLOGAN = 'Contează ce asculți!';

/** Listele de mai jos sunt valorile de pornire; aplicatie.json de pe site le poate înlocui. Vezi content.ts. */
const frequencies = [
  { city: 'Chișinău', mhz: '95,7' },
  { city: 'Ungheni', mhz: '88,9' },
  { city: 'Fălești', mhz: '97,6' },
  { city: 'Ștefan Vodă', mhz: '98,5' },
  { city: 'Sîngerei', mhz: '100,2' },
  { city: 'Anenii Noi', mhz: '104,4' },
];

const contact = {
  email: 'info@ecofm.md',
  phoneLabel: '069 155 998',
  phone: '+37369155998',
  address: 'str. Petru Rareș 48, of. 59, Chișinău',
};

export const LINKS = {
  facebook: 'https://www.facebook.com/ecofmmd',
  youtube: 'https://www.youtube.com/channel/UCCDwwomQQXlLMUyZXQlGVpA',
  instagram: 'https://www.instagram.com/ecofmmd/',
  telegram: 'https://t.me/ecofmmd',
  advertising: `${SITE}/publicitate/`,
  privacy: `${SITE}/2020/09/03/despre-aplicatie/`,
};

/** Categorii WordPress afișate ca filtre în Știri. */
export const NEWS_ROOT = 24;
const newsCategories = [
  { id: 24, name: 'Toate' },
  { id: 22, name: 'Locale' },
  { id: 16, name: 'Internaționale' },
  { id: 58, name: 'Schimbări climatice' },
  { id: 59, name: 'Energie verde' },
  { id: 60, name: 'Gestionarea deșeurilor' },
];

/** Emisiuni video: categoria WordPress în care se publică edițiile. */
const videoShows = [
  { id: 17, name: 'Între DA și NU' },
  { id: 35, name: 'La înălțime cu CALM' },
  { id: 38, name: 'Călătorii cu Gust' },
  { id: 384, name: 'Eficiența energetică' },
];

export type PodcastDef = { id: string; title: string; feed: string; image: string };
const cdn = 'https://d3t3ozftmdmh3i.cloudfront.net/';
const anchor = (id: string) => `https://anchor.fm/s/${id}/podcast/rss`;

const podcasts: PodcastDef[] = [
  { id: 'medical', title: 'Podcast Medical', feed: anchor('1036a89a8'), image: cdn + 'staging/podcast_uploaded_nologo/43422810/43422810-1744036333928-334fd0def95f1.jpg' },
  { id: 'urbane', title: 'Actorii Transformării Urbane', feed: anchor('1187a7420'), image: cdn + 'staging/podcast_uploaded_nologo/46956456/46956456-1791896048823-dc84f7be42a49.jpg' },
  { id: 'energie', title: 'Eficiența energetică – ecuații și soluții', feed: anchor('10844db40'), image: cdn + 'staging/podcast_uploaded_nologo/44236976/44236976-1792151216195-fcd8722461198.jpg' },
  { id: 'gust', title: 'Călătorii cu Gust', feed: anchor('118b72988'), image: cdn + 'staging/podcast_uploaded_nologo/46996242/46996242-1792313805065-6ab95d025238.jpg' },
  { id: 'remediu', title: 'reMediu pentru Mediu cu Justiție Verde', feed: anchor('10007b574'), image: cdn + 'staging/podcast_uploaded_nologo/42854725/42854725-1737018620569-8dc37dc62ca16.jpg' },
  { id: 'reportaje', title: 'Reportaje și ediții EcoFM', feed: anchor('d5dc37c'), image: cdn + 'production/podcast_uploaded_nologo/2142487/2142487-1605907479607-f27c5246a7d61.jpg' },
  { id: 'cronicile', title: 'Cronicile cunoașterii', feed: anchor('10b07a074'), image: cdn + 'staging/podcast_uploaded_nologo/44700165/44700165-1761729965412-422c6a561b9c2.jpg' },
  { id: 'retro', title: 'RETRO Altfel', feed: `${SITE}/feed/podcast/retro-altfel/`, image: `${SITE}/wp-content/uploads/2024/11/RetroAltfel-podcast.png` },
  { id: 'planeta', title: 'Planeta copiilor', feed: anchor('d63d370'), image: cdn + 'production/podcast_uploaded/2146460/2146460-1625604112016-55734b66628f2.jpg' },
];

/** Numele din grila WordPress sunt scrise fără diacritice; aici le corectăm la afișare. */
export const SHOW_NAMES: Record<string, string> = {
  'Intre DA si NU': 'Între DA și NU',
  'Cand vine seara...': 'Când vine seara…',
  Intersectii: 'Intersecții',
  "''La inaltime cu CALM''": 'La înălțime cu CALM',
  'Weekend in doi - Tu si EcoFM': 'Weekend în doi – Tu și EcoFM',
};

/** Texte de serviciu care apar în fluxul audio și nu sunt melodii. */
export const NOT_A_TRACK = [/conteaz[aă] ce asculti/i, /serviciul de publicitate/i];

export const DEFAULT_CONTENT = { podcasts, videoShows, newsCategories, frequencies, contact };
export type Content = typeof DEFAULT_CONTENT;
export const CONTENT_URL = `${SITE}/aplicatie.json`;

export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
