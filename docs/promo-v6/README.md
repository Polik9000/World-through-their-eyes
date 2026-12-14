# Promo v6: finální revize vertikálního Reelu (CS + EN), úkol T-20261214-2148-WTTE-REEL-V6

Navazuje na schválený v5 (v5 soubory i storyboard zůstávají v `docs/promo-v5/` a `/mnt/project-files/propagace-v5/`). Stejný styl, plynulá kamera, mapa přes celé plátno. Žádná změna aplikace ani dat, nic nepublikováno.

Plná videa (mimo git): `/mnt/project-files/propagace-v6/reel-cs-v6-bez-zvuku.mp4`, `reel-en-v6-no-audio.mp4`, scénář a SRT tamtéž. V git jen náhledy, scénář, SRT a skripty.

## Co se změnilo oproti v5
- Úvod „Znaly Řím a Čína stejný svět?“ / „Did Rome and Han China know the same world?“.
- „Římané znali Středomoří z vlastní zkušenosti“ (doloženo pro Římany, ne pro každého obyvatele).
- Čínská scéna: „Čínský vyslanec došel až k „Západnímu moři“. Gan Ying, rok 97. Které moře to bylo, je sporné.“ Neříká se, že navštívil Řím. Odpovídá claimu `han-china-mesopotamia-visited-97` (confidence `uncertain`, identifikace Tiaozhi a „Západního moře“ je sporná). Jednotné číslo, protože zdroj je jedna mise.
- Šedá: „V atlasu chybí doklady. To neznamená, že to neznali.“ (EN „The atlas lacks evidence here“). Legenda aplikace stále říká „Žádné dochované doklady“, video má nové znění dle zadání.
- Perspektivy: štítky ŘÍM / ČÍNA · CHAN (v EN ROME / HAN CHINA) nahoře; v úvodu a porovnání v barvách legendy („Jen Řím“ modrá, „Jen Čína“ zlatá), v jednotlivých scénách neutrální, aby barva identity nesoutěžila s barvami znalostí.
- Značky center na mapě (kroužek + štítek „střed perspektivy“) jsou přepočítané z kamery každý snímek, takže drží na místě. **Jsou to jen body, ne území.** Řím: `data/features.json` (Pleiades 423025). Luoyang (hlavní město východních Chanů, 112,45 E, 34,68 N) **v datech aplikace není**, je to referenční bod jen pro video. Barvy znalostí nejsou hranice říší; v porovnání je to napsáno přímo („Barvy znalostí nejsou hranice říší.“).
- Nové titulky mají rozdělené řádky, delší titulky se zmenšují (64 px), aby se nevešly tři řádky přes mapu.

## Hlas
**Namluvený komentář není.** V prostředí není český TTS a nové nástroje nebylo dovoleno instalovat; kvalitu hlasu ani výslovnost jsem nemohl poslechově ověřit, proto jsem hlas nepředstíral. Videa jsou tichá, ve `voiceover/` je scénář (CS 57 slov, EN 66 slov) a časované SRT odpovídající titulkům ve videu. Zvuk lze později přidat např. `ffmpeg -i reel.mp4 -i hlas.wav -c:v copy -c:a aac -b:a 128k -shortest out.mp4`.

## Jak to zopakovat
`npm ci && npm run build`, pak z kořene repozitáře (`REPO=$PWD WORK=/tmp/w`): `node docs/promo-v6/scripts/capture.mjs cmpA|rome|han|cmpB cs|en`, `node docs/promo-v6/scripts/capture-ui.mjs cs|en`, `LANG_ID=cs python3 docs/promo-v6/scripts/compose.py out.mp4`. Kamera je v `scripts/timeline.json` (jediná změna oproti v5: úvodní zoom 1,45 → 1,5, aby byl Řím i Čína na plátně).

## Kontrola
- ffprobe obou videí: h264 High, 1080×1920, 30 fps, yuv420p, bt709, 29,6 s, ~2,0 Mb/s (CRF 19), ~7,3 MB, bez audio stopy.
- Prohlédnuty vyrenderované snímky ze všech 7 scén + závěru v obou jazycích a sekvence přechodů (2,2–5,4 s, 10,4, 12,6 s): značka Říma se při přejezdu drží na Itálii, značka Luoyangu na východní Číně, překryvy se plynule prolínají.

## Omezení / nedostatky
- Žádný hlas (viz výše). Nezkoušeno v Instagramu ani na reálném telefonu; texty jsou mimo horních ~250 a dolních ~340 px.
- Štítek „střed perspektivy“ je u Říma na úvodním snímku částečně přes mapové popisky; názvy míst na mapě jsou drobné na zmenšeném náhledu (stejné jako v5).
- V úvodu se značka Chan v čase ~1 s kryje s popiskem „Chan (velitelství…)“ z dat.
- EN mapové popisky jsou z anglické jazykové verze aplikace; EN texty scén jsou nový překlad podle CS, ne text z aplikace.
- Titulek „nejspíš římský Orient“ je interpretace (Hirth), označená ve videu „(výklad)“.
- Při `wtte-banner=closed` se mapa v 540×960 nevykreslí (známá chyba), proto je pruh „Pracovní verze dat“ otevřený (v záběru není vidět).
