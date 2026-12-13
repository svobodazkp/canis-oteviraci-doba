# QA protokol – CANIS 2.0.0 (`canis-v2`) a porovnání s v1

| | |
|---|---|
| **Testovaná revize** | `40d48c44e8f25213ed98dc5af8cd36952badd638` (větev `main`, commit „Přidat samostatné rozšíření CANIS 2.0.0…“) |
| **Datum testu** | 13. 12. 2026, 21:00–21:25 (Europe/Prague) |
| **Tester** | Claude (Anthropic), nezávislý test podle `canis-v2/CLAUDE.md` |
| **Prostředí** | Linux (cloudový sandbox), Node.js 22.23.5, Python 3.13, Playwright 1.63.0, Chromium build 1243 (headless, rozšíření přes `--load-extension`, čistý dočasný profil) |
| **Síť** | Odchozí provoz jde přes proxy s povoleným seznamem domén. canis.cz, canis.sk, cxs.cz, google.com, facebook.com, example.org byly proxy **odmítnuty (HTTP 403)**. Živý průchod proti skutečným webům proto nešlo provést. |
| **Zdrojové soubory** | Nezměněny. Do repozitáře přibyl jen tento soubor. |

> **Rozhodnutí vlastníka (13. 12. 2026, 21:31):** programovat bude GPT podle tohoto protokolu. Prioritou je **maximální komfort uživatele a automatické procházení** (Google Mapy, Mapy.cz / Firmy.cz atd.) pro kontroly **do 31. 12. 2026**. O tom, co se změní, rozhoduje vlastník. Pořadí oprav pro tento cíl je v **kapitole 8**. Riziko podle podmínek služeb (kap. 5) zůstává na rozhodnutí vlastníka.

> **Odchylka od zadání:** `CLAUDE.md` (bod 5) říká „Neposílej změny do repozitáře“. Vlastník repozitáře ale v zadání výslovně požádal o uložení protokolu do `canis-v2/QA_REPORT.md` na GitHubu. Proto byl nahrán **pouze tento soubor**, bez jakékoli změny kódu.

---

## 1. Shrnutí

- **Dodaný test `node tests/run.cjs` prošel (PASS)**, ale je slabý: zachytil jen **4 z 12** záměrně vnesených chyb (mutací). Nemůže dát falešné „Shoda“, může ale dát falešné PASS pro zastavení, kontrolu aktivní karty u snímků, zastaralý slovenský rozpis, formát CSV a další (kap. 3.2).
- **Rozšíření se v Chromiu načte a funguje:** ukázka, filtry, ruční úprava, validace, zastavení, opakovaný běh, oba exporty, úklid pomocného okna. Při nedostupných zdrojích **nic falešně nepotvrdí**.
- **Nalezeny 2 věcné chyby v logice v2:**
  - **V2-1 (vysoká):** ve dnech **21.–23. 12. a 28.–30. 12.** chybí referenční čas CANIS u všech 31 CZ poboček, takže kontrola v předvánočním týdnu nic nepotvrdí.
  - **V2-2 (střední):** Firmy.cz nikdy nepotvrdí týdenní rozpis, takže CZ pobočky u budoucího data automaticky nedosáhnou „Shoda“.
- **Živé ověření zdrojů: BLOCKED.** Žádný z cílových webů nebyl z testovacího prostředí dostupný. Ověřeno bylo jen chování při nedostupném zdroji.
- **Při porovnání byla nalezena vážná chyba i ve v1:** ve stejné dny (21., 23., 28. 12.) v1 označí všech 31 CZ prodejen jako **„zavřeno“**, což je chybný údaj (kap. 7).

**Doporučení (podle rozhodnutí vlastníka):** základem bude **v2** (automatické procházení). Před použitím na předvánoční týden opravit **V2-1, V2-2, V2-4** a provést jeden živý průchod. Pořadí oprav a akceptační testy pro GPT jsou v **kap. 8**.

---

## 2. Provedené příkazy

```bash
git fetch --depth=50 origin main && git merge --ff-only origin/main   # revize 40d48c4
node tests/run.cjs                                                     # dodaný test
node /tmp/qa/mutate.cjs        # 12 mutací v dočasných kopiích, každá spuštěna proti tests/run.cjs
node /tmp/qa/harness.cjs       # 26 vlastních scénářů (simulace prohlížeče, data.js + app.js beze změny)
node /tmp/qa/extra.cjs         # referenční časy 14.–28. 12., chování Firmy.cz
python3 /tmp/qa/ext.py         # Chromium + rozšíření: UI, ukázka, filtry, editor, exporty, průchody SK/CZ/PL, Zastavit
python3 /tmp/qa/win.py         # životní cyklus pomocného okna přes chrome.windows.getAll
python3 (v1) check_hours.source_web na uloženém vánočním rozpisu z data.js   # srovnání v1
```
Pomocné skripty byly mimo repozitář (`/tmp/qa`) a do repozitáře nahrané nejsou. Na požádání je lze přidat jako regresní testy.

---

## 3. Výsledky testů

Legenda: **PASS** = pozorováno a odpovídá očekávání · **FAIL** = pozorovaná chyba · **BLOCKED** = nešlo provést. Sloupec *Typ* odlišuje **pozorování** (test běžel) od **závěru z kódu**.

### 3.1 Dodaný test

| ID | Test | Výsledek | Typ |
|---|---|---|---|
| A1 | `node tests/run.cjs` (0,23 s, exit 0, výpis `PASS`) | PASS | pozorování |

### 3.2 Může simulace dát falešné PASS? (mutační test)

Do dočasné kopie `app.js` byla vždy vnesena jedna chyba a spuštěn dodaný test.

| ID | Mutace | Dodaný test | Výsledek |
|---|---|---|---|
| B1 | `state()` ignoruje rozdíl Google | zachytil | PASS |
| B2 | týdenní údaj přijat i o svátku | zachytil | PASS |
| B3 | nekontroluje identitu pobočky | zachytil | PASS |
| B4 | adventní rozpis nevyžaduje 9 poboček | **nezachytil** | FAIL |
| B5 | `sameUrl` přijme libovolnou doménu s `/maps/` | **nezachytil** | FAIL |
| B6 | snímek bez kontroly aktivní karty | **nezachytil** | FAIL |
| B7 | po běhu se neodebere oprávnění `<all_urls>` | zachytil | PASS |
| B8 | editor přijme 25:00 | **nezachytil** | FAIL |
| B9 | chybí upozornění na zastaralý SK rozpis | **nezachytil** | FAIL |
| B10 | CSV s čárkou místo středníku | **nezachytil** | FAIL |
| B11 | tlačítko Zastavit nic nedělá | **nezachytil** | FAIL |
| B12 | Firmy.cz týdenní údaj přijat (opak V2-2) | **nezachytil** | FAIL |

**Skóre 4/12.** Dodaný test ověřuje „šťastnou cestu“ a nedokáže odhalit regrese v zastavení, snímcích, exportu ani hraničních pravidlech. Falešné **„Shoda“** z něj nehrozí, falešné **PASS testu** ano.

### 3.3 Rozšíření v Chromiu (čistý dočasný profil, Snímky vypnuté)

| ID | Test | Výsledek | Typ / poznámka |
|---|---|---|---|
| C1 | Načtení rozbaleného rozšíření, service worker běží, listener ikony registrován (`onClicked.hasListeners() = true`) | PASS | pozorování |
| C2 | **Kliknutí na ikonu v liště** | **BLOCKED** | Nástrojovou lištu v headless nelze ovládat. Stránka byla otevřena stejným voláním jako ve `start.js` (`chrome.tabs.create(index.html)`). |
| C3 | Výchozí datum = nejbližší neděle v Praze (13. 12. 2026), popisek „Neděle 13. 12. 2026“ | PASS | pozorování |
| C4 | Vyzkoušet ukázku: 37 karet, Rozdíl 1 / Neúplné 8 / Shoda 28 | PASS | pozorování |
| C5 | Filtry: Rozdíl → 1 (Praha-Hloubětín), Země SK → 5, hledání „Plzeň“ → 2, Jen otevřené → 9 | PASS | pozorování |
| C6 | Úprava času: Google Hloubětín „8-14“ → Shoda (Rozdíl 0, Shoda 29); „8-99“ → „Opravte formát“; smazání → zpět „Rozdíl“ | PASS | pozorování |
| C7 | Export CSV: `UKAZKA_CANIS_2026-12-13.csv`, BOM UTF-8, `;`, 38 řádků (hlavička + 37), 19 sloupců, Hloubětín 08:00–14:00 / 08:00–14:30 / Rozdíl, žádné buňky se vzorcem | PASS | pozorování |
| C8 | Uložit protokol: HTML, 37 řádků, titulek „UKÁZKA • CANIS / Neděle 13. 12. 2026“, bez `<script>` | PASS | pozorování |
| C9 | Spustit kontrolu: potvrzovací dialog o ztrátě dat, během běhu je Spustit zakázáno a Zastavit povoleno | PASS | pozorování |
| C10 | Průchod rozsahu SK při nedostupné síti: dokončen za 15 s, všechny zdroje „Stránka není dostupná“, **žádné falešné potvrzení** (stav Neúplné) | PASS | pozorování |
| C11 | Zastavit během průchodu CZ: ukončeno po aktuálním kroku (7 s), zpráva „Zastaveno…“ | PASS | pozorování |
| C12 | Opakovaný běh (PL, bez katalogů): proběhl, výsledky přepsány | PASS | pozorování |
| C13 | Pomocné okno (`popup`) se otevře a po dokončení i po Zastavit **zavře** (`chrome.windows.getAll`) | PASS | pozorování |
| C14 | Oprávnění: před i po běhu jen 10 hostitelů z manifestu, `<all_urls>` nebylo uděleno | PASS | pozorování |
| C15 | Chyby JavaScriptu na stránce rozšíření | PASS (žádné) | pozorování |
| C16 | Když všechny zdroje selžou, hlavní zpráva zní „Hotovo • CANIS 0 · Google 0…“ | **FAIL (nízká)** | pozorování, viz V2-5 |

### 3.4 Scénáře na simulovaných datech (vlastní harness, kód v2 beze změny)

| ID | Scénář | Výsledek |
|---|---|---|
| S1 | Neděle 13. 12. 2026: datum a den | PASS |
| S2 | Devět otevřených CZ poboček (Kunratice, Vídeňská, ČB, OC Haná, Poruba, Pardubice, U Prazdroje, Hloubětín, Ústí) | PASS |
| S3 | Hloubětín CANIS 08:00–14:00 × Google 08:00–14:30 → Rozdíl | PASS |
| S4 | Chybná adresa / jiná pobočka → „Nepotvrzená pobočka“ | PASS |
| S5 | Jiný rok (13. 12. 2025) se nepřijme; 13. 12. 2026 se přijme | PASS |
| S6 | Běžná neděle bez výjimky (17. 1. 2027): CANIS Zavřeno, týdenní „Zavřeno“ na Google přijato | PASS |
| S7 | Zastaralý slovenský rozpis („Pondelok 22. 12.“) → upozornění, SK výjimka neověřena | PASS |
| S8 | Polská neděle: týdenní údaj Katovice nepotvrzuje | PASS |
| S9 | Dělená směna na profilu → „Více intervalů nebo rozpor“; editor dělenou směnu odmítne | PASS |
| S10 | Půlnoc v Praze: so 23:30 UTC (= ne 00:30) i so 22:30 UTC (= so 23:30) → výchozí datum 13. 12. | PASS |
| S11 | Shoda po ruční opravě (Google 8–14) a návrat po smazání | PASS |
| S12 | Prázdný zdroj → „Stránka není dostupná“, Neúplné | PASS |
| S13 | Editor: 25:00 odmítnuto, „Z“ = Zavřeno, „8:30-16“ = 08:30–16:00 | PASS |
| S14 | Firmy.cz: týdenní rozpis v běžný den (po 14. 12.) potvrdí čas | **FAIL** – viz V2-2 |
| S15 | Referenční čas CANIS 21., 23., 28. 12. 2026 | **FAIL** – viz V2-1 |

### 3.5 Průchod, snímky a přerušení (simulace API prohlížeče)

| ID | Scénář | Výsledek |
|---|---|---|
| P1 | Rozsah SK navštíví jen 5 Google profilů SK | PASS |
| P2 | Nepřístupné zdroje (stránka se nenačte): průchod skončí, ovládání se odemkne, problém je v hlášení | PASS |
| P3 | Přesměrování na `consent.google.com`: Google označen „souhlas“, dalších 30 profilů přeskočeno | PASS (funkčně), viz V2-4 |
| P4 | Snímky: **nesprávná aktivní karta** → snímek se nepořídí, poznámka „snímek nedostupný“, oprávnění odebráno | PASS |
| P5 | Snímky: odmítnuté oprávnění → pokračuje bez snímků s upozorněním | PASS |
| P6 | **Přerušení** (Zastavit uprostřed se snímky): ukončeno, `<all_urls>` odebráno, pracovní karta zavřena | PASS |
| P7 | Opakovaný běh vymaže snímky i ruční hodnoty | PASS |
| P8 | CSV (BOM, `;`, 38 řádků) a HTML (37 řádků) po průchodu | PASS |
| P9 | Protokol odpovídá vstupu (Hloubětín Rozdíl, 08:00–14:30) | PASS |

### 3.6 Živá kontrola (bod 4 zadání)

| ID | Test | Výsledek |
|---|---|---|
| L1 | Rozsah SK proti skutečným webům | **BLOCKED.** Proxy prostředí odmítla canis.cz, canis.sk, cxs.cz, google.com, facebook.com (HTTP 403). |
| L2 | Jeden český profil (Google / Firmy.cz) | **BLOCKED** (totéž) |
| L3 | Porovnání skutečného data, adresy a času s protokolem | **BLOCKED.** Nebylo s čím porovnat. |
| L4 | Přesměrování a stránka se souhlasem na skutečném Googlu | **BLOCKED** (ověřeno jen simulací P3) |
| L5 | Nepřístupný zdroj | **PASS.** Pozorováno živě v Chromiu: zdroje skončily „Stránka není dostupná“, nic nebylo potvrzeno. |

**Živě ověřené zdroje: žádný.** Živý průchod **neproběhl**. Blokace nebyly obcházeny a nebyly zadány žádné přihlašovací údaje.

---

## 4. Nalezené chyby v2

### V2-1 – Předvánoční týden bez referenčního času CANIS · **Závažnost: vysoká**
- **Soubor/řádek:** `CANIS2/app.js:21` (`special()`: `month===12&&day>=21`), `CANIS2/app.js:95–102` (`holiday()` rozpozná jen „zavřeno“).
- **Reprodukce:** datum 2026-12-21, 2026-12-23 nebo 2026-12-28, `reference()` s uloženým rozpisem (`saved` z `data.js`).
- **Očekáváno:** 21. 12. běžná doba („Otevřeno běžná pracovní doba“), např. Hloubětín 07:00–18:00. 23. a 28. 12. zkrácená doba do 16:00, např. Hloubětín 07:00–16:00.
- **Skutečnost:** u všech 31 CZ poboček prázdná hodnota, poznámka „Výjimka neověřena • běžně 07:00–18:00“. Žádná pobočka nemůže dosáhnout „Shoda“ právě v týdnu, kdy na otvírací době nejvíc záleží.
- **Návrh opravy:** v `holiday()` rozpoznat „běžná pracovní doba“ (→ `regular()`) a „zkrácená pracovní doba do HH:MM“ (→ začátek z `regular()`, konec HH:MM). Platí i pro „na všech prodejnách“.
- **Regresní test:** pro 21., 22., 23., 28., 29., 30. 12. ověřit Hloubětín 07:00–18:00 / 07:00–16:00, pro 24.–27. 12. a 31. 12. Zavřeno.

### V2-2 – Firmy.cz nikdy nepotvrdí týdenní rozpis · **Závažnost: střední**
- **Soubor/řádek:** `CANIS2/app.js:81` (`…||j===2||…` v `parseHours`).
- **Reprodukce:** `prague='2026-12-13'`, datum 2026-12-14, `parseHours('CANIS SAFETY 602385267 Pondělí 7:00–18:00', 26, 2)`. Totéž s textem „Dnes 7:00–18:00“ pro dnešní datum.
- **Očekáváno:** v běžný den do 6 dnů dopředu přijmout `07:00–18:00` stejně jako u Google.
- **Skutečnost:** `['', 'Běžně 07:00–18:00 • datum nepotvrzeno']`. Protože Firmy.cz je pro CZ povinné (`state()`, ř. 264), **CZ pobočky u budoucího data automaticky nikdy nedosáhnou „Shoda“** a vše skončí jako „Neúplné“ s ruční prací.
- **Poznámka:** skutečný formát stránek Firmy.cz nebyl ověřen živě (BLOCKED). Pokud Firmy.cz zobrazuje konkrétní datum, dopad bude menší.
- **Návrh opravy:** odstranit `j===2` z podmínky. Pokud bylo záměrem být přísnější, aspoň přijmout „Dnes“ bez názvu dne.
- **Regresní test:** S14 (týdenní údaj v běžný den přijat) a varianta „Dnes“.

### V2-3 – Adventní parser natvrdo pro rok 2026 a 9 poboček · **Závažnost: nízká pro provoz do 31. 12. 2026** (střední pro delší provoz)
- **Soubor/řádek:** `CANIS2/app.js:36` (`year!==2026`, dny `[6,13,20]`, `t.includes('2027')`), `:45` (`count===9`), `:34` (aliasy).
- **Reprodukce:** rozpis s 8 nebo 10 otevřenými pobočkami, nebo rok 2027 → `advent()` vrátí `null` → všech 31 CZ „Výjimka neověřena“.
- **Očekáváno:** parser čte data z textu stránky a hlásí neznámé pobočky.
- **Skutečnost:** jakákoli změna rozpisu tiše vypne referenci. Mutace B4 dodaný test nezachytil.
- **Návrh opravy:** odvodit adventní neděle z data, počet nefixovat, neznámý alias vypsat do `issues`.
- **Regresní test:** rozpis s 8 a 10 pobočkami a rok 2027.

### V2-4 – Čistý profil = Google souhlas = celý sloupec Google přeskočen · **Závažnost: střední (provoz)**
- **Soubor/řádek:** `CANIS2/app.js:229–234` (`blocked.add(j)` po první chybě souhlasu). Pokyn „použijte samostatný profil“ je v `CTETE_ME.txt`.
- **Reprodukce:** simulace P3 (přesměrování na `consent.google.com`).
- **Očekáváno:** jasný pokyn přijmout souhlas v pomocném okně a pokračovat.
- **Skutečnost:** všech 37 Google profilů bez údaje a jen hláška v souhrnu. V doporučeném čistém profilu nastane při prvním běhu téměř jistě (závěr z kódu, živě neověřeno).
- **Návrh opravy:** při chybě souhlasu běh pozastavit, zobrazit tlačítko „Přijal jsem, pokračovat“ a pak profil zopakovat.
- **Regresní test:** P3 rozšířený o pokračování po potvrzení.

### V2-5 – Stav „Hotovo“, i když nebyl načten žádný zdroj · **Závažnost: nízká**
- **Soubor/řádek:** `CANIS2/app.js:192` (`summary()`), `:260`.
- **Reprodukce:** pozorováno živě (C10/C16): „Hotovo • CANIS 0 · Google 0 · Firmy.cz 0 · Katalog 0“.
- **Očekáváno:** výrazné „Kontrola neproběhla – zdroje nedostupné“.
- **Skutečnost:** jen běžné „Hotovo“. Falešnou „Shodu“ to nezpůsobí (vše „Neúplné“), ale může to uživatele zmást.
- **Návrh opravy:** při `CANIS 0` nebo `Google 0` zobrazit chybový stav.
- **Regresní test:** P2 s ověřením textu zprávy.

### V2-6 – Slabé pokrytí dodaných testů · **Závažnost: nízká**
- **Soubor:** `tests/checks.js`. 8 z 12 mutací přežilo (kap. 3.2).
- **Návrh:** doplnit testy pro zastavení, aktivní kartu u snímků, zastaralý SK rozpis, formát CSV, validaci editoru, Firmy.cz a předvánoční dny (scénáře S/P z tohoto protokolu).

---

## 5. Oprávnění a úklid (bod 5)

**Pozorování:**
- **Oprávnění:** manifest V3 má `permissions: ["scripting"]` a 10 `host_permissions` (canis.cz/sk, cxs.cz, firmy.cz, google.com/.cz/.sk/.pl `/maps/*`, zivefirmy.cz, facebook.com). Ta se udělují už **při instalaci**. Volitelné `<all_urls>` se žádá jen při zapnutých Snímcích. V testu nebylo uděleno a po bězích zůstalo 10 původů.
- **Úklid:** pomocné okno se zavírá po dokončení i po Zastavit. Po přerušení se `<all_urls>` odebere (simulace P6).

**Závěry z kódu:**
- **Rozsah oprávnění** je přiměřený účelu. `scripting` na facebook.com a google.com ale znamená, že rozšíření může číst obsah těchto stránek **v přihlášeném profilu uživatele**. Doporučení používat samostatný profil je proto zásadní, ne volitelné.
- **Pracovní karta** se zavře jen tehdy, když je na ní známá adresa (ř. 256). Pokud ji uživatel ručně přesměruje, průchod ji stejně přepíše další adresou (pozorováno ve `win.py`).
- **Snímky** se pořizují jen z aktivní karty vlastního okna a jen při shodě URL (ř. 182–186). Při nesprávné aktivní kartě se nepořídí (P4).
- **Soulad s podmínkami služeb:** rozšíření automaticky prochází profily Google Map, Firmy.cz a Facebooku v prohlížeči uživatele. Podmínky těchto služeb automatizovaný sběr obsahu omezují. Souhlas ani CAPTCHA rozšíření neobchází (zastaví se), přesto jde o **právní a provozní riziko**: blokace firemní IP adresy nebo výzvy CAPTCHA. Doporučuji posoudit před pilotem.

---

## 6. Pozorování vs. závěry z kódu – přehled

| Oblast | Pozorováno spuštěním | Jen ze čtení kódu |
|---|---|---|
| UI, filtry, editor, exporty | ✔ Chromium + rozšíření | |
| Zastavení, opakovaný běh, úklid okna | ✔ Chromium (síť blokovaná) | |
| Rozhodovací logika (datum, rok, adresa, svátky) | ✔ Node simulace | |
| Snímky (aktivní karta, přerušení) | ✔ simulace API | skutečný `captureVisibleTab` neověřen |
| Skutečné načtení Google / Firmy.cz / FB / CANIS | ✘ BLOCKED | struktura DOM Google Map (`data-item-id`, tabulka hodin) neověřena |
| Souhlas Google v čistém profilu | ✔ jen simulace | dopad V2-4 |
| Rychlost plného průchodu | | odhad: ~101 návštěv × 3–8 s ≈ **5–14 min** |

---

## 7. Porovnání v1 (Streamlit, kořen repozitáře) a v2 (rozšíření `canis-v2`)

### 7.1 Chyba v1 nalezená při porovnání

Funkce `source_web` ve v1 (`check_hours.py:169–197`) na stejném uloženém vánočním rozpisu:

| Datum | v1 (Hloubětín) | v2 (Hloubětín) | Správně podle rozpisu |
|---|---|---|---|
| 13. 12. | 08:00–14:00 ✔ | 08:00–14:00 ✔ | 08:00–14:00 |
| 20. 12. | 08:00–14:00 ✔ | 08:00–14:00 ✔ | 08:00–14:00 |
| 21. 12. | **zavřeno ✘** (všech 31) | prázdné (Neúplné) | běžná doba 07:00–18:00 |
| 23. 12. | **zavřeno ✘** (všech 31) | prázdné (Neúplné) | 07:00–16:00 |
| 24. 12. | zavřeno ✔ | Zavřeno ✔ | zavřeno |
| 28. 12. | **zavřeno ✘** (všech 31) | prázdné (Neúplné) | 07:00–16:00 |

**V1-1 (vysoká):** v1 bere každou prodejnu, která ve výjimečném dni není jmenovitě uvedena, jako zavřenou (`check_hours.py:197`). U textů „běžná pracovní doba“ a „zkrácená do 16:00“ tak tvrdí **„zavřeno“**, což vede k **falešným rozporům** se všemi mapami. v2 je zde bezpečnější (nic netvrdí), ale také nepoužitelný.

**V1-2 (střední):** Google ve v1 hledá textovým dotazem s `maxResultCount: 1` (`check_hours.py:279`) **bez ověření identity** pobočky. Může tak přiřadit jiné místo. v2 používá pevná **Place ID** a kontrolu telefonu, e-mailu nebo adresy, což je výrazně přesnější.

### 7.2 Srovnání

| Kritérium | v1 – webová aplikace (Streamlit) | v2 – rozšíření prohlížeče |
|---|---|---|
| **Dostupnost** | odkaz, počítač i telefon, bez instalace | jen Chrome/Edge na PC, ruční instalace v režimu vývojáře |
| **Zdroje automaticky** | web CANIS (živě funguje), Google Places API a TomTom (s klíčem), OpenStreetMap | web CANIS, Google Mapy, Firmy.cz, Živéfirmy, Facebook (procházením stránek) |
| **Mapy.cz / Firmy.cz** | jen ručně | automaticky (procházení) a přímé odkazy na profily |
| **Identita pobočky** | ✘ první výsledek hledání | ✔ Place ID + telefon / e-mail / adresa |
| **Datum vs. týdenní údaj** | rozlišuje zvláštní / aktuální / běžnou dobu | přísnější: konkrétní datum vs. týdenní, rok, svátky CZ/SK/PL, Velikonoce |
| **Chyby v předvánočním týdnu** | ✘ falešné „zavřeno“ (V1-1) | ✘ chybí reference (V2-1) |
| **Spolehlivost provozu** | oficiální API, stabilní; web CANIS z cloudu funguje; Živéfirmy blokují cloud (403) | závisí na struktuře stránek Google a dalších (křehké), souhlas a CAPTCHA, běh 5–14 min s otevřeným oknem |
| **Důkazy** | CSV, diagnostika zdrojů | CSV + HTML protokol se snímky |
| **Soukromí** | server nevidí přihlášení uživatele | běží v profilu uživatele, nutný samostatný profil |
| **Soulad s podmínkami služeb** | ✔ oficiální API (Google, TomTom, OSM) | ⚠ automatizované procházení Google, Firmy.cz, Facebooku |
| **Provozní náklady** | hosting zdarma (Streamlit Community Cloud). Google Places API je placené podle počtu dotazů po vyčerpání bezplatné měsíční kvóty (37 dotazů na běh; aktuální ceník ověřit). TomTom zdarma v evaluační kvótě. OSM zdarma. | 0 Kč za API a hosting. Náklad = **čas obsluhy** (5–14 min běhu + ruční dořešení „Neúplné“) a údržba při změnách webů. |
| **Údržba seznamu poboček** | `stores.json`, editovatelný v aplikaci | natvrdo v `data.js`, změna vyžaduje novou verzi |
| **Testy** | vlastní simulace (v repozitáři netestované v CI) | simulace v Node, slabé pokrytí (4/12) |

---

## 8. Pořadí oprav pro GPT (cíl: automatické procházení, komfort, provoz do 31. 12. 2026)

Základem je **v2 (rozšíření)**, protože jako jediné automaticky prochází Google Mapy a Firmy.cz. Kontrolní termíny do konce roku: **20. 12.** (4. adventní neděle), **21.–23. 12.**, **24.–27. 12.** (zavřeno), **28.–30. 12.** (zkrácená doba), **31. 12.** (zavřeno). Většina z nich spadá pod chybu V2-1, proto je první.

| Pořadí | Oprava | Proč | Akceptační test (musí projít) |
|---|---|---|---|
| **1** | **V2-1:** v `holiday()` (`app.js:95–102`) rozpoznat „Otevřeno běžná pracovní doba“ → běžný rozpis z `regular()` a „zkrácená pracovní doba do HH:MM“ → začátek z `regular()`, konec HH:MM | bez toho je kontrola 21.–23. a 28.–30. 12. prázdná | Hloubětín: 21. a 22. 12. = 07:00–18:00, 23., 28., 29., 30. 12. = 07:00–16:00, 24.–27. a 31. 12. = Zavřeno. Totéž pro všech 31 CZ poboček podle jejich běžné doby. |
| **2** | **V2-2:** v `parseHours` (`app.js:81`) odstranit `j===2`, aby Firmy.cz týdenní rozpis v běžný den (0–6 dní dopředu) potvrdil čas. Přijmout i „Dnes HH:MM–HH:MM“ bez názvu dne pro dnešní datum. | jinak žádná CZ pobočka automaticky nedosáhne „Shoda“ a uživatel vše dořeší ručně | `parseHours('CANIS SAFETY 602385267 Pondělí 7:00–18:00',26,2)` pro 14. 12. → `07:00–18:00`. O svátku a adventní neděli týdenní údaj dál **nepotvrzuje**. |
| **3** | **V2-4:** při souhlasu nebo CAPTCHA Google **průchod pozastavit**, ukázat pokyn „Potvrďte souhlas v pracovním okně a klikněte Pokračovat“ a profil zopakovat. Nic neobcházet automaticky. | v čistém profilu jinak první běh přeskočí všech 37 Google profilů | Simulace P3: po potvrzení pokračuje a Google sloupec se doplní. |
| **4** | **Mapy.cz:** v2 prochází Firmy.cz (`firmy.cz/detail/...`), což jsou stejné firemní údaje, jaké zobrazuje Mapy.cz. Rozhodnout: ponechat Firmy.cz jako zdroj „Mapy.cz / Firmy.cz“ (stačí přejmenovat sloupec), **nebo** doplnit profil na mapy.com (nový host v `manifest.json` a nový parser). | uživatel chce Mapy.cz automaticky. Firmy.cz to věcně pokrývá bez další práce. | Sloupec v UI i exportech jasně říká, odkud údaj je. U 29 poboček s přímou adresou se načte hodnota nebo jasný důvod. |
| **5** | **V2-5:** když se nenačte CANIS nebo Google (0 hodnot), zobrazit výrazný stav „Kontrola neproběhla – zdroje nedostupné“ místo „Hotovo“ | uživatel nesmí nabýt dojmu, že je hotovo | Simulace P2: zpráva obsahuje „neproběhla“. |
| **6** | **Komfort:** doplnit chybějící ruční adresy Firmy.cz pro Kladno a OC Haná (`data.js`, `rows[12][2]`, `rows[17][2]`), pokud existují. Po běhu automaticky zapnout filtr „Rozdíl“. | méně ručních kroků | Kladno a OC Haná mají přímý odkaz. Po běhu je zobrazen filtr Rozdíl. |
| **7** | **V2-6:** doplnit `tests/checks.js` o scénáře S1–S15 a P1–P9 z kap. 3. Mutace B4–B12 musí test shodit. | ochrana proti regresím při rychlých opravách | Všech 12 mutací z kap. 3.2 test zachytí. |
| – | **V2-3** (rok 2026, 9 poboček) | do 31. 12. 2026 nevadí | nedělat. Při pokračování v roce 2027 opravit. |

**Pravidla pro GPT:**
- Měnit jen to, co schválí vlastník.
- Zachovat chování, které v testech prošlo: nic nepotvrdit bez data a pobočky, zastavení, úklid okna, oprávnění, exporty.
- Snímky a `<all_urls>` nechat volitelné.
- Souhlasy, přihlášení a CAPTCHA **neobcházet**, jen pozastavit a vyzvat uživatele.

**Po opravách** (podmínka před ostrým použitím): jeden **živý průchod** v Chrome se samostatným profilem na reálných webech, alespoň Hloubětín, Vídeňská, OC Haná a jedna SK pobočka. Datum, adresu a čas v protokolu porovnat ručně s profilem. Tento živý průchod v tomto QA **neproběhl** (BLOCKED).

## 9. Doporučení pro provoz do 31. 12. 2026

- **v2 po opravách 1–3 (a 5) je pro tento účel vhodné**: je automatické, nic neplatí a krátký horizont snižuje riziko změn webů a natvrdo zadaných dat.
- **Před opravou 1 nepoužívat pro 21.–23. a 28.–30. 12.** a pro tyto dny ověřit ručně.
- **Záložní řešení:** webová aplikace v1 zůstává k dispozici pro rychlý pohled z telefonu na web CANIS. Pozor, i v1 má pro 21., 23. a 28. 12. chybu V1-1 (falešné „zavřeno“). Pro tyto dny v1 nepoužívat, dokud nebude opravena.
- **Netvrdím, že živý průchod prošel:** v tomto testu neproběhl (BLOCKED).

## 10. Omezení testu

- Síťové omezení prostředí znemožnilo jakýkoli kontakt s cílovými weby. Struktura stránek Google Map, Firmy.cz, Živéfirmy a Facebooku nebyla ověřena.
- Chromium běželo headless: kliknutí na ikonu v liště nebylo možné (C2), stránka byla otevřena ekvivalentním voláním.
- Snímky (`captureVisibleTab`) byly ověřeny jen simulací. Oprávnění `<all_urls>` nebylo uděleno podle zadání.
- Uložené podklady (`saved` v `data.js`) jsou textovým výtahem stránek CANIS. Jejich shoda se skutečným HTML nebyla ověřena, což se týká i závěrů o parserech v1 a v2.
- Odhad délky plného průchodu je odvozen z kódu (čekací smyčky) a z krátkých nedostupných běhů, ne z měření na reálných webech.
