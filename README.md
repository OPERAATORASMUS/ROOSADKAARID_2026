# Roosad Käärid 2027 / GLITCH

Noorte moekonkursi veebileht: interaktiivne „Lõige maatriksis” avavaade, GLITCH-i teema, neli piletiliiki, Fienta ostuaken, 2026. aasta aftermovie, toetajad ja kontaktid.

## Käivitamine

```sh
npm ci
npm run dev
```

Kasuta terminalis näidatud kohalikku aadressi. Projekt kasutab Vite'i; `index.html` otse failina avamine ei käivita TypeScripti.

```sh
npm run build
npm run preview
```

Avaldamiseks mõeldud failid tekivad kausta `dist/`.

## GitHub Pages

Lehe tootmisharu on `uuendusel`. Fail `.github/workflows/deploy-pages.yml` ehitab selle haru iga GitHubi saadetud muudatuse järel lehe käsuga `npm ci` ja `npm run build` ning avaldab ainult `dist/` sisu.

GitHubi hoidla jaotises **Settings → Pages → Build and deployment → Source** peab olema valitud **GitHub Actions**, mitte haru juurkausta otse avaldamine. Juurkausta `index.html` on Vite'i lähtefail; server peab pakkuma ehitatud `dist/index.html` faili koos `dist/assets/` ja avalike materjalidega. Ehitatud faile pole vaja käsitsi Git-harusse lisada.

Domeen `roosad.ee` jääb alles. Töövoog kopeerib olemasoleva juurkausta `CNAME` faili avaldatavasse kausta ja lisab `.nojekyll` märgise. Avaldamise tulemust näeb GitHubi **Actions** vaates töövoos **Deploy Vite site to GitHub Pages**. Kui tootmisharu tulevikus muutub, tuleb muuta töövoo `on.push.branches` väärtust ja Pagesi keskkonna lubatud harusid.

## Sisu ja kujundus

- `src/content.ts`: sündmuse andmed, tekstid, piletihinnad, sponsorite nimed ja lingid.
- `src/artwork.ts`: Three.js, tüpograafiatekstuur, hiire- ja puutelõiked ning staatiline Canvas 2D varuvaade.
- `src/shaders/`: kanga reljeef, skännijooned, Bayeri raster ja lõike all olev kiht.
- `src/style.css`: paigutus, värvid ja ekraanisuuruste erisused.
- `src/sections.ts` ja `src/sections.css`: ülejäänud lehe küljendus.
- `src/scroll-effects.ts`: kerimisega seotud lõiked ja tekstide avanemine.
- `src/theme-glitch.ts` ja `src/theme-glitch.css`: teema pealkirja nähtavusega piiratud glitch ning tekstiplokkide nihkes värvikanalid.
- `src/ui.ts`: päise originaallogo, sotsiaalmeediaikoonid ja kontaktiikoonid.
- `src/checkout.ts`: Fienta akna fookus ja klaviatuuriga sulgemine.
- `src/film.ts`: video käivitamine, kordusvaatamine ja veaseisund.

Fondid Redaction ja IBM Plex Mono laaditakse kohalikest pakettidest. Telefonis kasutatakse madalamat pikslitihedust ja 30 kaadrit sekundis; nähtamatu vaate ja vähendatud liikumise süsteemieelistuse korral renderdustsükkel peatub. Käsitsi lüliteid pole. Süsteemieelistuse muutumisel peatuvad ka teema glitch ja tekstiplokkide animatsioonid ning põhitekst jääb tervikuna nähtavaks. Pealkirja aluskujutis ei vilgu: liiguvad ainult selle piiratud lõiked ja värvikanalid.

## Brauserikontroll

Käivita arendusserver pordil 5173 ja seejärel:

```sh
npx playwright install chromium
npm run test:visual
```

Kontrollid hõlmavad eri ekraanisuurusi, lõike tegelikku pikslimuutust, puutesündmusi, loendurit, piletilinki, avangu vahelejätmist, süsteemi liikumiseelistust ja WebGL-ita varuvaadet. Ekraanipildid salvestatakse ignoreeritud kausta `.qa/`.

Lehe kontrollid võrdlevad ka teemateksti originaaliga, avavad pileti kirjeldused, käivitavad video ja kontrollivad Fienta tegelikku pileti eelvalikut. Fienta kontroll vajab võrguühendust; see ei sisesta ostja andmeid ega soorita ostu.

## Materjalid

Sponsorilogod pärinevad kasutaja PDF-i lehekülgedelt 17–22. Svensky jaoks on kasutatud projektis olnud `SVENSKY_PROMO.png` faili, sest PDF-i selle pealkirja all oli teise kaubamärgi pilt. Boosti kasutaja saadetud variandiga kattuv läbipaistev logo on salvestatud [Boost Juice Eesti originaalfailist](https://www.boostjuicebars.ee/img/boost-juice-logo.png) faili `public/sponsors/boost-juice.png`; selle halltoonid säilitavad tähtede eristatavuse. Lilleideede logo PDF-is puudub: selle `logo` väärtus failis `src/content.ts` on `null` ja leht kuvab märgistatud kohatäite. Õige logo lisamisel pane fail kausta `public/sponsors/` ja määra konfiguratsioonis selle suhteline aadress.

Päise R-i ja K vahel kasutatakse originaali `valge logo no BG - Copy.png` koopiat `public/brand-logo.png`. Sotsiaalmeedia kaubamärgiikoonid pärinevad Simple Iconsist, kirja- ja piletiikoonid Lucidest.

`tasustavideo.mp4` on kasutaja olemasolev video; seda ei laadita avavaate juures ega käivitata automaatselt. Ditheritud poster on loodud sama video 40. sekundi kaadrist. Uuesti tegemiseks käivita arendusserveri kõrval `node scripts/prepare-film.mjs 40`. Esitamise ja pausi ajal on video puhas, ilma katvate efektideta.

Fienta kasutab [ametlikku embed.js-liidestust](https://fienta.com/et/abi/korraldajale/lisa-ostuprotsess-oma-veebilehele). Piletiliikide ID-d on kontrollitud [ürituse lehelt](https://fienta.com/et/roosad-kaarid-2027). Kui skript on blokeeritud, töötab link edasi uuel vahelehel; iOS-i suunamise käitumise määrab Fienta enda liidestus.

Piletiala ja ostuakna taust on avavaate sama shader'i tekstita staatiline kaader. Ostu ajal ei käivitata eraldi WebGL-renderdust. Fienta iframe'ile on meie lehel rakendatud visuaalne tume värvitöötlus; maksevormi dokumenti ei muudeta ega vahendata meie serveri kaudu. Fienta enda lehele suunamisel, sh iOS-is, jääb kujundus teenusepakkuja hallata. Samuti tuleb Fienta vormis kuvatava toimumiskoha teksti muuta Fienta ürituse seadetes eraldi.
