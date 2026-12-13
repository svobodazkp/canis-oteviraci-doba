# QA protokol – CANIS 2.1.0 (regresní test)

| | |
|---|---|
| **Testovaná revize** | `d8c4f8540c0b305fa79cb00d6d15148e1f6cbe35` („CANIS 2.1.0 – oprava prosincových hodin, 31 profilů Firmy.cz, pokračování kontroly a regresní testy“), `manifest.json` verze 2.1.0 |
| **Předchozí protokol** | [QA_REPORT.md](QA_REPORT.md) (2.0.0) – zachován beze změny |
| **Datum testu** | 13. 12. 2026, 21:43–21:50 (Europe/Prague) |
| **Tester** | Claude (Anthropic), nezávislý test podle aktualizovaného `canis-v2/CLAUDE.md` |
| **Prostředí** | Linux (cloudový sandbox), Node.js 22.23.5, Python 3.13, Playwright 1.63.0, Chromium build 1243 (headless, `--load-extension`, čistý dočasný profil) |
| **Síť** | Proxy prostředí odmítla canis.cz, canis.sk, cxs.cz, google.com, facebook.com (HTTP 403). Živý průchod rozšířením tedy **nebyl možný**. Obsah stránek CANIS a Firmy.cz byl ověřen zvlášť nástrojem pro čtení webu (kap. 6). |
| **Zdrojové soubory** | Nezměněny. Do repozitáře přibyl jen tento soubor. |

> **Odchylka od zadání:** `CLAUDE.md` (bod 5) říká „Neposílej změny do repozitáře“. Vlastník repozitáře výslovně požádal o nahrání výsledků do `canis-v2/QA_REPORT_2_1.md`. Proto byl nahrán **pouze tento soubor**.

---

## 1. Shrnutí

- **Všech 7 oprav z kapitoly 8 protokolu 2.0.0 je zapracováno a akceptační testy prošly** v simulaci. Tam, kde to šlo, i v Chromiu s načteným rozšířením.
- **Deklarovaný výsledek 12/12 je potvrzen:**
  - dodaný `tests/mutations.cjs` hlásí 12/12,
  - **mých původních 12 mutací z QA 2.0.0 dodaný test zachytí všech 12**,
  - z 12 nových mutací zaměřených na opravy jich 10 zachytí aserce, 1 jen zablokování testu a 1 přežije (prakticky ekvivalentní mutace, kap. 3.2).
- **Všech 26 scénářů z QA 2.0.0 (S1–S14, P1–P9) prochází i na 2.1.** P3 má nové, správné chování: místo přeskočení se průchod pozastaví.
- **Nové riziko (střední, k živému ověření):** parser nerozpozná zkrácené názvy dnů („Ne 13. 12.“). Pokud je Firmy.cz používá, sloupec Mapy.cz / Firmy.cz zůstane prázdný (kap. 4, N-1).
- **Skutečný rozpor v datech (zjištěno živě, stav stránky Firmy.cz k 10. 12.):** Firmy.cz uvádí na **středu 23. 12.** u Hloubětína **7:00–18:00** a u Kladna **8:00–17:00**, kdežto CANIS ten den zavírá **v 16:00**. Právě takové rozpory má aplikace odhalit (kap. 6).
- **Živý průchod rozšířením: BLOCKED.** Netvrdím, že prošel.

**Doporučení:** 2.1.0 je vhodná k **pilotnímu použití do 31. 12. 2026** pod podmínkou jednoho živého průchodu na PC uživatele před 20. 12. (kap. 8).

---

## 2. Provedené příkazy

```bash
git fetch --depth=50 origin main && git merge --ff-only origin/main      # revize d8c4f85
node tests/run.cjs                       # dodaný test
node tests/mutations.cjs                 # dodaná mutační sada
node /tmp/qa/mut21.cjs                   # 24 vlastních mutací (12 původních z QA 2.0.0 + 12 nových), detekce jen asercí
node /tmp/qa/mut_one.cjs …               # mutace, které zablokují test, zvlášť s časovým limitem 20 s
node /tmp/qa/harness21.cjs               # 26 scénářů z QA 2.0.0 na verzi 2.1
node /tmp/qa/accept21.cjs                # akceptační testy kap. 8 (prosinec, Firmy.cz, sloupec a adresy)
node /tmp/qa/accept21b.cjs               # akceptační testy kap. 8 (pauza při souhlasu, varování, filtr)
node /tmp/qa/firmyfmt.cjs                # formáty dat na Firmy.cz (plné názvy / zkratky)
python3 /tmp/qa/ext21.py                 # Chromium + rozšíření: UI, ukázka, filtry, editor, exporty, průchody SK/CZ/PL, Zastavit
python3 /tmp/qa/win.py                   # životní cyklus pomocného okna (chrome.windows.getAll)
# živé čtení obsahu stránek (mimo rozšíření): canis.cz/vanoce, firmy.cz Hloubětín, Kladno, OC Haná
```
Pomocné skripty jsou mimo repozitář (`/tmp/qa`).

---

## 3. Výsledky testů

Legenda: **PASS** / **FAIL** / **BLOCKED**. Sloupec *Typ* odlišuje **pozorování** (test běžel) od **závěru z kódu**.

### 3.1 Dodané testy

| ID | Test | Výsledek | Typ |
|---|---|---|---|
| A1 | `node tests/run.cjs`: „PASS • S1–S15, P1–P9, 31 českých profilů, 20.–31. 12. 2026“, 0,48 s, exit 0 | PASS | pozorování |
| A2 | `node tests/mutations.cjs`: 12/12, detekce jen přes `ERR_ASSERTION`, cílový text mutace musí být v kódu právě jednou | PASS | pozorování |

### 3.2 Nezávislé ověření „12/12“ (může simulace dát falešné PASS?)

Vlastní mutace v paměti, spuštěné proti dodanému `tests/run.cjs`. Za zachycení se počítá jen selhání aserce.

| Sada | Zachyceno | Poznámka |
|---|---|---|
| **Původní B1–B12 z QA 2.0.0** (můj zápis, přizpůsobený 2.1) | **12 / 12** | Ve 2.0.0 to bylo 4/12. |
| **Nové N1–N12** (zaměřené na opravy kap. 8) | **10 / 12 asercí** + 1 zablokováním + 1 přežila | viz níže |

| ID | Nová mutace | Výsledek |
|---|---|---|
| N1 | „běžná pracovní doba“ nerozpoznána | zachycena |
| N2 | zkrácená doba ignoruje konec 16:00 | zachycena |
| N3 | uzavření (24.–27., 31. 12.) nerozpoznáno | zachycena |
| N4 | nekontroluje se rok následujícího ledna (zastaralý rozpis) | zachycena |
| N5 | SK pobočky mohou převzít běžnou dobu z CZ logiky | **přežila**. Prakticky ekvivalentní: CZ text „otevreno bezna pracovni doba“ se na slovenské stránce nevyskytne. Riziko nízké. |
| N6 | souhlas nepozastaví průchod | zachycena |
| N7 | „Přeskočit zdroj“ neblokuje další profily | zachycena |
| N8 | **Zastavit během pauzy pauzu neukončí** | **zablokování testu** (timeout), ne aserce. Viz N-2. |
| N9 | varování „Kontrola neproběhla“ potlačeno | zachycena |
| N10 | „Dnes“ platí pro jakékoli datum | zachycena |
| N11 | po běhu se nenastaví filtr Rozdíl | zachycena |
| N12 | Pokračovat se chová jako Přeskočit | zachycena |

**Závěr:** tvrzení 12/12 platí. Simulace dnes **nemůže dát falešné PASS** v žádné z oblastí z QA 2.0.0. Zbývá slabé místo N8: regrese se projeví zaseknutím testu, ne čitelnou chybou.

### 3.3 Akceptační testy kapitoly 8 (QA 2.0.0)

| # | Oprava | Akceptační test | Výsledek | Typ |
|---|---|---|---|---|
| 1 | **Prosinec (V2-1)** | 31 CZ poboček × 11 dnů (21.–31. 12.) = **341 hodnot** porovnáno s **nezávislým výpočtem** z textu mapy prodejen: 21.–22. 12. běžná doba, 23. a 28.–30. 12. začátek–16:00, 24.–27. a 31. 12. Zavřeno | **PASS (341/341)** | simulace |
| 1b | | Hloubětín 21. 12. 07:00–18:00, 23. 12. 07:00–16:00, 24. 12. Zavřeno | PASS | simulace |
| 1c | | Zastaralý rozpis (bez „1. 1. 2027“) se nepotvrdí | PASS | simulace |
| 1d | | SK pobočky o Vánocích nepřeberou CZ text (jen uzavření) | PASS | simulace |
| 2 | **Firmy.cz (V2-2)** | týdenní údaj přijat dnes až +6 dnů v běžný den | PASS | simulace |
| 2b | | +7 dnů, adventní neděle a 21. 12. týdenní údaj **nepotvrdí** | PASS | simulace |
| 2c | | „Dnes 7:00–18:00“ platí jen pro dnešní datum | PASS | simulace |
| 3 | **Souhlas (V2-4)** | souhlas → **pauza** → Pokračovat → **stejný profil znovu** → hodnota doplněna (Hloubětín 08:00–14:30, Rozdíl) | PASS | simulace |
| 3b | | souhlas → Zastavit během pauzy → konec, ovládání odemčeno | PASS | simulace |
| 3c | | trvalý souhlas → opakovaná pauza (2× Pokračovat), pak Přeskočit → zdroj přeskočen s hlášením | PASS | simulace |
| 4 | **Mapy.cz / Firmy.cz** | sloupec „Mapy.cz / Firmy.cz“ v UI a exportech, 31 přímých adres `firmy.cz/detail/…` včetně Kladna a OC Haná | PASS | simulace + Chromium |
| 4b | | identita nových adres Kladno a OC Haná (adresa, telefon, e-mail shodné s `data.js`) | **PASS** | **živě** (kap. 6) |
| 5 | **Varování (V2-5)** | bez dvojice CANIS + Google → „Kontrola neproběhla – chybí porovnatelné údaje CANIS a Google“, třída `warning` | **PASS** | simulace + **živě v Chromiu** |
| 6 | **Komfort** | po běhu s rozdílem se zapne filtr Rozdíl, po rozsahu SK filtr země SK | PASS | simulace |
| 7 | **Testy (V2-6)** | mutace B1–B12 dodaný test zachytí | PASS (12/12) | pozorování |

### 3.4 Regrese scénářů z QA 2.0.0 (bod 3 zadání)

| ID | Scénář | 2.0.0 | 2.1.0 |
|---|---|---|---|
| S1 | Neděle 13. 12. 2026 | PASS | PASS |
| S2 | Devět otevřených CZ poboček | PASS | PASS |
| S3 | Hloubětín 14:00 × 14:30 → Rozdíl | PASS | PASS |
| S4 | Chybná adresa → nepotvrzeno | PASS | PASS |
| S5 | Jiný rok (2025) nepřijat, 2026 přijat | PASS | PASS |
| S6 | Běžná neděle bez výjimky (17. 1. 2027) | PASS | PASS |
| S7 | Zastaralý slovenský rozpis | PASS | PASS |
| S8 | Polská neděle | PASS | PASS |
| S9 | Dělená směna (profil i editor) | PASS | PASS |
| S10 | Půlnoc v Praze (23:30 i 00:30) | PASS | PASS |
| S11 | Shoda po ruční opravě | PASS | PASS |
| S12 | Prázdný zdroj | PASS | PASS |
| S13 | Editor: 25:00, „Z“, „8:30-16“ | PASS | PASS |
| S14 | Firmy.cz týdenní rozpis v běžný den | **FAIL** | **PASS** |
| S15 | Referenční čas 21.–30. 12. | **FAIL** | **PASS** |
| P1 | Rozsah SK – jen 5 Google profilů | PASS | PASS |
| P2 | Nepřístupné zdroje | PASS | PASS |
| P3 | Souhlas Google | PASS (přeskočení) | **PASS (pauza, nové chování)** |
| P4 | Snímky – nesprávná aktivní karta | PASS | PASS |
| P5 | Snímky – odmítnuté oprávnění | PASS | PASS |
| P6 | Přerušení se snímky (oprávnění odebráno) | PASS | PASS |
| P7 | Opakovaný běh maže výsledky a snímky | PASS | PASS |
| P8 | CSV (BOM, `;`, 38 řádků) a HTML (37 řádků) | PASS | PASS |
| P9 | Protokol odpovídá vstupu | PASS | PASS |

### 3.5 Rozšíření v Chromiu (bod 2, čistý dočasný profil, Snímky vypnuté)

| ID | Test | Výsledek | Typ |
|---|---|---|---|
| C1 | Načtení, verze 2.1.0, service worker, listener ikony registrován | PASS | pozorování |
| C2 | **Kliknutí na ikonu v liště** | **BLOCKED** | Headless nemá ovladatelnou lištu. Stránka otevřena stejným voláním jako ve `start.js`. |
| C3 | Výchozí datum 13. 12. 2026 (nejbližší neděle v Praze) | PASS | pozorování |
| C4 | Ukázka: 37 karet, Rozdíl 1 / Neúplné 8 / Shoda 28, popisek „Mapy.cz / Firmy.cz“ | PASS | pozorování |
| C5 | Filtry: Rozdíl 1 (Praha-Hloubětín), SK 5, „Plzeň“ 2, Jen otevřené 9 | PASS | pozorování |
| C6 | Editor: „8-14“ → Shoda, „8-99“ → Opravte formát, smazání → Rozdíl | PASS | pozorování |
| C7 | Export CSV a Uložit protokol (HTML) – soubory staženy | PASS | pozorování |
| C8 | Spustit: potvrzovací dialog, během běhu Spustit zakázáno a Zastavit povoleno | PASS | pozorování |
| C9 | Průchod SK při nedostupné síti: 16 s, **„Kontrola neproběhla – chybí porovnatelné údaje CANIS a Google • vybráno 5“**, třída `warning` | PASS | pozorování |
| C10 | Zastavit během průchodu CZ (7 s), opakovaný běh PL („vybráno 1“) | PASS | pozorování |
| C11 | Pomocné okno se zavře po dokončení i po Zastavit | PASS | pozorování (`chrome.windows.getAll`) |
| C12 | Oprávnění: před i po běhu 10 původů z manifestu, `<all_urls>` neuděleno | PASS | pozorování |
| C13 | Chyby JavaScriptu na stránce | PASS (žádné) | pozorování |
| C14 | Pauza při souhlasu ve skutečném prohlížeči | **BLOCKED** | Google nebyl dostupný, ověřeno jen simulací (3, 3b, 3c). |

---

## 4. Nalezené chyby a rizika 2.1.0

### N-1 – Zkrácené názvy dnů na profilech nejsou rozpoznány · **Závažnost: střední (riziko k živému ověření)**
- **Soubor/řádek:** `CANIS2/app.js:63` (`days` = jen plné názvy dnů), `:67–68` (regulární výrazy `exact` a `weekly`).
- **Reprodukce:** `prague='2026-12-13'`, datum 2026-12-13, `parseHours('CANIS SAFETY … 602 385 267 … Ne 13. 12. 8:00–14:00 Po 14. 12. 7:00–18:00', 26, 2)`. Totéž s „ne 13.12. 8:00 – 14:00“.
- **Očekáváno:** `08:00–14:00`, „Datum na profilu“. Pro 23. 12. pak `07:00–18:00` proti CANIS `07:00–16:00` → **Rozdíl**.
- **Skutečnost:** `['', 'Chybí jednoznačný čas']`. S plnými názvy („Neděle 13. 12.“) parser funguje správně.
- **Proč riziko:** živě načtená stránka Firmy.cz ukazuje seznam po dnech s daty (kap. 6). Přesný zápis dnů (plný název, nebo zkratka) se ale z prostředí testu ověřit nedal. Pokud Firmy.cz používá zkratky, **celý sloupec Mapy.cz / Firmy.cz zůstane prázdný** a pobočky skončí jako „Neúplné“.
- **Návrh opravy:** do `days` přidat zkratky `po|ut|st|ct|pa|so|ne` (po `fold()`, s hranicí slova) a připustit datum bez mezery („13.12.“).
- **Regresní test:** `parseHours` se zkratkami a datem bez mezery pro 13. 12. a 23. 12. (očekávaný Rozdíl proti CANIS 07:00–16:00).

### N-2 – Regrese „Zastavit během pauzy“ se projeví zaseknutím testu · **Závažnost: nízká**
- **Soubor/řádek:** `CANIS2/app.js:405` (`$('stop').onclick` volá `finishPause('stop')`), test `tests/checks.js`.
- **Reprodukce:** odstranit `finishPause('stop');` z obsluhy Zastavit → `node tests/run.cjs` skončí až na watchdogu (15 s) bez aserce.
- **Očekáváno:** čitelná chyba testu („pauza po Zastavit neukončena“).
- **Skutečnost:** zablokování. `mutations.cjs` by skončil celý přes `process.exit(1)` a ostatní výsledky by se nevypsaly.
- **Návrh opravy:** v testu pauzy čekat na ukončení s vlastním časovým limitem a při jeho vypršení vyhodit `AssertionError`.
- **Regresní test:** mutace N8 musí skončit jako „detected“.

### N-3 – 21.–22. 12. týdenní údaj Google/Firmy.cz nepotvrdí · **Závažnost: nízká (záměr)**
- **Soubor/řádek:** `CANIS2/app.js:19–24` (`special()`: celý 21.–31. 12. je výjimkový).
- **Pozorování:** 21. a 22. 12. platí podle CANIS běžná doba, týdenní údaj na profilu ji ale nepotvrdí. Potvrzení vyžaduje datum na profilu. Firmy.cz data u dnů uvádí (kap. 6), takže dopad je malý, pokud se vyřeší N-1.
- **Návrh:** ponechat (bezpečnější), nebo pro dny s textem „běžná pracovní doba“ připustit týdenní údaj.

Chyby z QA 2.0.0 **V2-1, V2-2, V2-4, V2-5, V2-6 jsou opraveny**. V2-3 (rok 2026, 9 poboček) zůstává podle rozhodnutí vlastníka, pro provoz do 31. 12. 2026 nevadí.

---

## 5. Oprávnění a úklid (bod 5)

**Pozorování:**
- Manifest beze změny rozsahu: `scripting` + 10 hostitelů, volitelné `<all_urls>` jen pro Snímky.
- V testu nebylo `<all_urls>` uděleno. Před i po bězích bylo uděleno 10 původů.
- Pomocné okno (`popup`) se zavírá po dokončení i po Zastavit (`win.py`).

**Simulace:**
- Snímky: nesprávná aktivní karta (P4), odmítnuté oprávnění (P5), přerušení (P6) – vše PASS, `<all_urls>` odebráno.

**Ze čtení kódu:**
- Nová pauza se ukončí Zastavit (ř. 405), chybou při přepnutí na okno (ř. 228) i ve `finally` (ř. 328). Nehrozí tedy, že by průchod zůstal viset.
- Ve `finally` se nově zavírá i karta bez čitelné URL nebo na `consent.google.com`. To je žádoucí, karta patří rozšíření.
- **Soulad s podmínkami služeb** (automatizované procházení Google, Firmy.cz, Facebook) zůstává **rozhodnutím vlastníka** (viz QA 2.0.0, kap. 5). Rozšíření výzvy neobchází a pozastaví se.

---

## 6. Živě ověřené zdroje

Rozšíření samo živě **neběželo** (proxy prostředí: HTTP 403). Obsah stránek byl ověřen nástrojem pro čtení webu, nezávisle na rozšíření:

| Zdroj | Výsledek | Shoda s rozšířením |
|---|---|---|
| **canis.cz/vanoce** | adventní neděle 6., 13. a 20. 12. se stejnými 9 prodejnami a časy. 21.–22. 12. „Otevřeno, běžná pracovní doba“, 23. a 28.–30. 12. „zkrácená pracovní doba do 16:00 na všech prodejnách“, 24.–27. a 31. 12. zavřeno, 1.–3. 1. 2027 zavřeno | ✔ odpovídá uloženému podkladu (`saved[2]`) i výsledkům akceptačního testu 1 |
| **Firmy.cz – Praha-Hloubětín** | adresa Poděbradská 260/59, tel. +420 602 385 267, praha.hloubetin@canis.cz. Seznam dnů **s daty**: ne 13. 12. 8:00–14:00, ne 20. 12. 8:00–14:00, **st 23. 12. 7:00–18:00** | identita ✔. **Rozpor s CANIS 23. 12. (07:00–16:00)** |
| **Firmy.cz – Kladno** (nová adresa) | Unhošťská 8, tel. +420 775 746 635, kladno@canis.cz. **st 23. 12. 8:00–17:00**, ne 13. a 20. 12. zavřeno | identita ✔. **Rozpor s CANIS 23. 12. (08:00–16:00)** |
| **Firmy.cz – Olomouc OC Haná** (nová adresa) | Kafkova 493/15a, tel. +420 703 884 615, olomouc.hana@canis.cz. Týdenní rozpis po–pá 7–18, so 9–14, ne 9–13 | identita ✔ |
| Google Mapy, Facebook, canis.sk, cxs.cz (PL) | nečteno | **BLOCKED** |

**Poznámka:** Firmy.cz vrátil stav stránky ze **čtvrtka 10. 12.** (označení „Dnes“ = 10. 12.), zatím jen do 23. 12. Rozpor 23. 12. je proto informace k ověření pro manažery: **profily na Firmy.cz zřejmě nemají zadanou zkrácenou otvírací dobu 23. 12.** Z formátu přepisu nešlo určit, zda Firmy.cz používá plné názvy dnů, nebo zkratky (N-1).

---

## 7. Pozorování vs. závěry z kódu

| Oblast | Pozorováno | Jen z kódu / simulace |
|---|---|---|
| Opravy kap. 8 | ✔ simulace (341 prosincových hodnot, pauza, Firmy.cz) a Chromium (varování, sloupec) | |
| UI, exporty, zastavení, úklid okna | ✔ Chromium | |
| Pauza při skutečném souhlasu Google | | ✔ simulace, živě BLOCKED |
| Čtení skutečného DOM Google Map a Firmy.cz rozšířením | ✘ BLOCKED | formát dnů na Firmy.cz neověřen (N-1) |
| Obsah CANIS a identita profilů Firmy.cz | ✔ živě (nástroj pro čtení webu) | |

---

## 8. Doporučení pro pilotní provoz (do 31. 12. 2026)

**Verdikt: 2.1.0 je vhodná k pilotnímu provozu**, pokud se splní tyto podmínky:

1. **Jeden živý průchod na PC uživatele před 20. 12.** v Chrome se samostatným profilem, rozsah „Jen otevřené dle CANIS“ (9 poboček). Zkontrolovat:
   - zda se sloupec **Mapy.cz / Firmy.cz** naplní. Pokud ukáže „Chybí jednoznačný čas“, jde o **N-1** a je třeba doplnit zkratky dnů,
   - u Hloubětína, Brna-Vídeňské a OC Haná ručně porovnat datum, adresu a čas s profilem,
   - při výzvě Google vyřešit souhlas v pracovním okně a kliknout na **Pokračovat**.
2. **Průchod pro 23. 12. spustit 17. 12. nebo později.** Profily Google a Firmy.cz ukazují konkrétní data jen asi na týden dopředu, takže dřív nebude s čím porovnávat. Podle živých dat lze očekávat **Rozdíl** u poboček, které na Firmy.cz nemají zkrácenou dobu do 16:00.
3. **Volitelně** (doporučeno, malá změna): N-1 (zkratky dnů) a N-2 (aserce místo zablokování testu).

**Netvrdím, že živý průchod prošel:** rozšíření proti skutečným webům v tomto testu neběželo (BLOCKED).

## 9. Omezení testu

- Síťová omezení prostředí znemožnila živý průchod rozšířením. Google Mapy, Facebook, canis.sk a cxs.cz nebyly čteny vůbec.
- Obsah Firmy.cz a CANIS byl ověřen nástrojem pro čtení webu, který vrací převyprávěný obsah, ne surový HTML. Formát zápisu dnů proto nelze z tohoto ověření určit. Stránka Firmy.cz byla ve stavu k 10. 12.
- Kliknutí na ikonu v liště nebylo v headless Chromiu možné (C2).
- Snímky obrazovky byly ověřeny jen simulací. `<all_urls>` nebylo uděleno podle zadání.
- Mutační testy pracovaly s kopií kódu v paměti. Zdrojové soubory nebyly změněny.
