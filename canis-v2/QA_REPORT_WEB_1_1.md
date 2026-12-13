# QA protokol – CANIS Web 1.1.0 (regresní test)

| | |
|---|---|
| **Testovaná aplikace** | https://canis-kontrola-prodejen.kp-likvidace-5336.chatgpt.site |
| **Deklarovaná revize** | `8b63441e34cb5cbda4b31376f684ccab49468b2c` (v repozitáři `svobodazkp/canis-oteviraci-doba` **není**, zdrojový kód webu nebyl k dispozici) |
| **Zjištěná verze** | patička „CANIS Web 1.1.0 · Nasazeno 13. 12. 2026 · Časy v pásmu Praha“ |
| **Datum testu** | 13. 12. 2026, 22:39–22:55 (Europe/Prague) |
| **Tester** | Claude (Anthropic), nezávislá oponentura |
| **Prostředí** | Cloudový sandbox. Chromium + Playwright: adresa **odmítnuta proxy prostředí** (HTTP 403, `ERR_TUNNEL_CONNECTION_FAILED`) pro stránku i `/api/check`. Claude in Chrome nepřipojen. |
| **Použitý nástroj** | nástroj pro čtení webu: stáhne HTML/JSON a vrátí převyprávěný obsah, **nespouští JavaScript** |
| **Předchozí protokol** | [QA_REPORT_WEB_1.md](QA_REPORT_WEB_1.md) – zachován |
| **Placené služby** | žádné |
| **Zdrojové soubory** | nezměněny. Do repozitáře přibyl jen tento soubor. |

---

## 0. AKTUALIZACE 22:50 – živý průchod z telefonu vlastníka

Vlastník spustil nasazenou aplikaci na telefonu (13. 12. 2026, 22:44, datum kontroly 13. 12. 2026) a předal úplný text stránky. Jde o **skutečný živý průchod**, provedl ho vlastník, ne tester. Tester vyhodnotil předaný text.

### Upravený závěr: **NO-GO do opravy F-2 → poté GO s výhradami** (Google jen ručně)

| Oblast | Výsledek | Pozorování |
|---|---|---|
| Automatický start, dokončení | **PASS** | výsledek pro 37 provozoven, „Porovnatelné údaje pro 30 z 37 provozoven“, čas 22:44 |
| CANIS | **PASS** | 31/37 živě. 6× „Výjimka neověřena“ (SK a PL), správně. 9 otevřených CZ poboček se správnými časy. |
| **Firmy.cz** | **PASS** | **30/37 živě**, všechny hodnoty shodné s CANIS (např. Hloubětín, Vídeňská 08:00–14:00, OC Haná, Poruba 09:00–13:00). 1× „Chybí jednoznačný čas“ (Mladá Boleslav), 6× mimo pokrytí (SK a PL). |
| **Google Mapy** | **FAIL (F-1)** | **0/37**: 4× „Přesměrování • HTTP 302“, 33× „Přeskočeno po neúspěšné skupině Google“. Riziko R-W1 se potvrdilo. |
| Žádná falešná Shoda bez Google | **PASS** | Rozdíl 0 / Prověřit 37 / Shoda 0. Banner „Google Mapy • ani jeden čas nebyl potvrzen. Tyto pobočky nemají stav Shoda.“ |
| Štítky původu v buňkách | **PASS** | „živě 22:44“ (CANIS, Firmy.cz), „uloženo 13. 12. 2026 · neověřeno“ (Google), „neověřeno“ (chybějící) |
| Diagnostika zdrojů | **PASS** | počty po zdrojích, důvody (HTTP 302, přeskočeno, mimo pokrytí, datum nepotvrzeno), čas poslední odpovědi, mezipaměť 0 |
| Odkazy na Google profily | **PASS** | „Otevřít odkazy na profily (37)“ s adresami |
| **„Uložené“ časy Google** | **FAIL (F-2)** | viz níže |
| Mobilní zobrazení | **částečně PASS** | z textu: kartový výpis po pobočkách. Vzhled (snímek) nepředán. |
| Ruční údaje, CSV export | **BLOCKED** | nepředáno |

### F-1 – Google Mapy se ze serveru nenačtou · **FAIL, vysoká závažnost (funkce), bezpečné chování**
- **Pozorování:** Google odpovídá serveru přesměrováním HTTP 302 (stránka souhlasu). Po 4 neúspěších aplikace další profily přeskočí.
- **Důsledek:** automatická kontrola Google nefunguje. Žádná pobočka nemůže dosáhnout stavu Shoda, takže se celý výsledek omezí na „Prověřit“.
- **Návrh (rozhodne vlastník):**
  - **neobcházet souhlas** (např. podvržením souhlasové cookie). To by porušilo pravidla Google a hrozí blokace.
  - Doporučeno: Google ověřovat **ručně odkazy** (aplikace je už nabízí), nebo **rozšířením 2.1.1**, které běží v prohlížeči uživatele s jeho souhlasem.
  - Oficiální Google Places API vlastník vyloučil (placené služby).
  - Aby výsledek nebyl „Prověřit 37“, doplnit stav nebo filtr **„Shoda CANIS × Firmy.cz (Google ručně)“**, který jasně říká, co bylo ověřeno.
- **Regresní test:** při Google 0/37 nesmí vzniknout Shoda. Pobočky s CANIS = Firmy.cz mají samostatné označení. Rozdíl CANIS × Firmy.cz (např. 23. 12. Hloubětín 07:00–16:00 proti 7:00–18:00) se zobrazí jako **Rozdíl**.

### F-2 – „Uložené“ časy Google jsou ukázková (modelová) data · **FAIL, vysoká závažnost (zavádějící údaj)**
- **Pozorování:** sloupec Google ukazuje u všech poboček hodnoty označené „uloženo 13. 12. 2026 · neověřeno“. U Prahy-Hloubětína je to **08:00–14:30**. Banner hlásí „Orientační čas se liší u 5 poboček“.
- **Původ hodnoty (důkaz z kódu):** `canis-v2/CANIS2/app.js:378` ve funkci `example()` rozšíření nastavuje modelový údaj `auto[i][1]=i===26?'08:00–14:30':auto[i][0]`. Jde o vymyšlenou hodnotu pro ukázku rozdílu 14:00 × 14:30, ne o uložený snímek Google.
- **Skutečnost:** Google Places dne 13. 12. 2026 odpoledne ukazoval u Hloubětína zvláštní otvírací dobu **8:00–14:00** (ověřeno testerem, viz konverzace s vlastníkem, QA 2.0.0).
- **Důsledek:** uživatel vidí na stejné obrazovce s živými daty **smyšlený rozdíl** a falešný poplach „liší se u 5 poboček“.
- **Návrh opravy:** odstranit modelové hodnoty Google z produkční webové verze. Pokud bylo účelem zobrazit orientační údaj, použít jen skutečně uložená data s doloženým zdrojem a časem. Ukázková data zobrazovat jen v jasně označeném režimu „Ukázka“.
- **Regresní test:** bez živého Google je sloupec Google prázdný („neověřeno“). Žádný banner „orientační čas se liší“ nevychází z modelových dat. Hloubětín Google nikdy 08:00–14:30, pokud to živý zdroj neuvádí.

### F-3 – Mladá Boleslav: Firmy.cz „Chybí jednoznačný čas“ · **nízká závažnost**
- Jeden z 31 profilů Firmy.cz se nepodařilo přečíst. Příčina neznámá (formát profilu, vícenásobné časy). Doporučeno ručně otevřít profil a podle zápisu případně upravit parser.

---

## 1. Závěr

### **NO-GO (podmíněné)** – nic neselhalo, ale jádro kontroly zůstává neověřené

- **Živě ověřeno a správně (PASS):** referenční časy CANIS z `/api/check` pro **20., 21., 23., 24., 28. a 31. 12. 2026**:
  - 20. 12.: 9 otevřených CZ poboček se správnými časy,
  - 21. 12.: běžná doba u všech 31 CZ poboček,
  - 23. a 28. 12.: zkrácená doba do 16:00 u všech 31 CZ poboček,
  - 24. a 31. 12.: zavřeno.

  21. a 23. 12. jsem porovnal s nezávislým výpočtem z mapy prodejen: **0 rozdílů z 62 hodnot**. Data byla načtena živě (`hit:false`, čas 22:40:19).
- **Zapracování W-1 až W-6** je doloženo v textu stránky: verze, štítky původu, diagnostika, ukládání ručních údajů, žádná Shoda bez Google.
- **BLOCKED:**
  - načítání **Google Map a Firmy.cz** (jádro porovnání),
  - automatický start,
  - mobilní zobrazení,
  - ukládání a obnova ručních údajů,
  - CSV export,
  - funkce diagnostiky.
- **Hlavní riziko (R-W1):** Server Cloudflare čte veřejné HTML Google Map. Google serverům bez prohlížeče obvykle vrací stránku se souhlasem nebo obsah generovaný až skriptem, a otvírací doba v něm chybět může. Aplikace podle nápovědy bez Google nikdy neukáže „Shoda“. To je **bezpečné**, ale pokud Google nefunguje, všech 37 poboček skončí jako „Prověřit“ a aplikace nesplní účel.

**Přehodnocení na „GO s výhradami“:** stačí doložit, že Google a Firmy.cz se načítají. Postup je v kap. 6 a je zdarma.

---

## 2. Provedené kroky

| Krok | Výsledek |
|---|---|
| Chromium (Playwright): stránka a `/api/check` | **BLOCKED**: proxy prostředí, HTTP 403 |
| Claude in Chrome | **BLOCKED**: nepřipojen |
| Čtení stránky (bez parametru) | vrátilo **starou verzi z mezipaměti nástroje** (obsah WEB 1). Po přidání nevýznamného parametru `?rev=8b63441` se načetla verze 1.1.0. Jde o omezení nástroje, ne aplikace. |
| Čtení stránky 1.1.0 | verze, nápověda, štítky původu, diagnostika (text) |
| `/api/check` bez parametru | chyba klienta (4xx) bez dalších podrobností |
| `/api/check?date=2026-12-20, -21, -23, -24, -28, -31` | JSON `{result[37], issues[]}`, ověřeno proti CANIS |
| Nezávislý výpočet 21. a 23. 12. | z textu mapy prodejen CANIS (`saved[0]` v `canis-v2/CANIS2/data.js`, shodný s živou stránkou ověřenou v QA 2.1.0) |

---

## 3. Výsledky podle zadání

Legenda: **PASS** / **FAIL** / **BLOCKED**. *Typ*: **živě** (odpověď nasazené aplikace) / **text** (obsah stránky, funkce neověřena) / **závěr**.

| # | Oblast | Výsledek | Typ | Podrobnosti |
|---|---|---|---|---|
| 0 | Dostupnost bez přihlášení | **PASS** | živě | stránka i `/api/check` odpovídají bez přihlášení |
| 1a | Zdroj CANIS (canis.cz) | **PASS** | živě | 31 CZ poboček, správné časy 20.–31. 12. (kap. 4) |
| 1b | Zdroj CANIS (canis.sk) | **PASS** (správně odhaleno) | živě | `issues`: „Slovenský vánoční rozpis odpovídá jinému roku.“ SK pobočky v prosinci = „Výjimka neověřena“, bez falešného údaje |
| 1c | Google Mapy | **BLOCKED** | – | v odpovědi `/api/check?date=` nejsou. Jak je stránka žádá, nelze bez prohlížeče zjistit. |
| 1d | Firmy.cz | **BLOCKED** | – | totéž |
| 2a | Diagnostika zdrojů | text **PASS**, funkce **BLOCKED** | text | po rozbalení má ukázat počet přečtených časů, důvody výpadků, adresy zdrojů a časy stažení |
| 2b | Štítky původu | text **PASS**, zobrazení **BLOCKED** | text | „živě“, „mezipaměť“ (čas stažení), „Uloženo“, „ručně“, „neověřeno“ |
| 2c | Původ v API | **částečně** | živě | `/api/check` vrací `at` (čas), `hit` (mezipaměť), `read` a poznámku („Adventní rozpis“, „Sváteční rozpis“, „Výjimka neověřena“), ale ne název zdroje ani URL |
| 3 | Žádná falešná Shoda při výpadku Google | text **PASS**, funkce **BLOCKED** | text | nápověda: při výpadku Google nelze získat Shodu ani ručním vyplněním |
| 4a | Mobilní zobrazení | **BLOCKED** | – | nelze vykreslit |
| 4b | Jednoduchost | **částečně** | text + závěr | jednotné stavy „Rozdíl / Prověřit / Shoda“ (W-3 vyřešeno), patička s verzí, srozumitelná nápověda. Výhrada viz R-W2. |
| 5 | Ukládání a obnovení ručních údajů | text **PASS**, funkce **BLOCKED** | text | „Platný zápis se automaticky uloží pro vybrané datum v tomto prohlížeči.“ Při selhání uložení se prohlížeč před odchodem zeptá. |
| 6 | CSV export s původem | **BLOCKED** | – | text: všech 37 poboček s poznámkami a odkazy. Názvy sloupců (včetně původu) nejsou na stránce uvedeny. |
| 7 | Časy 20.–31. 12. 2026 (CANIS) | **PASS** | živě | kap. 4 |
| 8 | Aktualizovaná nápověda | **PASS** (text) | text | doplněny štítky původu, diagnostika, ukládání ručních zápisů, chování bez Google |
| – | Automatický start kontroly | **BLOCKED** | – | vyžaduje JavaScript |
| – | Změna data, filtry, ruční úpravy | **BLOCKED** | – | – |

### Stav připomínek z WEB 1

| Připomínka | Stav |
|---|---|
| W-1 architektura a diagnostika | popsána vlastníkem (Cloudflare Worker, `/api/check`, mezipaměť ≤ 5 min). Diagnostika na stránce existuje (text). **Funkce neověřena.** |
| W-2 původ hodnot | štítky definovány v textu. V buňkách a v CSV **neověřeno**. |
| W-3 názvy stavů | **vyřešeno** (Rozdíl / Prověřit / Shoda) |
| W-4 ukládání ručních údajů | **vyřešeno v textu**, funkce neověřena |
| W-5 verze a JS zpráva | **vyřešeno**: verze v patičce, text „povolte JavaScript“ (bez prvku `noscript`, funkčně stačí) |
| W-6 výpadek Google | **vyřešeno v textu**: bez Google nikdy Shoda |

---

## 4. Referenční časy CANIS z nasazené aplikace (živě, 22:40:19)

| Datum | Výsledek `/api/check` (31 CZ poboček) | Ověření | Stav |
|---|---|---|---|
| ne 20. 12. | 9 otevřeno: Kunratice, Brno-Vídeňská, Č. Budějovice, Pardubice, Plzeň U Prazdroje, Hloubětín, Ústí 08:00–14:00. OC Haná a Ostrava-Poruba 09:00–13:00. Ostatní zavřeno. Poznámka „Adventní rozpis“. | canis.cz/vanoce | **PASS** |
| po 21. 12. | běžná doba (např. Hloubětín 07:00–18:00, Hradec Králové 08:00–17:00, Hlučín 07:00–17:00). Poznámka „Sváteční rozpis“. | nezávislý výpočet z mapy: **0 rozdílů / 31** | **PASS** |
| st 23. 12. | začátek běžné doby – 16:00 (např. Hloubětín 07:00–16:00, Kladno 08:00–16:00) | nezávislý výpočet: **0 rozdílů / 31** | **PASS** |
| čt 24. 12. | všech 31 zavřeno | canis.cz/vanoce | **PASS** |
| po 28. 12. | začátek – 16:00 (shodné s 23. 12.) | canis.cz/vanoce | **PASS** |
| čt 31. 12. | všech 31 zavřeno | canis.cz/vanoce | **PASS** |
| SK (5) a PL (1), 20.–31. 12. | prázdné, „Výjimka neověřena • běžně …“ | správně: SK rozpis je z jiného roku, PL rozpis neexistuje | **PASS** (bezpečné), viz R-W2 |

---

## 5. Zjištění

Rozdělení: **pozorovaná chyba (FAIL)** / **teoretické riziko** / **omezení prostředí**.

### 5.1 Pozorované chyby
**Žádné.** Vše, co šlo živě ověřit, odpovídá skutečnosti.

### 5.2 Teoretická rizika

**R-W1 – Google a Firmy.cz načítané serverem nemusí obsahovat otvírací dobu · vysoká závažnost**
- **Popis:** Google Mapy obvykle vracejí serverům (Cloudflare) bez prohlížeče stránku se souhlasem nebo obsah, který vzniká až skriptem. Otvírací doba pak ve stažené HTML chybí. Firmy.cz s tím má problém méně, ale u cloudových adres se může bránit.
- **Důsledek:** bezpečný (žádná falešná Shoda), ale aplikace může skončit se 37× „Prověřit“.
- **Ověření:** viz kap. 6. Rozhodující je panel **Diagnostika zdrojů** nebo síťový záznam.
- **Návrh:** pokud se potvrdí, ukázat v diagnostice srozumitelně „Google: přečteno 0 z 37 – Google vrátil stránku souhlasu“ a nabídnout přímé odkazy k ručnímu ověření.

**R-W2 – SK a PL pobočky jsou v prosinci trvale „Prověřit“ · nízká až střední závažnost (komfort)**
- **Popis:** canis.sk/vianoce je z jiného roku a PL rozpis neexistuje. 6 z 37 poboček proto 21.–31. 12. nebude mít referenční čas.
- **Návrh (rozhodne vlastník):** ponechat. Doplnit v UI jasnou větu „Slovenský vánoční rozpis CANIS je neaktuální – SK pobočky ověřte ručně“ s odkazem.

**R-W3 – Odpověď API neuvádí zdroj · nízká závažnost**
- **Popis:** položky `/api/check?date=` mají `at`, `hit`, `read` a poznámku, ale ne název zdroje ani URL. `/api/check` bez data vrací chybu klienta bez vysvětlení.
- **Návrh:** přidat `source` a `url` k položkám a srozumitelnou chybu „chybí parametr date“. Usnadní to diagnostiku i nezávislé testy.

### 5.3 Omezení prostředí
- Proxy sandboxu blokuje `*.chatgpt.site` → nelze spustit stránku v prohlížeči ani zachytit síťové požadavky.
- Nástroj pro čtení webu nevidí skripty, a proto nelze zjistit, jak stránka žádá Google a Firmy.cz.
- Nástroj držel starou verzi stránky v mezipaměti, obejito parametrem `?rev=`.
- Zdrojový kód webu (revize 8b63441) není v repozitáři, takže nelze provést kontrolu kódu ani lokální testy.

---

## 6. Bezplatné možnosti skutečného živého ověření

| Možnost | Co ověří | Náročnost pro vlastníka |
|---|---|---|
| **A. Povolit doménu v prostředí Claude** – claude.ai v prohlížeči (i v telefonu) → Settings → Capabilities → přidat `canis-kontrola-prodejen.kp-likvidace-5336.chatgpt.site` (jen u placeného individuálního plánu, u Team/Enterprise správce). | **vše**: vykreslení PC i mobil, automatický start, síťové požadavky, Google a Firmy.cz, filtry, ruční údaje, export CSV | 2 minuty, zdarma. Doménu lze po testu odebrat. |
| **B. Snímky z telefonu** – otevřít aplikaci, nechat doběhnout, poslat snímky: přehled, **rozbalená Diagnostika zdrojů**, detail Hloubětína, nápověda. Stažený CSV soubor přiložit do chatu. | Google a Firmy.cz (z diagnostiky), mobil, CSV a původ hodnot | 5 minut, zdarma |
| **C. GitHub Actions + Playwright** – automatický test v repozitáři (veřejné repozitáře zdarma), ukládá snímky, CSV a síťový záznam jako artefakty. Vyžaduje přidat soubor s pracovním postupem do repozitáře (rozhodne vlastník). | vše kromě ručního hodnocení. Opakovatelné při každém nasazení. | jednorázové schválení |

**Doporučení:** **B** hned (nejrychlejší), **A** pro plný protokol.

---

## 7. Regresní testy k dokončení (z WEB 1, kap. 6)

| # | Test | Stav |
|---|---|---|
| 1 | Bez přihlášení, PC 1280 px a telefon 390 px bez vodorovného posunu | přihlášení PASS, zobrazení BLOCKED |
| 2 | Automatický start a výsledek pro 37 poboček do 2 minut | BLOCKED |
| 3 | Síťový záznam / diagnostika: odkud a kolik údajů z Google a Firmy.cz | BLOCKED |
| 4 | 13. a 20. 12.: 9 otevřených CZ poboček | **PASS** (20. 12., CANIS) |
| 5 | 23. 12.: Hloubětín CANIS 07:00–16:00 proti Firmy.cz 7:00–18:00 = Rozdíl | CANIS **PASS**, porovnání BLOCKED |
| 6 | Výpadek zdroje → varování, žádná Shoda, štítek „neověřeno“ | text PASS, funkce BLOCKED |
| 7 | Filtry, ruční zápis „8–14“ / „Z“ / neplatné „8–25“, obnovení stránky → zápis zůstane | BLOCKED |
| 8 | CSV: 37 řádků, středník, UTF-8, sloupec původu | BLOCKED |
| 9 | Nápověda PC i telefon | text PASS, zobrazení BLOCKED |

**Netvrdím, že živý test v prohlížeči proběhl.** Živě byla ověřena jen odpověď `/api/check` (referenční údaje CANIS).
