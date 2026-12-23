# EcoFM – aplicația mobilă

Aplicație Android (și iOS, din același cod) făcută cu Expo / React Native. Nu are nevoie de server propriu: citește direct ce publicați deja.

| Ce apare în aplicație | De unde vine |
| --- | --- |
| Radio live | `astreaming.ecofm.md:8443/ecoFM` (128 kbps) și `/stream.aac` (48 kbps) |
| Melodia curentă și istoricul | `status-json.xsl` de pe serverul Icecast |
| Știri, emisiuni video | WordPress, `ecofm.md/wp-json/wp/v2/posts` |
| Program | pluginul Radio Station, `ecofm.md/wp-json/radio/schedule` |
| Podcasturi | fluxurile RSS anchor.fm și `ecofm.md/feed/podcast/retro-altfel/` |

## APK pentru telefon

**Varianta fără instalări, prin GitHub:** urcați folderul într-un depozit privat, pe ramura `main`. În fila *Actions* pornește „APK EcoFM”, iar la final descărcați `ecofm-apk`. APK-ul este semnat cu o cheie de test: bun pentru probe, nu pentru Google Play.

**Pe un calculator cu Android Studio:**

```bash
npm install
npx expo run:android --variant release
```

Aplicația nu merge în Expo Go, pentru că folosește un player audio modificat (vezi mai jos).

## Verificări pe telefon înainte de publicare

1. Porniți radioul, stingeți ecranul, ascultați o oră.
2. Cu ecranul stins, treceți de pe Wi-Fi pe date mobile, apoi puneți telefonul un minut în mod avion.
3. Primiți un apel în timpul redării: radioul trebuie să se oprească și să revină.
4. Setați adormirea la 15 minute și lăsați ecranul stins.
5. Setați alarma peste 5 minute și închideți aplicația.
6. Comenzile din ecranul de blocare și din căști, pentru live și pentru podcast.

## Google Play

1. **Pachetul** este cel al vechii aplicații, `com.eco.ecofm`, ca noua versiune să fie publicată ca actualizare. `versionCode` este 100002; dacă în Play Console (App bundle explorer) ultima versiune are un număr mai mare, puneți în `app.json` unul peste el.
   - Actualizarea trebuie semnată cu cheia de încărcare a vechii aplicații. Înainte de prima compilare, adăugați cheia cu `npx eas-cli credentials`. Dacă este pierdută și aplicația folosește Play App Signing, cereți resetarea ei în Play Console.
   - Dacă aplicația veche nu mai poate fi actualizată, puneți un pachet nou, de exemplu `md.ecofm.app`.
   - APK-ul de probă are altă semnătură: dezinstalați mai întâi vechea aplicație de pe telefon.
2. `npx eas-cli build -p android --profile production` creează fișierul `.aab` semnat (cere cont Expo).
3. Politica de confidențialitate legată în aplicație este cea existentă pe ecofm.md. Trebuie verificat că descrie notificările și lipsa conturilor.
4. La „Foreground service”, declarați *Media playback*.

## Liste editabile fără versiune nouă: `aplicatie.json`

Puneți `aplicatie.json` în rădăcina site-ului, ca să se deschidă la `https://ecofm.md/aplicatie.json`. Aplicația îl citește la pornire. Din el puteți schimba podcasturile, emisiunile video, categoriile de știri, frecvențele și contactele.

- **Show nou de podcast:** adăugați în lista `podcasts` un rând cu linkul RSS, `{ "feed": "https://anchor.fm/s/…/podcast/rss" }`. Titlul și coperta vin din flux. Puneți virgulă între rânduri, dar nu după ultimul.
- **Emisiune video sau categorie de știri:** `id` este numărul categoriei din WordPress.
- Ordinea din fișier este ordinea din aplicație.
- Dacă fișierul lipsește sau este scris greșit, aplicația păstrează ultima variantă bună.

## Lucruri de știut

- **Alarma** este o notificare cu sunet; radioul pornește când o atingeți. Dacă aplicația e deschisă pe ecran, pornește singur. Android nu garantează ora exactă fără permisiunea „Alarme și mementouri”.
- **Alertele** se trimit pentru articolele fixate în WordPress („Fixează în partea de sus a blogului”). Telefonul verifică la minimum 15 minute, uneori mai rar. Pentru alerte instant e nevoie de un serviciu push.
- **Grila are un gol** sâmbătă și duminică între 13:00 și 13:30; atunci apare „Muzică la EcoFM”.
- **Diacriticele** din numele emisiunilor sunt corectate în `src/config.ts` (`SHOW_NAMES`). Tot acolo se schimbă fluxurile, frecvențele, contactele și lista de podcasturi.
- Unele titluri de melodii vin de la automatizare cu un caracter stricat (ex. „Michael Bubl�”); aplicația îl elimină, dar problema e codarea trimisă către Icecast.

## Playerul audio modificat

`patches/` aplică la instalare două modificări mici în `expo-audio` pentru Android:
- păstrează procesorul și Wi-Fi-ul active cât timp radioul cântă cu ecranul stins;
- trimite starea playerului și când fluxul a căzut, pentru că Android oprește temporizatoarele JavaScript în fundal și altfel reconectarea n-ar porni.

`package.json` cere compilarea `expo-audio` din surse; fără asta modificările n-ar avea efect. La actualizarea `expo-audio`, verificați patch-ul.

## Comenzi

```bash
npm run typecheck   # verificarea tipurilor
npm test            # testele: reconectare, articole, RSS, grilă
npm run web         # previzualizare în browser, cu date de probă și fără sunet
```
