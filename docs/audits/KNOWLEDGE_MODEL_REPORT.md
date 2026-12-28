# Model šíření, uchovávání a zapomínání znalostí: audit, srovnání, citlivost

> **Archiv vývojového experimentu k a410e3c.** Původní výsledky a snímky předcházejí integraci #25 a výměně statistik. Pro rozhodnutí o vydání použijte [nezávislý audit PR #24](PR24_INDEPENDENT_AUDIT.md). The following development results and licensing notes are historical. See the new audit and [current data credits](../LICENSING.md).


Prosinec 2026. Pravidla nového modelu popisuje [metodika](../KNOWLEDGE_DIFFUSION.md#česky). Tabulky lze kdykoli vytvořit znovu, viz [Jak výsledky zopakovat](#jak-výsledky-zopakovat).

**In English.** The former engine (commit `e780b7f`) treated a contact as knowledge and its end as ignorance. In 34 places 3,106 entries vanished from one year to the next, 1,912 of them documented or probable. Merchants also knew every partner of their whole trade segment, so a merchant in London in 790 BCE "probably" knew Egypt. The new engine keeps what people knew in living memory and in dated texts, maps and traditions, and lets news travel only along paths that are possible in time. Of 190 historical cases the former engine meets 94 and the new one all of them. These cases were written along with the new model, so they show the difference and are no independent proof. An independent test with hidden documents first came out worse for the new engine (110 instead of 129 of 274 documented regions, although with fewer unconfirmed ones). The missing links were then looked up in sources and added. It now arrives at 171. The strongest assumption is how long a record counts after its last dated trace. No value within the tested ranges creates an anachronism in the cases. No historian has reviewed the model.

## Shrnutí

* Konec kontaktu už neznamená zapomenutí. Znalost přechází do živé paměti, a pokud ji zachytil text, mapa nebo tradice, zůstává těm, kdo je uměli použít. Zároveň nic netrvá věčně bez datované stopy.
* Znalost se nešíří sama. Zpráva potřebuje cestu možnou v čase a nejvýš jednoho prostředníka. Obchodníci proto znají méně cizích oblastí, úředníci a učenci mají lépe doložené důvody.
* Po roce 1800 nerozhoduje pevný náskok role, ale podíl lidí, kteří v dané oblasti prošli školou nebo uměli číst, a dostupnost rozhlasu.
* Režim „Pouze doložené“ dává stejné výsledky až na jednu opravenou chybu ve výpočtu vzdálenosti.
* Srovnání mluví ve prospěch nového modelu, ale není to důkaz jeho správnosti. Kde je slabý, je popsáno níže.

## Co bylo na původním modelu slabé

Příklady jsou spočítané na původním enginu s dnešními daty.

| Slabina | Příklad | Nový model |
|---|---|---|
| Kontakt platil za znalost jen po dobu svého trvání. | Taíno na Hispaniole znali Iberii do roku 1500, roku 1501 už ne. Španělé přitom na ostrově žili dál. | Navazující kontakty a paměť, konec má důvod. |
| Konec společnosti smazal i doložené znalosti. | Učenec v Římě měl roku 1600 na mapě 53 míst, z toho 39 doložených. Roku 1650 jich zbylo 9 a doložené žádné. | Paměť přechází podle toho, zda lidé zůstali. Texty zůstávají jejich čtenářům. Roku 1650 má 144 míst, většinou jako možná z knih. |
| Člen obchodní sítě znal všechny členy svého úseku. | Londýnský obchodník roku 790 př. n. l. „pravděpodobně“ znal Egypt, Levantu, Anatolii i Maghreb. Obchodník v Cahokii znal Mexiko a Mayy, obchodník v Kongu roku 1490 Saharu. | Přímý partner, nebo jeden prostředník. Ani jeden z nich tato místa nezná. |
| Doslech závisel jen na vzdálenosti. | Zpráva přešla širé moře, když byly obrysy oblastí dost blízko. Obchodník v Nové Kaledonii roku 1000 „pravděpodobně“ znal Austrálii, běžný člověk na Yucatánu možná Kubu. | Doslech jde od souseda k sousedovi. |
| Texty a mapy nehrály roli, pokud nešlo o tvrzení téže společnosti. | Učenec v Pekingu měl roku 1500 na mapě devět oblastí a žádné místo z knih. | 54 děl a tradic v 80 datovaných opisech pro 23 společenství čtenářů a posluchačů. |
| Osadníci neznali vlastní domov. | V Sydney roku 1800 nikdo nevěděl o Britských ostrovech. | Datované příchody z původní vlasti. |
| Role měly po roce 1800 pevný náskok 10, 20, 25 a 35 let a zprávy zpoždění 5 let na 2 500 km. | Pro tato čísla neexistuje pramen, došla k tomu i [zpráva o moderních údajích](MODERN_EVIDENCE.md). Roku 2026 vycházelo všech 665 dvojic oblast a světadíl jako pravděpodobné, v Timbuktu stejně jako v Londýně. | Údaje o školách, gramotnosti a rozhlasu po desetiletích, s přiznanými mezerami. |
| Vzdálenost přes datovou hranici se počítala špatnou stranou. | Obchodníci v Laponsku „měli za sousedy“ subarktickou Kanadu. V režimu „Pouze doložené“ dostali záznamy o Grónsku. | Opraveno a pokryto testem. |
| Zmizení nemělo vysvětlení. | Atlas jen obecně uvedl, že skončil interval modelu. | Důvod, rok, předpoklad a pramen u každého místa. |

Dobře navržené a zachované zůstalo oddělení dokladů od odhadů, směrové kontakty se zpožděním a rolemi, režim „Pouze doložené“ a volba přístupu ke zprávám.

## Srovnání

Oba enginy dostaly stejná data a stejné otázky. Původní je commit `e780b7f`, tedy hlavní větev těsně před touto změnou.

### Jeden příklad v atlasu

Běžný obyvatel Kalikatu roku 1440, sedm let po poslední výpravě Čeng Chea. Původní model mu nechal jen jižní Indii a Srí Lanku. Nový ukazuje i jižní Čínu, o které ještě mohli vyprávět pamětníci, tři oblasti, se kterými přístav dál obchodoval, a Mekku, ke které se obracela modlitba místních muslimů. U každého místa vysvětluje proč.

| Původní | Nový |
|---|---|
| ![Kalikat 1440 v původním modelu: na mapě je jen jižní Indie a Srí Lanka, u jižní Číny chybí odhad](knowledge-model/calicut-1440-before.jpg) | ![Kalikat 1440 v novém modelu: přibyla jižní Čína, Malajské souostroví, Arábie, Írán a Mekka, panel vysvětluje původ znalosti a živou paměť](knowledge-model/calicut-1440-after.jpg) |

Roku 1470 už jižní Čína na mapě není a panel řekne, kdy a proč skončila:

<img src="knowledge-model/calicut-1470-why.jpg" width="380" alt="Kalikat 1470: jižní Čína byla na mapě naposledy roku 1463, zdroj skončil 1433 a šlo jen o hypotézu, kterou model drží jednu generaci">

### Historické případy

190 případů s historickým důvodem je v [history-cases.ts](../../tests/fixtures/history-cases.ts). Posuzuje se jen stupeň (nezná, možná, pravděpodobně, doloženo), protože původní engine své důvody pojmenovával jinak.

| Skupina | Případů | Původní | Nový |
|---|---:|---:|---:|
| Kdo spolu jednal, věděl o sobě | 21 | 17 | 21 |
| Řetěz partnerů nepřenese znalost z konce na konec | 19 | 8 | 19 |
| Zprávy z úřadu a od poslů zůstávají těm, kdo sloužili | 16 | 2 | 16 |
| Žádné anachronismy | 21 | 20 | 21 |
| Konec kontaktu není zapomenutí a paměť netrvá věčně | 26 | 11 | 26 |
| Texty, mapy a tradice přežijí paměť pro ty, kdo je uměli použít | 38 | 14 | 38 |
| Osadníci znají svůj původ, ostatní ho nedědí | 10 | 2 | 10 |
| Doložené ztráty a odmítnutí | 5 | 3 | 5 |
| Kontakt patří těm, kdo ho měli | 6 | 5 | 6 |
| Po roce 1800 rozhoduje oblast, ne náskok role | 28 | 12 | 28 |
| **Celkem** | **190** | **94** | **190** |

Původní engine ve 20 případech znal něco, co případ vylučuje, v 60 neznal, co případ očekává, a ve 22 se lišil stupněm.

**Pozor na výklad.** Případy vznikaly spolu s novým modelem. Ukazují, v čem se oba liší, a hlídají, aby se to nezměnilo. Nezávislým důkazem nejsou.

### Zkouška na skrytých dokladech

Nezávislejší je tato zkouška: oběma enginům se odeberou všechna tvrzení atlasu a ptáme se jich na 274 oblastí, o kterých má táž společnost v témže roce záznam. Kolik z nich odvodí jen z obecných pravidel?

| | Původní | Nový, první pokus | Nový po doplnění vazeb |
|---|---:|---:|---:|
| doložené oblasti, ke kterým engine dojde | 129 (47,1 %) | 110 (40,1 %) | 171 (62,4 %) |
| z toho jako pravděpodobné | 89 | 32 | 64 |
| průměrný počet cizích oblastí, které přitom ukáže | 10,8 | 7,9 | 11,3 |
| z nich potvrzených některým záznamem téže společnosti | 59,5 % | 63,5 % | 67,7 % |

První pokus dopadl pro nový model hůř: byl přesnější, ale neznal řadu dobře doložených vazeb. Chyběly správa římských provincií, amarnské dopisy, Řekové na perském dvoře, poslové Chanů, místodržící v Ifríkiji, plavby z Islandu do Grónska, řecký a fénický obchod na západě a Hekataios. Ke každé jsem dohledal pramen a přidal ji i s testem, který hlídá, kdy a pro koho neplatí. Poslední sloupec proto už není nezávislý výsledek, ale stav po opravě.

Opačný směr, tedy místa, o kterých prameny říkají, že je tehdy nikdo neznal, se takto ověřit nedá. Atlas má jen pár takových záznamů a oba enginy v nich obstály.

### Co mizí z mapy

34 míst, pět rolí, všechny roky, ve kterých se něco mění.

| | Původní | Nový |
|---|---:|---:|
| porovnaných kroků v čase | 6 484 | 12 698 |
| položky, které skončí po období slábnoucí paměti nebo starého záznamu | 0 | 4 195 |
| položky, které zmizí z roku na rok | 3 106 | 54 |
| z toho rok předtím doložené nebo pravděpodobné | 1 912 | 23 |
| položky, které zmizí roku 1801 při přechodu na regionální model | 759 | 6 |

Všech 54 náhlých konců připadá na dvě chvíle, kdy na místě začal žít někdo jiný: Grónsko roku 1451 (Inuité po Seveřanech) a Kyjev roku 862 (Rus po stepních kočovnících).

### Kolik cizích oblastí lidé znají

Jedno místo v každé z 95 oblastí. Medián, 90. percentil a maximum.

| Období | Role | Původní | Nový |
|---|---|---:|---:|
| před rokem 1500 | běžný obyvatel | 1 / 3 / 7 | 1 / 3 / 6 |
| před rokem 1500 | obchodník | 9 / 20 / 32 | 3 / 10 / 17 |
| před rokem 1500 | cestovatel | 4 / 11 / 25 | 2 / 5 / 14 |
| před rokem 1500 | úředník | 5 / 13 / 25 | 2 / 6 / 13 |
| před rokem 1500 | učenec | 4 / 11 / 19 | 2 / 6 / 16 |
| 1500–1800 | běžný obyvatel | 1 / 3 / 7 | 1 / 3 / 6 |
| 1500–1800 | obchodník | 7 / 21 / 30 | 3 / 10 / 15 |
| 1500–1800 | cestovatel | 4 / 10 / 25 | 2 / 5 / 14 |
| 1500–1800 | úředník | 4 / 13 / 21 | 2 / 7 / 13 |
| 1500–1800 | učenec | 3 / 11 / 18 | 2 / 6 / 11 |
| od roku 1801 | běžný obyvatel | 1 / 3 / 6 | 1 / 4 / 6 |
| od roku 1801 | obchodník | 6 / 11 / 15 | 4 / 8 / 15 |

Počítají se jen oblasti modelu. Pojmenovaná místa z knih, kterých učencům přibylo nejvíc, tu nejsou.

### Světadíly po roce 1800

Běžný obyvatel, 95 oblastí krát 7 světadílů, tedy 665 dvojic. První číslo jsou dvojice možné, druhé pravděpodobné.

| Rok | Původní | Nový |
|---|---:|---:|
| 1850 | 0 / 0 | 73 / 0 |
| 1900 | 54 / 0 | 168 / 90 |
| 1950 | 326 / 18 | 295 / 258 |
| 1975 | 401 / 221 | 245 / 371 |
| 2000 | 39 / 626 | 140 / 525 |
| 2026 | 0 / 665 | 63 / 602 |

Rozdíly mezi oblastmi jsou větší a trvají déle. V Kjótu jsou vzdálené světadíly pro běžného obyvatele pravděpodobné už kolem roku 1900, v Timbuktu zůstávají možné dodnes. V Addis Abebě model roku 1980 raději neodpoví, protože poslední údaj před devadesátými lety je z roku 1950.

### Režim „Pouze doložené“

Z 12 240 porovnaných lidí se výsledek liší u 4, vždy v severní Skandinávii. Jde o opravenou chybu s datovou hranicí. V podrobnější mřížce s 52 105 lidmi to bylo 24 rozdílů, opět jen tam.

### Rychlost a velikost

Výpočet jednoho pohledu trvá v průměru 0,75 ms, dříve 0,44 ms. Nejpomalejší z 768 měřených pohledů potřeboval napoprvé 70 ms a při dalším průchodu 16 ms, posouvání panáčka i časové osy tedy zůstává plynulé. Vysvětlení hledá jiné roky až ve chvíli, kdy se pohyb zastaví, a po krátkých dávkách. Hlavní soubor aplikace vzrostl ze 725 na 777 kB, po kompresi z 223 na 239 kB.

## Citlivost na předpoklady

Každý parametr byl posunut na oba konce rozumného rozpětí, vše ostatní zůstalo. Mínus jsou odhady, které zmizí, plus nové a ± změny stupně, vždy v procentech všech odhadů publikovaného modelu.

| Parametr | Hodnota | Změna na | před rokem 1500 | 1500–1800 | od roku 1801 | změněných případů ze 190 |
|---|---:|---:|---:|---:|---:|---:|
| Žijící pamětníci | 30 | 20 | ±0,1 | −0,2 ±0,2 | 0 | 6 |
| | | 40 | +0,1 ±0,1 | +0,1 ±0,1 | 0 | 1 |
| Živá paměť | 80 | 60 | −0,6 | 0 | 0 | 0 |
| | | 120 | +0,1 | +0,7 | +0,3 | 0 |
| Záznam po poslední stopě | 100 | 50 | −0,2 | −2,2 | −4,6 | 1 |
| | | 200 | +1,0 | +1,9 | +8,0 | 0 |
| Zpoždění přes prostředníka | 1 | 0 | +0,2 | 0 | 0 | 0 |
| | | 20 | 0 | 0 | 0 | 0 |
| Úseky sítě | 2 | 1 | −3,2 | −1,5 | 0 | 2 |
| | | 3 | 0 | 0 | 0 | 0 |
| Školství před statistikou | 30 | 0 | 0 | 0 | −1,0 | 0 |
| | | 40 | 0 | 0 | 0 | 0 |
| Gramotnost od roku | 1820 | 1800 | 0 | 0 | 0 | 1 |
| | | 1870 | 0 | 0 | −0,1 | 1 |
| Rozhlas na 100 lidí | 20 | 10 | 0 | 0 | ±0,3 | 1 |
| | | 30 | 0 | 0 | −0,1 | 0 |
| Podíl lidí se školou | viz metodika | nižší | 0 | 0 | +1,1 ±2,3 | 8 |
| | | vyšší | 0 | 0 | −1,9 ±2,4 | 5 |
| **vše, lidé znají méně** | | | −4,0 ±0,1 | −3,9 ±0,2 | −7,7 ±2,6 | 17 |
| **vše, lidé znají více** | | | +1,4 ±0,1 | +2,7 ±0,1 | +9,5 ±2,5 | 10 |

* **Nejvíc záleží na délce života záznamu** po poslední datované stopě. Pro 19. století rozhoduje, zda knihy, které byly naposledy doložené v 18. století, ještě někdo četl. Přesnější odpověď dají jen další datované opisy a vydání.
* **Třetí úsek obchodní sítě nic nepřidá.** Dva prostředníci srazí jistotu pod *možné*, takže výsledek nezávisí na tom, zda je povolen.
* **Anachronismus nezpůsobí žádná hodnota.** Ve skupině „Žádné anachronismy“ se nezmění ani jeden případ, ani když se všechny předpoklady posunou naráz. Ze záporných případů se jich změní sedm: Kalikat roku 1464 a Londýn roku 1819 leží přímo na hranici parametru, pět dalších jsou prahy školního vzdělání (Kjóto 1870, Sydney 1850, Cusco, Timbuktu a Kábul 1900).
* **Mřížka podceňuje paměť.** Roky v ní nejsou vybrané podle konců kontaktů, proto vypadá vliv délky paměti malý. Kolik let místo na mapě vydrží, určuje parametr přímo.

## Co se nedalo obhájit a co je místo toho

| Záměr | Proč ne | Bezpečnější varianta |
|---|---|---|
| Číselné pravděpodobnosti znalosti | Žádný pramen neudává, kolik lidí místo znalo. Číslo by vypadalo jako měření. | Dva stupně, u každého důvod a označení, zda je doložený, nebo předpokládaný. |
| Plně automatické šíření po síti | Chybí údaje o tom, jak často se zprávy předávaly dál. Bez nich model rychle propojí celý svět. | Cesty možné v čase, nejvýš jeden prostředník, mechanismy se neřetězí. |
| Plynulé zapomínání podle křivky | Literatura dává jen řád: jedna a tři generace. | Tři pojmenované stavy s přiznanou délkou. |
| Dědění paměti při každé změně společnosti | Někde lidé zůstali, jinde přišli jiní. | 106 dvojic společností se zařazením, přistěhovalci cizí paměť nedědí. |
| Rychlost zpráv podle vzdálenosti a náskok rolí po roce 1800 | Školní mapa ukáže všechny světadíly naráz. Pro náskoky není pramen. | Podíl lidí se školou, gramotnost a rozhlas po desetiletích. |
| Noviny, telegraf, televize a internet jako samostatné řady | Srovnatelné údaje po oblastech a desetiletích pro většinu světa nejsou. | Zůstávají jako datované kontakty a souvislosti ve vysvětlení. |
| Delší paměť u společností bez písma | Platí jen tam, kde tradici někdo udržoval, a to je potřeba doložit. | Pojmenované tradice, zatím maorská a Yolŋu z Arnhemské země. |

## Otevřená omezení

* **Úplnost.** Texty, střediska, úřady a ztráty jsou výběr. Chybí například Hanno a Himilkón, raná abbásovská znalost al-Andalus, poselstva mezi Ílchány a Jüany, ranní tisk o Novém světě mimo doložená tvrzení, hanzovní kontory a Čchüan-čou. Bez pramenu jsem je nepřidával.
* **Obsah textů.** Nositel ukáže jen místa, ke kterým má atlas citaci, a několik vypsaných. Skutečné knihy jich obsahují víc.
* **Společenství.** Nizozemské Kapsko, Hausové a Kongo nemají zařazení k náboženské obci. Jiná svatá místa než Jeruzalém a Mekka v modelu nejsou.
* **Původ.** Zotročení Afričané ve španělském Karibiku a havajská tradice o Kahiki chybějí, stejně tak spor o styky Polynésie s Amerikou.
* **Hrubé oblasti.** Obrysy se překrývají (Lhasa leží v oblasti Gangy, Ágra v tibetské). Nizozemsko patří ke střední Evropě. Některé obecné společnosti pokrývají i dvě oblasti, například Arábii a Africký roh, takže obchodník z Adulis kolem začátku letopočtu dostává vazby obou břehů. To jsou vlastnosti dat, ne enginu.
* **Přechody v datech.** Po roce 1240 má Kyjev jen obecný regionální model. Mayové, Quito a Lima nemají do roku 1578 vazbu na Iberii, mughalský dvůr na evropské oblasti.
* **Moderní údaje.** Etiopie nemá údaj mezi rokem 1950 a devadesátými lety, středoatlantské pobřeží USA před rokem 1870. Údaje za státy zakrývají rozdíly uvnitř zemí, mezi ženami a muži i mezi městem a venkovem.
* **Licence údajů.** Údaje o školách nesou poznámku o autorských právech autorů a údaje o rozhlasu žádnou licenci neuvádějí. Repozitář z nich obsahuje jen výpis po desetiletích, podmínky shrnuje [LICENSING.md](../LICENSING.md#third-party-material-in-or-used-by-the-repo).
* **Posouzení.** Prameny jsem dohledal a přečetl jako AI. Řada z nich jsou přehledy a encyklopedie, ne edice pramenů. Model ani jeho data neposuzoval historik.

## Změněné starší testy

Sedm jednotkových testů a jeden test v prohlížeči hlídaly chování, které měl nový model změnit. Žádný test nebyl vypnut.

| Test | Dřív | Teď |
|---|---|---|
| Cestovatel ve Filadelfii 1800 | Británie jen možná z dopisů | pravděpodobná díky pamětníkům z doby před revolucí, od roku 1806 možná z dopisů |
| Poselstvo Haudenosaunee 1710 | rok poté nic | jedna generace paměti, od roku 1741 nic |
| Zprávy o kabelu 1866 | jen rok 1866 | paměť do roku 1896 |
| Atlas Kozenn v Olomouci 1861 | nový pro učence | nový pro úředníky, učenci už měli starší tištěné atlasy |
| Kroky časové osy v Římě | rok 1855 z náskoku učence | rok 1900 z údajů o školách |
| Sendai 1800 | učenec bez světadílů | možné z map tištěných v Japonsku podle Ricciho |
| Tisk v Lāhainā, Istanbulu a Kantonu | rok předtím nic | v Istanbulu a Kantonu starší knihy, na Havaji nic |
| Hispaniola v prohlížeči | roku 1501 mezera | kontakt pokračuje, mezeru teď ukazuje Kalikat roku 1464 i s důvodem |

## Jak výsledky zopakovat

```sh
npm ci
npm run data:build
npm run knowledge:compare                          # původní engine proti pracovní kopii, asi minuta
npm run knowledge:compare -- e780b7f 4442f5e       # první pokus se skrytými doklady
npm run knowledge:sensitivity                      # asi tři minuty
npm run research:observers                         # světadíly po roce 1800
```

Skripty nepoužívají náhodu ani síť a při stejných datech dají stejná čísla. Změní se jen údaj o rychlosti.
