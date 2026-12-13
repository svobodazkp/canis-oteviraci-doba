# QA protokol – CANIS 2.1.1 (ověření oprav N-1 a N-2)

| | |
|---|---|
| **Testovaná revize** | `8e10d970acc71960255146de0bbac084ded3ff91` (větev `main`), `manifest.json` verze 2.1.1 |
| **Porovnáno proti** | `a2e4f07` (CANIS 2.1.0 + [QA_REPORT_2_1.md](QA_REPORT_2_1.md)) |
| **Předchozí protokoly** | [QA_REPORT.md](QA_REPORT.md) (2.0.0), [QA_REPORT_2_1.md](QA_REPORT_2_1.md) (2.1.0) – zachovány beze změny |
| **Datum testu** | 13. 12. 2026, 22:00–22:05 (Europe/Prague) |
| **Tester** | Claude (Anthropic), nezávislá oponentura a testování |
| **Prostředí** | Linux (cloudový sandbox), Node.js 22.23.5, Python 3.13, Playwright 1.63.0, Chromium build 1243 (headless, `--load-extension`, čistý dočasný profil) |
| **Síť** | Proxy prostředí odmítla canis.cz, canis.sk, cxs.cz, google.com, facebook.com (HTTP 403) |
| **Placené služby** | žádné |
| **Zdrojové soubory** | nezměněny, do repozitáře přibyl jen tento soubor |

---

## 1. Závěr

### **GO s výhradami** pro používání do 31. 12. 2026

- **Oprava N-1 (zkratky dnů) je funkční.**
  - 42 kombinací (7 zkratek × 6 formátů data) prošlo.
  - Všech 5 mutací cílených na tuto opravu test zachytí.
  - Žádný ze 14 pokusů o falešnou shodu neprošel.
- **Oprava N-2 je funkční:** mutace „Zastavit během pauzy“ se nyní zachytí **asercí** (dříve jen zaseknutím testu).
- **Žádná regrese:** 26 scénářů z QA 2.0.0, 15 akceptačních testů z QA 2.1.0, 24 původních mutací (23 zachyceno, 1 prakticky ekvivalentní jako dříve) a test v Chromiu prošly stejně nebo lépe než u 2.1.0.
- **Žádné neschválené funkční změny.** Mimo testy a dokumentaci se změnily jen 4 řádky funkce `parseHours` a čísla verzí.
- **Deklarace GPT ověřena:** `run.cjs` PASS, `mutations.cjs` 13/13.

**Výhrady** (žádná není pozorovaná chyba):
1. **Živý průchod rozšířením neproběhl (BLOCKED).** Skutečný zápis otvírací doby na Firmy.cz a Google Mapách se rozšířením nepodařilo přečíst.
2. **Teoretické riziko R-1:** pokud Firmy.cz uvádí řádky jen s datem bez názvu dne („13. 12. 8:00–14:00“), sloupec Mapy.cz / Firmy.cz zůstane prázdný. Výsledek je pak **bezpečně „Neúplné“**, nikdy falešná shoda.

**Podmínka GO:** jeden živý průchod na PC uživatele **před 20. 12.** (kap. 7).

---

## 2. Kontrola změn proti `a2e4f07` (bod 1 a 5 zadání)

| Soubor | Změna | Posouzení |
|---|---|---|
| `CANIS2/app.js` ř. 63–64 | `days` doplněno o zkratku daného dne `ne\|po\|ut\|st\|ct\|pa\|so` s hranicí slova `\b` | ✔ schválené N-1 |
| `CANIS2/app.js` ř. 85–86 | při hledání samostatného „Dnes“ se odstraní i zkratky jiných dnů před „Dnes“ | ✔ součást N-1 (ochrana „Po Dnes“) |
| `tests/checks.js` | +34 řádků: zkratky všech dnů, „Ne13.12.“, jiný rok, „Po/Ne Dnes“, 23. 12. → Rozdíl, časový limit 1 s s `AssertionError` pro pauzu po Zastavit | ✔ schválené N-1 a N-2 |
| `tests/mutations.cjs` | přidána 13. mutace „Zastavit během pauzy“ | ✔ schválené N-2 |
| `manifest.json`, `index.html`, `CTETE_ME.txt`, `README.md` | jen číslo verze 2.1.1 | ✔ bez funkční změny |
| `OVERENI_2_1.md` | záznam GPT o ověření. Uvádí, že živý průchod neproběhl. | ✔ |
| `data.js`, `start.js` | beze změny | ✔ |

**V2-3 a N-3 zůstaly beze změny** v souladu s rozhodnutím vlastníka.

---

## 3. Provedené příkazy

```bash
git fetch --depth=50 origin main && git merge --ff-only origin/main   # 8e10d97
git diff --stat a2e4f07 HEAD && git diff a2e4f07 HEAD -- canis-v2/CANIS2 canis-v2/tests
node tests/run.cjs                       # dodaný test
node tests/mutations.cjs                 # dodaná mutační sada (13)
node /tmp/qa/mut_one.cjs …               # 24 vlastních mutací z QA 2.0.0/2.1.0 + 5 nových na N-1, každá zvlášť s limitem
node /tmp/qa/n1matrix.cjs                # 60 případů: zkratky × formáty data, falešná shoda, nepodporované zápisy
node /tmp/qa/harness21.cjs               # 26 scénářů z QA 2.0.0
node /tmp/qa/accept21.cjs                # akceptační testy kap. 8 (prosinec 341 hodnot, Firmy.cz, sloupec)
node /tmp/qa/accept21b.cjs               # akceptační testy kap. 8 (pauza, varování, filtr)
node /tmp/qa/firmyfmt.cjs                # formáty Firmy.cz (plné názvy / zkratky / bez mezery)
python3 /tmp/qa/ext211.py                # Chromium + rozšíření 2.1.1
# živé čtení obsahu stránky Firmy.cz Hloubětín nástrojem pro čtení webu (mimo rozšíření)
```
Pomocné skripty jsou mimo repozitář (`/tmp/qa`).

---

## 4. Výsledky

Legenda: **PASS** / **FAIL** / **BLOCKED**. *Typ*: **pozorování** (test běžel) / **simulace** / **závěr z kódu**.

### 4.1 Dodané testy (bod 2)

| ID | Test | Výsledek | Typ |
|---|---|---|---|
| A1 | `node tests/run.cjs` → PASS, 0,45 s, exit 0 | PASS | pozorování |
| A2 | `node tests/mutations.cjs` → 13/13, 2,1 s. Detekce jen přes `ERR_ASSERTION`, cíl mutace musí být v kódu právě jednou | PASS | pozorování |

### 4.2 Nezávislé ověření oprav N-1 a N-2 (bod 3)

**Mutace cílené na N-1** (v paměti, proti dodanému `run.cjs`):

| ID | Mutace | Výsledek |
|---|---|---|
| Z1 | oprava N-1 vrácena (bez zkratek) | zachycena |
| Z2 | zkratka bez hranice slova (`po` by odpovídalo i „pobočka“) | zachycena |
| Z3 | zkratka posunutá o den | zachycena |
| Z4 | zkratky všech dnů najednou (jakýkoli den) | zachycena |
| Z5 | „Dnes“: zkratky jiného dne se neodstraní | zachycena |

**N-2:** moje mutace N8 („Zastavit během pauzy pauzu neukončí“) je ve 2.1.1 **zachycena asercí** (ve 2.1.0 jen zablokováním). **PASS.**

### 4.3 Zkratky všech dnů a formáty data (bod 4, simulace)

Týden 14.–20. 12. 2026, profil Firmy.cz Praha-Hloubětín, kontrola ze dne 14. 12.

| Zkratka | „Xx 14. 12. 7:00–18:00“ | „xx 14.12. 7:00 – 18:00“ | „XX 14.12.2026 7–18“ | „Xx, 14. 12.: 7:00–18:00“ | „Xx (14. 12.) 7:00–18:00“ | „Xx 14. 12. 2026 7:00-18:00“ |
|---|---|---|---|---|---|---|
| Po | PASS | PASS | PASS | PASS | PASS | PASS |
| Út | PASS | PASS | PASS | PASS | PASS | PASS |
| St | PASS | PASS | PASS | PASS | PASS | PASS |
| Čt | PASS | PASS | PASS | PASS | PASS | PASS |
| Pá | PASS | PASS | PASS | PASS | PASS | PASS |
| So | PASS | PASS | PASS | PASS | PASS | PASS |
| Ne (20. 12., adventní) | PASS | PASS | PASS | PASS | PASS | PASS |

**42/42 PASS**, výsledek vždy „Datum na profilu“. Zkratky s diakritikou (Út, Čt, Pá) i velká písmena fungují.

### 4.4 Ochrana proti falešné shodě (bod 4, simulace)

| Případ | Očekáváno | Výsledek |
|---|---|---|
| špatný den k datu: „Po 13. 12.“ při kontrole neděle | nepotvrdit | PASS |
| jiný rok: „Ne 13. 12. 2025“ | nepotvrdit | PASS |
| jiné datum: „Ne 20. 12.“ při kontrole 13. 12. | nepotvrdit | PASS |
| zkratka bez data v adventní neděli: „Ne 8:00–14:00“ | nepotvrdit („datum nepotvrzeno“) | PASS |
| sousední den: „Ne 13. 12. Zavřeno Po 14. 12. 7:00–18:00“ | Zavřeno (ne čas pondělí) | PASS |
| dělená směna se zkratkou | nepotvrdit („Více intervalů“) | PASS |
| dva rozporné záznamy pro tentýž den | nepotvrdit | PASS |
| jiná pobočka (Kunratice) na stránce kontrolované jako Hloubětín | „Nepotvrzená pobočka“ | PASS |
| jiná firma na stejné adrese a s telefonem, ale bez „CANIS“ | „Nepotvrzená pobočka“ | PASS |
| předložka „po“ v textu („po 12-13 hod.“) + týdenní „Po 7:00–18:00“ | nepotvrdit (rozpor) | PASS |
| předložka „po“ v textu + přesné „Po 14. 12. 7:00–18:00“ | 07:00–18:00 | PASS |
| slovo začínající zkratkou: „Pobočka 7:00–18:00“ | nepotvrdit | PASS |
| „Dnes“ u jiného dne: „Po Dnes 8:00–14:00“ v neděli | nepotvrdit | PASS |
| Google (j=1) se zkratkou a datem | 08:00–14:30 | PASS |

**14/14 PASS.** Zkratky nevedou k žádné falešné shodě.

### 4.5 Nepodporované zápisy (teoretická rizika, chování bezpečné)

| Zápis | Výsledek | Riziko |
|---|---|---|
| jen datum bez dne: „13. 12. 8:00–14:00“ | „Chybí jednoznačný čas“ → Neúplné | **R-1** (kap. 5) |
| rozsah dnů: „Po–Pá 7:00–18:00“ (i „Pondělí–Pátek“) | „Chybí jednoznačný čas“ → Neúplné | R-2 |
| slovní měsíc: „Ne 13. prosince“ | „Chybí jednoznačný čas“ → Neúplné | R-3 |
| obrácené pořadí: „13. 12. Ne 8:00–14:00“ | „datum nepotvrzeno“ → Neúplné | R-3 |
| SK zkratka „pi“ (piatok), PL „pt“ (piątek) na Google | „Chybí jednoznačný čas“ → Neúplné | R-4 |

Ve všech případech **nedojde k falešné shodě ani k falešnému rozdílu**. Pobočka skončí jako „Neúplné“ a uživatel ji doplní ručně.

### 4.6 Regrese (bod 5)

| Sada | 2.1.0 | 2.1.1 |
|---|---|---|
| Scénáře S1–S14, P1–P9 (QA 2.0.0) – 26 testů | 26/26 | **26/26 PASS** |
| Akceptační testy kap. 8 (K1–K6, 15 testů, prosinec 341 hodnot) | 15/15 | **15/15 PASS** |
| Původní mutace B1–B12 | 12/12 | **12/12 zachyceno** |
| Nové mutace N1–N12 | 10 asercí + 1 zablokování + 1 přežila | **11 asercí + 1 přežila** (N5, prakticky ekvivalentní, beze změny) |
| Formáty Firmy.cz (plné / zkratky / bez mezery) | 1 ze 3 | **3 ze 3** |

### 4.7 Rozšíření v Chromiu (čistý dočasný profil, Snímky vypnuté)

| ID | Test | Výsledek | Typ |
|---|---|---|---|
| C1 | načtení, verze 2.1.1, žádné chyby JavaScriptu | PASS | pozorování |
| C2 | kliknutí na ikonu v liště | **BLOCKED** (headless). Stránka otevřena stejným voláním jako ve `start.js`. | – |
| C3 | výchozí datum 13. 12. 2026 | PASS | pozorování |
| C4 | ukázka: Rozdíl 1 / Neúplné 8 / Shoda 28, popisek „Mapy.cz / Firmy.cz“ | PASS | pozorování |
| C5 | filtry: Rozdíl 1, SK 5, „Plzeň“ 2, Jen otevřené 9 | PASS | pozorování |
| C6 | editor: „8-14“ → Shoda, „8-99“ → Opravte formát, smazání → Rozdíl | PASS | pozorování |
| C7 | export CSV a protokol HTML | PASS | pozorování |
| C8 | průchod SK při nedostupné síti → „Kontrola neproběhla – chybí porovnatelné údaje CANIS a Google“, třída `warning` | PASS | pozorování |
| C9 | Zastavit, opakovaný běh PL, zavření pomocného okna | PASS | pozorování |
| C10 | oprávnění před i po běhu: 10 původů, `<all_urls>` neuděleno | PASS | pozorování |

---

## 5. Rozdělení zjištění

### 5.1 Pozorované chyby
**Žádné.** Žádný test na verzi 2.1.1 nezjistil chybné chování.

### 5.2 Teoretická rizika (nepotvrzená, chování bezpečné)

**R-1 – Řádky jen s datem bez názvu dne · závažnost: střední, pravděpodobnost: neznámá**
- **Soubor/řádek:** `CANIS2/app.js:67` (`exact` vyžaduje před datem název nebo zkratku dne).
- **Reprodukce:** kontrola 13. 12., `parseHours('CANIS SAFETY … 602 385 267 13. 12. 8:00–14:00 14. 12. 7:00–18:00', 26, 2)`.
- **Očekáváno (pokud by Firmy.cz takto psal):** `08:00–14:00`, „Datum na profilu“.
- **Skutečnost:** `['', 'Chybí jednoznačný čas']` → Neúplné.
- **Stav:** živá stránka Firmy.cz potvrzuje data ve formátu „11. 12.“ až „23. 12.“ a označení „Dnes“. **Zápis dnů nebylo možné zjistit.** Řádek „Dnes 8:00–14:00“ parser přečte.
- **Návrh opravy (jen pokud se potvrdí živě):** přijmout datum bez dne, pokud je na začátku řádku a hned za ním následuje čas.
- **Regresní test:** zápis „13. 12. 8:00–14:00“ → 08:00–14:00. „13. 12. 2025 8:00–14:00“ → nepotvrdit. Text, kde datum stojí uprostřed věty („platí od 13. 12. 8:00–14:00“), nesmí potvrdit jiný den.

**R-2 – Rozsah dnů „Po–Pá“ · závažnost: nízká.** Týdenní údaj v rozsahu se nepřečte (to platilo už ve 2.0.0 i pro plné názvy). Dotýká se jen běžných dnů bez data na profilu.

**R-3 – Slovní měsíc a obrácené pořadí · závažnost: nízká.** Na sledovaných profilech nebylo pozorováno.

**R-4 – SK/PL zkratky na Google · závažnost: nízká.** Oprava N-1 cílila na české zkratky podle zadání. Google v tabulce otvírací doby obvykle uvádí plné názvy dnů (neověřeno živě).

### 5.3 Omezení testovacího prostředí
- **Živý průchod rozšířením neproběhl** (proxy prostředí: HTTP 403 pro canis.cz, canis.sk, cxs.cz, google.com, facebook.com).
- Kliknutí na ikonu v liště nebylo v headless Chromiu možné.
- Snímky jen v simulaci, `<all_urls>` neuděleno podle zadání.
- Nástroj pro čtení webu vrací převyprávěný obsah, takže přesný zápis dnů na Firmy.cz nelze z jeho výstupu určit.

---

## 6. Živě ověřené zdroje

| Zdroj | Způsob | Výsledek |
|---|---|---|
| Rozšíření proti skutečným webům | Chromium + rozšíření | **BLOCKED** (síť) |
| Firmy.cz – Praha-Hloubětín | nástroj pro čtení webu (mimo rozšíření) | stránka ukazuje denní otvírací dobu na aktuální a následující týden, data ve formátu „11. 12.“ až „23. 12.“, označení „Dnes“. Po–pá 7:00–18:00, so a ne 8:00–14:00. **Zápis dnů (plný / zkratka / žádný) nelze určit.** |
| canis.cz/vanoce, Firmy.cz Kladno a OC Haná | převzato z QA 2.1.0 (stejný den) | beze změny proti QA 2.1.0 |
| Google Mapy, Facebook, canis.sk, cxs.cz | – | **nečteno** |

**Netvrdím, že živý průchod prošel.**

---

## 7. Doporučení pro používání do 31. 12. 2026

**GO s výhradami.** Před ostrým použitím:

1. **Živý průchod na PC uživatele před neděli 20. 12.** v Chrome se samostatným profilem:
   - rozsah „Jen otevřené dle CANIS“ (9 poboček), datum 20. 12.,
   - při výzvě Google vyřešit souhlas v pracovním okně a kliknout na **Pokračovat**,
   - **kontrola sloupce Mapy.cz / Firmy.cz:** pokud u většiny poboček stojí „Chybí jednoznačný čas“, potvrdilo se **R-1**. Pak předat GPT opravu z kap. 5.2. Do té doby Firmy.cz ověřovat ručně odkazem z karty pobočky.
   - u Hloubětína, Brna-Vídeňské a OC Haná ručně porovnat datum, adresu a čas s profilem.
2. **Kontrolu na 23. 12. spustit 17. 12. nebo později** (profily ukazují data asi týden dopředu). Podle živých dat z QA 2.1.0 lze očekávat **Rozdíl** u poboček, které na Firmy.cz nemají zkrácenou dobu do 16:00.
3. **Další změny kódu nejsou pro provoz do konce roku nutné.** R-1 řešit jen tehdy, pokud se živě potvrdí. R-2 až R-4 jen na rozhodnutí vlastníka.
