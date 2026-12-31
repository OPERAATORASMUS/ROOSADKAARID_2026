# Roosad Käärid 2027 / GLITCH

Noorte moekonkursi veebileht: interaktiivne „Lõige maatriksis” avavaade, GLITCH-i teema, neli piletiliiki, Fienta ostuaken, 2026. aasta aftermovie, toetajad ja kontaktid.

## Käivitamine

```sh
npm ci
npm run dev
```

Kasuta terminalis näidatud kohalikku aadressi. Muudetavad lähtefailid asuvad kaustas `source/`.

```sh
npm run build
npm run preview
```

`npm run build` ehitab lehe kausta `dist/` ja kopeerib valmis veebifailid automaatselt projekti juurkausta. Juurkausta `index.html`, `assets/`, `sponsors/`, `licenses/`, logod ja poster on valmis avaldamiseks. Neid ei muudeta käsitsi. Kohalik server on vajalik ka valmis lehe vaatamiseks; `npm run preview` näitab sama ehituse tulemust.

## GitHub Pages

Lehe tootmisharu on `uuendusel`. GitHub Pages kasutab seadistust **Deploy from a branch → uuendusel → / (root)**. Juurkaustas on ehitatud leht koos kõigi vajalike failidega; eraldi Vite'i ehitamise töövoogu GitHubis pole.

Pärast lähtefailide muutmist käivita `npm run build`, lisa valmis failid koos lähtefailidega Git-i ning saada haru GitHubi. Eelmise ehituse failid kaustades `assets/`, `sponsors/` ja `licenses/` asendatakse automaatselt. Ära hoia neis kaustades käsitsi lisatud materjale; uued materjalid käivad kausta `source/public/`.

Domeen `roosad.ee` on failis `CNAME` ja GitHubi Pagesi seadetes. Tühi `.nojekyll` fail ütleb Pagesile, et failid on juba valmis. GitHub kasutab ka harust avaldamiseks oma Pagesi töövoogu. Kui konto arvelduslukk takistab selle käivitamist, tuleb see lahendada GitHubi konto seadetes; veebifailide muutmine kontolukku ei eemalda.

## Sisu ja kujundus

- `source/src/content.ts`: sündmuse andmed, tekstid, piletihinnad, sponsorite nimed ja lingid.
- `source/src/artwork.ts`: Three.js, tüpograafiatekstuur, hiire- ja puutelõiked ning staatiline Canvas 2D varuvaade.
- `source/src/shaders/`: kanga reljeef, skännijooned, Bayeri raster ja lõike all olev kiht.
- `source/src/style.css`: paigutus, värvid ja ekraanisuuruste erisused.
- `source/src/sections.ts` ja `source/src/sections.css`: ülejäänud lehe küljendus.
- `source/src/scroll-effects.ts`: kerimisega seotud lõiked ja tekstide avanemine.
- `source/src/theme-glitch.ts` ja `source/src/theme-glitch.css`: avavaate sagedam ja teema pealkirja aeglasem nähtavusega piiratud glitch ning tekstiplokkide nihkes värvikanalid. Avavaate suur sõna nihkub shader'is ribadeks koos päise väikese teematekstiga.
- `source/src/ui.ts`: päise originaallogo, sotsiaalmeediaikoonid ja kontaktiikoonid.
- `source/src/checkout.ts`: Fienta akna fookus ja klaviatuuriga sulgemine.
- `source/src/film.ts`: video käivitamine, kordusvaatamine ja veaseisund.

Fondid Redaction ja IBM Plex Mono laaditakse kohalikest pakettidest. Telefonis kasutatakse madalamat pikslitihedust ja 30 kaadrit sekundis; nähtamatu vaate ja vähendatud liikumise süsteemieelistuse korral renderdustsükkel peatub. Käsitsi lüliteid pole. Süsteemieelistuse muutumisel peatuvad ka teema glitch ja tekstiplokkide animatsioonid ning põhitekst jääb tervikuna nähtavaks. Pealkirja aluskujutis ei vilgu: liiguvad ainult selle piiratud lõiked ja värvikanalid.

## Brauserikontroll

Käivita arendusserver pordil 5173 ja seejärel:

```sh
npx playwright install chromium
npm run test:visual
```

Kontrollid hõlmavad eri ekraanisuurusi, lõike tegelikku pikslimuutust, puutesündmusi, loendurit, piletilinki, avangu vahelejätmist, süsteemi liikumiseelistust ja WebGL-ita varuvaadet. Ekraanipildid salvestatakse ignoreeritud kausta `.qa/`.

Valmis juurkausta lehe kontrollimiseks käivita seal staatiline HTTP-server ja määra testidele selle aadress, näiteks `RK_PREVIEW_URL=http://127.0.0.1:4173 npm run test:visual`.

Lehe kontrollid võrdlevad ka teemateksti originaaliga, avavad pileti kirjeldused, käivitavad video ja kontrollivad Fienta tegelikku pileti eelvalikut. Fienta kontroll vajab võrguühendust; see ei sisesta ostja andmeid ega soorita ostu.

## Materjalid

Sponsorilogod pärinevad kasutaja PDF-i lehekülgedelt 17–22. Svensky jaoks on kasutatud projektis olnud `SVENSKY_PROMO.png` faili, sest PDF-i selle pealkirja all oli teise kaubamärgi pilt. Boosti kasutaja saadetud variandiga kattuv läbipaistev logo on salvestatud [Boost Juice Eesti originaalfailist](https://www.boostjuicebars.ee/img/boost-juice-logo.png) faili `source/public/sponsors/boost-juice.png`; selle halltoonid säilitavad tähtede eristatavuse. Lilleideede logo on salvestatud [kasutaja antud SVG-originaalist](https://lilleideed.ee/wp-content/uploads/2022/06/lilleideed-logo-pink.svg) faili `source/public/sponsors/lilleideed.svg` ja kuvatakse teiste toetajatega samas ühevärvilises käsitluses.

Päise R-i ja K vahel kasutatakse kasutaja originaallogo koopiat `source/public/brand-logo.png`. Sotsiaalmeedia kaubamärgiikoonid pärinevad Simple Iconsist, kirja- ja piletiikoonid Lucidest.

RaM Meediaklubi logo pärineb kasutaja kohalikust originaalfailist `meediaklubi logo CLEAN.png`. Event Centeri logo on salvestatud [ametlikust PNG-originaalist](https://eventcenter.ee/wp-content/uploads/2024/04/EC_logo_sinine_RGB.png) ja OMF-i valge logo [OMF-i kodulehelt](https://www.omf.ee/). Kõik kolm asuvad kaustas `source/public/sponsors/`. Meediaklubi ringikujulist märki kuvatakse eraldi halltoonides käsitlusega, et tähed ja ring jääksid tumedal taustal loetavaks.

`source/tasustavideo.mp4` on kasutaja olemasolev video; seda ei laadita avavaate juures ega käivitata automaatselt. Ditheritud poster on loodud sama video 40. sekundi kaadrist. Uuesti tegemiseks käivita arendusserveri kõrval `node scripts/prepare-film.mjs 40`, seejärel ehita leht uuesti. Esitamise ja pausi ajal on video puhas, ilma katvate efektideta.

Fienta kasutab [ametlikku embed.js-liidestust](https://fienta.com/et/abi/korraldajale/lisa-ostuprotsess-oma-veebilehele). Piletiliikide ID-d on kontrollitud [ürituse lehelt](https://fienta.com/et/roosad-kaarid-2027). Kui skript on blokeeritud, töötab link edasi uuel vahelehel; iOS-i suunamise käitumise määrab Fienta enda liidestus.

Piletiala ja ostuakna taust on avavaate sama shader'i tekstita staatiline kaader. Ostu ajal ei käivitata eraldi WebGL-renderdust. Fienta iframe'ile on meie lehel rakendatud visuaalne tume värvitöötlus; maksevormi dokumenti ei muudeta ega vahendata meie serveri kaudu. Fienta enda lehele suunamisel, sh iOS-is, jääb kujundus teenusepakkuja hallata. Samuti tuleb Fienta vormis kuvatava toimumiskoha teksti muuta Fienta ürituse seadetes eraldi.
