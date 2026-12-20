# Revize atlasu a historických představ o světě

## Výchozí stav a pořadí oprav

Revize z 20. prosince 2026 vychází z hlavní větve `4d6d0a8`. [GitHub Pages](https://github.com/Polik9000/World-through-their-eyes/actions/runs/50384029437) hlásí úspěšné nasazení. Živý prohlížeč při pokusu o porovnání uvedl stejný soubor `index-ComaTKZc.js` jako čistá lokální sestava hlavní větve. Při vypnutém WebGL nastala chyba inicializace a zmizela celá aplikace. Načtení panáčka s čerstvými daty naopak fungovalo. Starou kopii dat na konkrétním uživatelově zařízení nelze z tohoto pozorování posoudit.

Prověřeno 21 vzdálených větví, 19 požadavků na sloučení a výpis samostatných issues (žádné). Fáze 2–6 přinesly ověřování jednotlivých tvrzení, časová pravidla, užší geometrie, cesty a galerii, scénáře, řetězce přenosu a přehled Equal Earth. PR #8–11 a #13 řešily panáčka a první návštěvu. #15–18 už přidaly osídlení, odhady, pohyb a 38 informačních vazeb. Tři větve s vlastními commity mimo hlavní linii:

- [#12](https://github.com/Polik9000/World-through-their-eyes/pull/12) uzavřený test README, vynechán.
- [#14](https://github.com/Polik9000/World-through-their-eyes/pull/14) neintegrované propagační materiály, vynechány.
- [#19](https://github.com/Polik9000/World-through-their-eyes/pull/19) oprava konfliktu verzí JSON, návrat k poslednímu místu, mobilní ovládání a záchranný přehled bez WebGL. Větev revize začíná na jeho třetím commitu `7644b4a`, takže zachovává historii i testy. Změny na této větvi lze proti #19 posoudit samostatně.

### Priority

1. Zachovat přesnou polohu a oddělit dostupnost informace, rozsah znalosti a sílu dokladu. Živý atlas v Římě (12,5° v. d., 41,9° s. š.) v roce 2000 při výchozí roli vykreslil pět regionů v Evropě a severní Africe. Chyběla úroveň obecného povědomí.
2. Omezit nepodložené dálkové závěry a ověřit vybrané problematické záznamy. Výchozí korpus má 570 tvrzení, 369 s kontrolou pasáže, 20 s ověřeným místem v prameni, 181 bez kontroly. Bez odborné recenze. Pokrytí konkrétních autorů nelze přenášet na celou populaci.
3. Zvětšit obě porovnávané mapy. Při 1366 × 768 měla každá jen 682 × 225 px. V nabídce režimů zůstal podtitulek vybrané položky světlý na světlém pozadí. Zpřístupnit práci s panáčkem, místem a časem i na úzkém displeji.
4. Odlišit konkrétní historické mapy a jejich vlastní schémata od dnešní referenční geometrie. Ověřit přímé odkazy, návrat do atlasu a dostupnost podkladů.
5. Otestovat scénáře na produkční sestavě a porovnat je s výchozím stavem při stejném rozlišení. Náhledy vytváří `tests/e2e/review-shots.mjs`, pro původní verzi s proměnnou `REVIEW_DIST` ukazující na samostatně sestavený adresář `dist`.
