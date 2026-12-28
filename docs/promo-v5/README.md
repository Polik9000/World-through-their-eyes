# Promo v5: vertikální Reel (CS), úkol T-20261214-2119-WTTE-REEL-V5

Náhrada odmítnutého Reelu v4. Jeden příběh: **Řím a Čína v roce 100 n. l.** a co o sobě dochované prameny dokládají. Žádná změna aplikace ani dat, nic nepublikováno.

Video (mimo git): `/mnt/project-files/propagace-v5/reel-cs-v5.mp4`, náhledy `/mnt/project-files/propagace-v5/nahledy/`. V git jen malé náhledy (`previews/`) a skripty.

## Storyboard (29,6 s, 1080×1920, 30 fps, bez zvuku)
| Čas | Scéna | Obsah (vše ze skutečné aplikace a dat) |
|---|---|---|
| 0–3 | Otázka | „Viděli Řím a Čína stejný svět?“ nad překryvem obou perspektiv |
| 3–6,7 | Řím | Středomoří: kategorie „Navštíveno nebo přímo zmapováno“ |
| 6,9–9,9 | Řím o Číně | plynulý přejezd na východ; Seres = „Doložený omyl“ (hedvábí z listů stromů, Vergilius a Plinius, claim `rome-china-misconception`) |
| 10,2–13,2 | Čína | přejezd k Tiaozhi; Gan Ying u „Západního moře“ (Hou Chan-šu, 97 n. l., claim `han-china-mesopotamia-visited-97`) |
| 13,6–16,2 | Čína o Římě | „velký stát za mořem“, nepřímé zprávy (`han-levant-indirect-97`) |
| 16,6–20,4 | Porovnání | překryv, legenda Jen Čína / Jen Řím / Obě (barvy a názvy z legendy aplikace) |
| 21,4–25 | Šedá | „Žádné dochované doklady. To neznamená, že to neznali.“ (text z aplikace) |
| 25,4–29,6 | Závěr | název projektu, skutečný výřez časové osy, výzva „Otevřete atlas“ a odkaz |

## Jak je to vyrobené
- `scripts/capture.mjs`: Playwright řídí skutečnou mapu aplikace (maplibre, `window.__maps`) po snímcích: pro každý snímek `jumpTo` z interpolované kamery (easeInOutCubic) a screenshot 540×960 @2x. Mapa vyplňuje celé plátno; text je překryv. Kamera je spojitá, přechody mezi scénami jsou křížové prolnutí na shodném záběru.
- `scripts/timeline.json`: klíčové snímky kamery a časování. `scripts/capture-ui.mjs`: výřez časové osy. `scripts/compose.py`: typografie (Inter), přechody, ffmpeg H.264 CRF 19, bt709.
- Postup: `npm ci && npm run build`, pak `node capture.mjs cmpA|rome|han|cmpB cs`, `node capture-ui.mjs`, `python3 compose.py out.mp4` (proměnná `WORK`, výchozí `/tmp/w`).
- Remotion nepoužit: žádné oficiální Remotion skills nebyly v relaci dostupné a jeho vlastní renderer by stejně potřeboval stejné snímky mapy; deterministický Playwright + ffmpeg dal stejný výsledek bez nových instalací.

## Kontrola
- ffprobe: h264 High, 1080×1920, 30 fps, yuv420p, bt709, 29,6 s, ~1,93 Mb/s (v4 mělo ~0,22 Mb/s), 7,2 MB.
- Plynulost: rozdíl mezi sousedními snímky roste a klesá hladce (easing), žádný jednosnímkový skok kamery. Čína se nepřibližuje skokem, je to jeden přejezd.
- Prohlédnuté vyrenderované snímky ve výřezech a zmenšený náhled 270×480: titulky a popisky legendy čitelné; **názvy míst na mapě (latinské historické názvy z dat) jsou na zmenšeném náhledu drobné**, čitelné jsou na plném rozlišení.

## Omezení (nebylo ověřeno nebo není ideální)
- Nezkoušeno v aplikaci Instagram ani na reálném telefonu. Texty jsou mimo horních ~250 px a dolních ~340 px, graficky odhadnuto.
- Horní a dolní okraj mapy je tmavě zastíněný kvůli čitelnosti titulků; zajímavý obsah mapy je ve středním pásu.
- Popisky měst a států jsou historické názvy přímo z dat (např. Seres, Tiaozhi); video je nevysvětluje všechny.
- Titulek „nejspíš římský Orient“ vychází z poznámky u claimu (identifikace „chiefly“), je to interpretace pramenů, ne jistota.
- Anglická verze nevyrobena (podmíněno spokojeností s českou).
- Při `wtte-banner=closed` se mapa v rozvržení 540×960 nevykreslí (už známá chyba), proto je pruh „Pracovní verze dat“ otevřený (v záběru není vidět).
