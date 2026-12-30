# Spatial Continuity · hraniční audit

> Archiv experimentu PR #30. Původní doporučení se týká revize `fb14c70`. [Nová kontrola včetně přesunů mimo hranici](OBSERVER_ATLAS.md).

**Doporučení pro tuto větev je zatím neslučovat.** Na původních modelových hranicích zmizelo 163 velkých rozdílů v čistém součtu. V nezávisle zvolených polohách u podobných hranic ubylo 165. Další zkouška odhalila 729 nových velkých rozdílů na dnešních statistických hranicích uvnitř jedné zóny. Výběry mají odlišné jmenovatele a nereprezentují četnost pohybu uživatelů. Celosvětové zlepšení tím prokázáno není. Nový výběr země patří pouze do experimentu.

[Metoda](../GLOBALIZATION.md#poloha-a-prostorová-nejistota) · [Všech 145 dvojic v roce 1949](SPATIAL_1949.csv) · [Licence](../LICENSING.md#spatial-continuity)

## Co se při pohybu mění

Výchozí stav je 742009f, sloučený PR #29. Pro každou dvojici měříme absolutní rozdíl počtu světadílů v horizontu panáčka pro stejnou roli a rok. Velký rozdíl znamená nejméně pět. Dvě stejně dlouhé množiny mohou obsahovat jiné názvy. Nejde o počet doložených znalostí. Každý bod má pět rolí, běžný přístup. Dvojice nezaručuje průchodnou cestu ani historické osídlení.

* Původní global-stress používá 145 dvojic po čtyřech půleních úseku délky 2°, nejvýše 0,125°. Kontrola používá posunutou mřížku, opačný směr vyhledávání a šest půlení, nejvýše 0,03125°. U stejné dvojice zón vyžaduje odstup začátků alespoň 0,5°. Byla připravena před změnou výpočtu. Nejde o nezávislé společnosti. Po prvním vyhodnocení byla zpřísněna ochrana arktické Kanady, takže finální čísla jsou opakované měření. Před tímto krokem bylo v kontrole roku 1949 velkých rozdílů 140.
* Dodatečný test vyhledá na 2° mřížce první platnou dvojici pro každou kombinaci různých dnešních kódů uvnitř jedné zóny roku 1950. Šest půlení, 234 dvojic. Záměrně hledá místo selhání nové metody. Nepokrývá hranici mezi polygonem a chybějící geometrií ani všechny ostrovy.

| Rok | Původní průměr | ≥5 z 725 | Kontrolní průměr | ≥5 ze 730 | Uvnitř zóny ≥5 z 1 170 |
|---|---:|---:|---:|---:|---:|
| 1900 | 1,142 → 1,098 | 113 → 102 | 1,132 → 1,093 | 113 → 107 | 0 → 19 |
| 1930 | 1,553 → 1,421 | 161 → 138 | 1,571 → 1,448 | 164 → 141 | 0 → 70 |
| 1949 | 1,679 → 1,244 | 185 → 127 | 1,727 → 1,299 | 193 → 134 | 0 → 176 |
| 1950 | 1,124 → 0,884 | 71 → 53 | 1,155 → 0,926 | 76 → 57 | 0 → 92 |
| 1960 | 0,804 → 0,543 | 57 → 30 | 0,807 → 0,553 | 58 → 31 | 0 → 135 |
| 1970 | 0,357 → 0,219 | 19 → 2 | 0,355 → 0,210 | 19 → 1 | 0 → 158 |
| 2000 | 0,074 → 0,043 | 8 → 4 | 0,074 → 0,010 | 8 → 1 | 0 → 74 |
| 2026 | 0,069 → 0,010 | 6 → 1 | 0,068 → 0 | 6 → 0 | 0 → 5 |

V kontrole přes osm let má běžný režim stále 325 velkých rozdílů, experiment 637 → 472 z 5 840. U pravděpodobných světadílů experimentu je to 485 → 442. Ani na jednom konci kontrolních dvojic nenarostl počet pravděpodobných světadílů. Identifikátory prvků v režimu Pouze doložené se shodují. To nevylučuje chybnou hypotézu. V roce 2026 u 16° z. d. mezi 17,875° a 18° s. š. zůstává u běžného obyvatele rozdíl 7 proti 0 kvůli přísnějšímu prahu v oblasti Sahary. Maximum původní sady tak v tomto roce stouplo z 6 na 7.

### Diagnóza roku 1949

V CSV jsou konce ve skutečném pořadí měření. Sloupec outside označuje kód chybějící v původním seznamu zemí aspoň jedné zóny, partial omezené pokrytí, bands dvojici národních kategorií (−1 bez údajů, 0 pod všemi prahy, 1–3 počet dosažených prahů). Sloupce before a after počítají role s velkým skokem. U bothEligibleLarge procházejí na obou stranách školní podmínky, takže rozdíl sám školní práh nevysvětluje. Příznaky se překrývají.

* 144 ze 145 úseků má stejný statistický kód na obou koncích. U 100 nesedí alespoň jeden seznam zemí. Tam velké skoky klesly ze 117 na 59. V 38 dvojicích s nepřímým pokrytím naopak vzrostly ze 75 na 91. U 26 zbývajících velkých skoků procházejí obě strany školním prahem. Další příčinou je regionální kalendář, případně místní zpráva nebo záznam.
* **Rumunsko**, 46° s. š., 23,875–24° v. d., 9,66 km. Běžný obyvatel 6/0 → 6/6. Obě polohy mají vlastní oporu v řadě ROU, ačkoli atlas přepíná střední Evropu na pontskou step. Přístup k atlasu v konkrétní domácnosti neznáme.
* **Sever Argentiny**, 64° z. d., 24,125–24° j. š. Běžný obyvatel 6/0 → 6/1. Výběr ARG odstranil brazilskou statistiku, časový scénář brazilského vnitrozemí dál brzdí vzdálenější cíle. [Fernández, El Argentino, 9. vydání, titulní list, 1913](https://www.centromanes.org/wp-content/uploads/2020/09/31-Pequen%CC%83o-atlas-general-1913.pdf#page=1) dokládá školským ministerstvem schválený atlas vydaný v Buenos Aires. Nedokládá místní distribuci ani výuku o všech světadílech. [Chilská školní mapa z roku 1911](https://www.memoriachilena.gob.cl/602/w3-article-546966.html) je obdobně dokladem nabídky konkrétní mapy.
* **Argentina a Brazílie**, 30° j. š., 57,4375–57,40625° z. d. Běžný obyvatel 6/6 → 6/0. Jde o výběr mezi národními řadami. Nový ostrý rozdíl nemá lokální oporu. V celém dodatečném vzorku má 125 ze 176 velkých skoků roku 1949 alespoň jeden kód bez záznamu v stat-bands. Chybějící údaj není nízká docházka.
* **Kanada a Austrálie.** U 92° z. d., 48,875–49° s. š. i u 136° v. d., 32,125–32° j. š. zůstává 6/0. [Manitobská komise, historie školských obvodů](https://www.edu.gov.mb.ca/k12/docs/reports/boundaries/final_report.pdf#page=28) popisuje změnu financování a spor o konfesní školy. [Kativik, strategický plán, s. 13](https://www.kativik.qc.ca/wp-content/uploads/2021/07/STRATEGIC_PLAN_vf_EN_WEB.pdf#page=13) uvádí roztříštěný systém převzatý v Nunaviku roku 1978. [Škola v Alice Springs](https://education.nt.gov.au/news/2026/alice-springs-school-of-the-air-celebrates-75-years-of-outback-education) začala 8. června 1951. Tyto podklady podporují opatrnost u národních průměrů. Žádný neurčuje ostrou hranici v testovaném bodě ani příjem rozhlasových lekcí v roce 1949.
* **Kulturní hranice.** [Studie o rituálních tradicích Ewe na pomezí Ghany a Toga](https://www.cambridge.org/core/journals/history-in-africa/article/adavatram-madness-has-led-me-astray-ritual-archives-and-ewe-identities-on-the-ghanatogo-borderlands/75B99F81BC20D5AFCF5B7A5EB4217A41) ilustruje přeshraniční kulturní vazby. Z této vazby nelze odvodit znalost konkrétního světadílu ani shodnou dostupnost školy. V Addis Abebě 1980 naproti tomu lze vyloučit nesprávný vstup. Etiopských 12,3943 % je pod prahem obyvatele 20 %, ale nad prahem obchodníka 10 %. Dřívější somálské maximum 26,1404 % už nerozhoduje.

## Změna v čase a historické prameny

Stejných 96 poloh × 34 let × 5 rolí × 2 režimy jako v PR #29, tedy 32 640 kombinací na verzi včetně neplatných poloh. V obou verzích se shodují zóny i ID doložených tvrzení. Skok znamená čistou změnu počtu světadílů v platných dvojicích. Pokrytí je součet výskytů u jednotlivých rolí, nikoli počet nezávislých svědectví.

| Beta 1949–1950 | Počet dvojic | Rok 1949 | Rok 1950 | Čistý skok | Přírůstky ≥5 | Poklesy |
|---|---:|---:|---:|---:|---:|---:|
| Studie | 310 | 1 115 → 1 254 | 1 854 → 1 852 | 739 → 598 | 71 → 47 | 0 → 4 |
| Kontrola | 125 | 456 → 456 | 701 → 685 | 245 → 229 | 22 → 18 | 0 → 0 |

Ve studii se zvyšuje zejména dřívější pokrytí, v kontrole celé snížení skoku pochází z menšího počtu odhadů v roce 1950. V Dakaru u středu i posunuté polohy klesá počet pro obchodníka ze čtyř na jeden a pro cestovatele ze dvou na nulu. Končí možnost ze starší řady, nová řada má jiný ukazatel. Není to doklad zapomínání. Výchozí režim má dál skok 130 a 46. Roku 2026 je v městské betě stále 2 170 a 875 výskytů. Na původních hranicích přes osm let pokrytí klesá z 54 298 na 53 918, v kontrole z 54 959 na 54 083. Nelze tvrdit, že každé zmírnění rozdílu přineslo nové poznání.

V roce 1801 klesl ve výchozí studii počet ztracených vnějších oblastí z 334 na 326. Po odečtení dvaceti oblastí přeřazených mezi domácí je to 314 → 306. V kontrole beze změny 108, po odečtení 98. V betě po odečtení domácích položek zůstává nula v obou souborech. Srovnáváme množiny regionů, nikoli sílu nebo důvod odhadu. Pro ostatní přechody, například z mughalské perspektivy v Dillí, chybí podklad ke společnému přenesení všech dřívějších cílů. Neprodlužujeme proto plošně obchodní sítě ani paměť.

Nové místní kanály používají v obou režimech jen hypotézu v okruhu 8 km. Okruh i vybrané role jsou redakční omezení. Konec okna ukončuje vstup, ne nutně účinek paměti v betě.

* [The Surrender of Cairo, 7. října 1801, s. 4, zpráva z Vídně](https://tile.loc.gov/storage-services/service/sgp/sgpbatches/batch_dlc_forest_ver01/data/sn83045242/print/1801100701/0004.pdf) popisuje zprávu u osmanské vlády i ohlas ve městě. V Konstantinopoli roku 1801 se u úředníka, učence a obchodníka připouští Egypt, Francie a Británie. Zdroj nejlépe podporuje dvůr. Obchodní publikum je slabší hypotéza. Z devíti přírůstků sedm obnovuje dřívější položku.
* [Archivo General de Indias, PARES 4081849](https://pares.mcu.es/ParesBusquedas20/catalogo/description/4081849), pouze katalog. Dopis č. 29 z Limy ze dne 23. srpna 1801 španělskému ministru války podporuje možnost znalosti Španělska u úředníka. Ve výchozím modelu obnovuje Iberii. Bez zobecnění na oblast And nebo na obchodníky.
* [Parks Canada, The Forks and Immigration](https://parks.canada.ca/lhn-nhs/mb/forks/culture/histoire-history/immigration) dokládá přijímací budovy z roku 1872, nábor v Evropě a spojení přes USA. Ve Winnipegu 1872–1920 připouštíme u cestovatelů, úředníků a obchodníků kontakt s názvem Evropy. Instituce nedokládá, že každý návštěvník přijel z Evropy nebo používal mapu.

## Reprodukce

Spustit v kořeni s dostupným commitem 742009f, Node 22+ a Python 3.10+. Výpis spatial-report uvádí počet, průměr, počet velkých skoků, maximum a součet obou konců. Při změně přísných výsledků nebo souřadnic se zastaví. Čisté pracovní kopie vyžadují npm ci. Soubory pro regeneraci statistických vstupů popisuje licenční evidence.

```sh
npm ci
npm run data:build
git worktree add --detach ../spatial-base 742009f
cp scripts/knowledge/spatial-control.mjs ../spatial-base/scripts/knowledge/
(cd ../spatial-base && npm ci && npm run data:build)
sample() {
  node scripts/knowledge/global-stress.mjs > "$1"
  node scripts/knowledge/globalization.mjs > "$1"1
  node scripts/knowledge/globalization.mjs --control > "$1"2
  node scripts/knowledge/spatial-control.mjs "$1" > "$1"3
}
(cd ../spatial-base && sample /tmp/b)
sample /tmp/a
node scripts/knowledge/spatial-seams.mjs > /tmp/seams
node scripts/knowledge/spatial-diagnosis.mjs /tmp/b /tmp/a > /tmp/pairs.csv
diff /tmp/pairs.csv docs/audits/SPATIAL_1949.csv
python3 scripts/knowledge/spatial-report.py /tmp/b /tmp/a /tmp/seams
npm run check
npm run e2e
```

Hranice modelových oblastí a dnešních států je třeba hodnotit společně. Před nasazením doporučujeme rozlišit přímo v mapě nedostatek podkladů od odhadu pod prahem a prověřit příhraniční okresy s místními školními výkazy. Přesouvání skoku o pevný počet kilometrů ani automatické převzetí vyšší hodnoty nesplní tento požadavek.
