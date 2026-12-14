# Propagace v4 (draft, nic nepublikováno)

Úkol T-20261214-2015-WTTE-MEDIA, záběry z aktuálního buildu `main` (d5b30e6, po PR #13). Žádná změna aplikace, dat ani CI.

Plné výstupy jsou v projektových souborech (v gitu jen náhledy a skripty): `/mnt/project-files/propagace-v4/`

| Výstup | Cesta | Rozměr |
|---|---|---|
| 7 slidů CS | `slides-cs/slide-cs-01..07.png` | 1920×1080 |
| 7 slidů EN | `slides-en/slide-en-01..07.png` | 1920×1080 |
| IG carousel CS / EN | `carousel-cs/`, `carousel-en/` (`carousel-*-01..07.jpg`) | 1080×1350 |
| Reel CS / EN | `reel/reel-cs.mp4`, `reel/reel-en.mp4` | 1080×1920, 30,5 s, bez zvuku |

Slidy: 1 otázka o Římu, 2 Čína 100 n. l., 3 Řím a Čína ve stejném roce (porovnání), 4 časová osa, 5 cesty cestovatelů (Marco Polo), 6 zdroj a nejistota (Starověké Řecko, 300 př. n. l.), 7 mobil a odkaz.
Reel: otázka, Řím, Čína, porovnání (překryv), časová osa, Marco Polo, doklady, výzva s odkazem.

Popisky: [CAPTIONS.md](CAPTIONS.md). Náhledy: `previews/`. Reprodukce: `scripts/` (shots.mjs, rec.mjs natáčí skutečnou aplikaci přes Playwright; slides.py a reel.py skládají grafiku a ffmpeg).

Omezení a co nebylo ověřeno
- Všechny záběry jsou skutečné snímky/videa aplikace, text kolem je jen titulky a patička. Reel je bez hudby i zvuku.
- Zavřený panel „Pracovní verze dat“ (localStorage `wtte-banner=closed`) při 1920×1080 rozbil rozvržení mapy (mapa zmizela). Záběry jsou proto s otevřeným pruhem. Aplikaci jsem neměnil; stojí za samostatné ověření.
- Překryv v porovnání používá barvy modrá/zlatá; legendu překryvu záběr neukazuje, titulek proto říká jen „překryv obou perspektiv“.
- Titulky Reelu jsou v bezpečných zónách podle běžných pravidel IG (horních 250 px a dolních 340 px bez textu), neověřeno v aplikaci Instagram. Odkaz v appce vrací HTTP 200; přehrání na telefonu a vzhled na reálném IG jsem nezkoušel.
- Role (Obyčejný obyvatel apod.) nejsou v materiálech slibovány jako znalosti jednotlivce; záběry ukazují výchozí roli.
