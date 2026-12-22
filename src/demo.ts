/** Date reale EcoFM din 22.12.2026, folosite numai de previzualizarea din browser (EXPO_PUBLIC_DEMO=1). */
import type { Post, Track } from './lib/api';
import type { Episode } from './lib/rss';

const on = process.env.EXPO_PUBLIC_DEMO === '1';
const img: Record<string, number> = on
  ? {
      ghetari: require('../assets/demo/ghetari.jpg'), verde: require('../assets/demo/an-verde.jpg'), climade: require('../assets/demo/climade.jpg'),
      tarife: require('../assets/demo/tarife.jpg'), dasinu: require('../assets/demo/dasinu.jpg'), medical: require('../assets/demo/medical.jpg'),
      urbane: require('../assets/demo/urbane.jpg'), energie: require('../assets/demo/energie.jpg'), gust: require('../assets/demo/gust.jpg'), remediu: require('../assets/demo/remediu.jpg'),
    }
  : {};
export const cover = (id: string) => img[id];

const more = '<p><em>În aplicație, aici continuă articolul complet, preluat automat de pe ecofm.md.</em></p>';
const P = (id: number, date: string, cats: number[], title: string, body: string, image?: string, link = 'https://ecofm.md/'): Post => ({
  id, date, title, link, categories: cats, image: image ? img[image] : undefined,
  excerpt: body.replace(/<[^>]+>/g, ' ').trim().slice(0, 170), html: body + more,
});
const all: Post[] = on
  ? [
      P(28856, '2026-12-22T11:20:00', [58, 24, 16], 'Ghețarii planetei au pierdut 408 miliarde de tone de gheață în 2025. Nivelul Oceanului Planetar a crescut',
        '<p><strong>Ghețarii montani din întreaga lume au pierdut aproximativ 408 miliarde de tone de gheață în anul 2025, contribuind la creșterea nivelului global al mării cu circa 1,1 milimetri. Datele au fost prezentate de <a href="https://wgms.ch/ncc_glaciers_in_2025/">Serviciul Mondial de Monitorizare a Ghețarilor</a> (WGMS).</strong></p><p>Potrivit evaluării, pierderea netă de masă a ghețarilor în anul hidrologic 2025 a fost estimată la 408 ± 132 de miliarde de tone. Calculele nu includ calotele glaciare din Groenlanda și Antarctica.</p>', 'ghetari'),
      P(28852, '2026-12-22T08:39:49', [24, 22], 'Mobilier modern și rechizite pentru elevii și preșcolarii din Bălți, Șoldănești și Rezina, oferite de România',
        '<p>Elevii și preșcolarii din mai multe instituții de învățământ din Bălți, Șoldănești și Rezina beneficiază de mobilier modern și rechizite școlare oferite de Guvernul României.</p>'),
      P(28848, '2026-12-22T08:21:57', [24, 22], 'Registrul Fermierilor: mai puțină birocrație și acces simplificat la sprijinul financiar pentru agricultori',
        '<p>Peste 1.400 de agricultori din Republica Moldova s-au înregistrat în Registrul Fermierilor, sistemul informațional dezvoltat pentru simplificarea procedurilor administrative.</p>'),
      P(28840, '2026-12-19T18:58:14', [24, 22], 'Postul de radio ECOFM lansează campania „ECOFM – pentru un an mai verde!”',
        '<p>La ECOFM, regula de bază rămâne aceeași: contează ce asculți – și, la fel de mult, contează ce lași în urmă atunci când întorci fila calendarului.</p><p>Timp de douăsprezece zile, postul de radio invită personalități marcante din Republica Moldova să se alăture demersului.</p>', 'verde'),
      P(28830, '2026-12-18T14:37:11', [24, 22], 'Proiectul CLIMADE propune soluții pentru drumuri și comunități mai reziliente la schimbările climatice',
        '<p>Universitatea Pedagogică de Stat „Ion Creangă” din Chișinău a găzduit, pe 18 decembrie, o masă rotundă dedicată prezentării rezultatelor finale ale proiectului de cercetare CLIMADE.</p>', 'climade'),
      P(28824, '2026-12-18T11:40:55', [24, 22], 'Republica Moldova va testa tarifele dinamice la energia electrică. Prețul va putea varia de la o oră la alta',
        '<p>Republica Moldova va testa, timp de doi ani, un nou model de furnizare și gestionare a energiei electrice, în care prețul va varia în funcție de oră.</p>', 'tarife'),
      P(28843, '2026-12-21T19:00:00', [17], 'Între DA și NU 21.12.2026',
        '<iframe src="https://www.youtube.com/embed/oYxNcU2TBHo"></iframe><p>În această ediție a emisiunii „Între DA și NU” continuăm discuția despre proiectul „Educație verde în mișcare”.</p>', 'dasinu'),
    ]
  : [];
export const posts = (cat: number, q = '') =>
  all.filter((p) => p.categories.includes(cat) && p.title.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date));

const E: Record<string, [string, string, string][]> = {
  medical: [['Podcast Medical ep.42', '2026-12-22', '39:17'], ['Podcast Medical ep.41', '2026-12-08', '23:06'], ['Podcast Medical ep.40', '2026-11-24', '34:01'], ['Podcast Medical ep. 39', '2026-11-10', '37:16']],
  urbane: [['Episodul 5 – Curțile care apropie oamenii: confort, atmosferă și comunicare', '2026-12-09', '46:27'], ['Episodul 4 – Curțile blocurilor: între autenticitate și modernizare', '2026-11-25', '35:53'], ['Episodul 3 – Ce face un spațiu public să fie cu adevărat bun?', '2026-11-11', '55:53']],
  energie: [['Dincolo de priză #9 | Andrei Grițco', '2026-11-19', '49:37'], ['Dincolo de priză #8 | Dumitru Braga', '2026-11-12', '50:40'], ['Dincolo de priză #7 | Iurie Razlovan', '2026-11-05', '53:20']],
  gust: [['Moldova de sub pământ: patrimoniul arheologic care poate deveni atracție turistică | Mihail Băț', '2026-11-08', '34:31'], ['De la fermă la experiență turistică: povestea lui Cristian Băietrău', '2026-11-07', '41:18']],
  remediu: [['Nistrul și Prutul sub presiune: câtă apă mai avem?', '2026-10-14', '46:29'], ['Cum implicăm copiii și tinerii în deciziile de mediu?', '2026-10-07', '55:00']],
  reportaje: [['Ediție Specială - Invitați Vasile Fotescu și Petru Hasnaș', '2026-06-28', '27:31'], ['REPORTAJ // Drumeția cu sens. Fiecare pas curăță natura', '2026-06-02', '3:41']],
  cronicile: [['Scurtă Istorie a Timpului - Cum a început Universul?', '2026-05-13', '15:44'], ['Frumusețea nu e ce crezi: o perspectivă științifică', '2026-04-29', '7:18']],
  retro: [['RETRO Altfel | 12 martie', '2025-03-12', '0']],
  planeta: [['Planeta copiilor', '2021-08-11', '3:10'], ['Aventurile lui Tim și Norocel 2 - Fuga în pădure', '2021-08-09', '4:42']],
};
export const episodes = (id: string): Episode[] =>
  (E[id] ?? []).map(([title, d, dur], i) => ({
    id: `${id}-${i}`, showId: id, title, description: '', date: Date.parse(d), audio: '',
    duration: dur.split(':').reduce((a, x) => a * 60 + Number(x), 0),
  }));

const T = (artist: string, title: string): Track => ({ artist, title });
export const nowPlaying = {
  now: T('AKORD', 'Te astept in Seara de Craciun'),
  recent: [T('Kate Kelly', 'Santa Claus Is Coming to Town'), T('Jimmy Fallon & Meghan Trainor', 'Wrap Me Up'), T('Cher feat. Michael Buble', 'Home'), T('Fun Factory', 'Sad Christmas')],
};
