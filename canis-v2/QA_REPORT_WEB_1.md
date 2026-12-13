# QA protokol – CANIS webová aplikace (WEB 1)

| | |
|---|---|
| **Testovaná aplikace** | https://canis-kontrola-prodejen.kp-likvidace-5336.chatgpt.site (samostatná webová varianta, **není** to rozšíření 2.1.1) |
| **Verze** | aplikace verzi neuvádí. Testován stav nasazení k 13. 12. 2026 22:20–22:30. |
| **Repozitář při zápisu** | `svobodazkp/canis-oteviraci-doba`, revize `3dfecb0` (zdrojový kód webové aplikace v repozitáři není) |
| **Tester** | Claude (Anthropic), nezávislá oponentura |
| **Prostředí** | cloudový sandbox. Chromium + Playwright **nedostupné pro tuto adresu**: proxy prostředí odmítla doménu `*.chatgpt.site` (HTTP 403, `ERR_TUNNEL_CONNECTION_FAILED`). Claude in Chrome nebyl připojen. Vlastník rozhodl pokračovat bez prohlížeče. |
| **Použitý nástroj** | nástroj pro čtení webu (stáhne HTML a vrátí převyprávěný obsah, **nespouští JavaScript**) |
| **Placené služby** | žádné |
| **Zdrojové soubory** | nezměněny. Do repozitáře přibyl jen tento soubor. |

---

## 1. Závěr

### **NO-GO pro ostré použití** – kvůli **neověřitelnosti**, ne kvůli zjištěné chybě

- **Ověřit šlo jen statický obsah stránky:** dostupnost bez přihlášení, popisky, nápovědu a přítomnost ovládacích prvků.
- **Jádro aplikace nešlo ověřit, je BLOCKED:**
  - automatické spuštění,
  - skutečné načítání zdrojů,
  - správnost výsledků,
  - filtry, ruční úpravy, export,
  - mobilní zobrazení.
- **Hlavní otevřená otázka (W-1):** běžná webová stránka nesmí z prohlížeče číst obsah cizích webů (Google Mapy, Firmy.cz, canis.cz). Brání tomu bezpečnostní pravidlo prohlížečů (CORS). Stránka **neuvádí žádný server ani prostředníka**, přes kterého data získává. Do vysvětlení není jisté, zda zobrazuje **živá data**, nebo **uložený rozpis**.
- **Doporučení:**
  - Do ověření používat **rozšíření 2.1.1** (GO s výhradami, viz [QA_REPORT_2_1_1.md](QA_REPORT_2_1_1.md)).
  - Webovou variantu znovu otestovat se skutečným prohlížečem po doplnění diagnostiky zdrojů (W-1, W-2).

---

## 2. Provedené kroky

1. Otevření adresy v Chromiu (Playwright) → **odmítnuto proxy prostředí** (HTTP 403).
2. Pokus o připojení Claude in Chrome → **rozšíření není připojeno**.
3. Tři čtení stránky nástrojem pro čtení webu: obsah a popisky, odkazované zdroje a skripty, nápověda a texty o původu dat.
4. Referenční otvírací doby z canis.cz/vanoce byly živě ověřeny týž den v rámci [QA_REPORT_2_1.md](QA_REPORT_2_1.md), kap. 6.

---

## 3. Výsledky podle zadání

Legenda: **PASS** / **FAIL** / **BLOCKED**. *Typ*: **pozorování** (statický obsah stránky) / **závěr** (odvozeno z textu nebo z obecného chování prohlížečů).

| # | Bod zadání | Výsledek | Typ | Zjištění |
|---|---|---|---|---|
| 1 | Dostupnost bez přihlášení | **PASS** | pozorování | Stránka se načte veřejně, bez přihlašovací výzvy. Titulek „CANIS \| Kontrola otevírací doby“, „37 provozoven“ v ČR, SK a PL. |
| 2 | Počítač a mobil | **BLOCKED** | – | Nelze vykreslit. Pozorováno jen, že stránka má `viewport` meta značku (předpoklad pro mobilní zobrazení). |
| 3 | Automatické spuštění kontroly | **BLOCKED** | – | JavaScript se nespustil. Statický stav: „Načítám datum“, „Kontroluji veřejné zdroje… 0 %“, „Připravuji seznam…“, všechny počty 0. Nápověda uvádí, že kontrola běží automaticky, dokud je stránka otevřená. |
| 4 | Skutečné načítání zdrojů | **BLOCKED** | – | Viz W-1. Stránka zmiňuje „veřejně čitelný text“ a data „staré až pět minut“, ale neuvádí server ani prostředníka. |
| 5 | Porovnání se skutečnými otevíracími dobami | **BLOCKED** | – | Bez výsledků aplikace není s čím porovnat. Referenční hodnoty jsou připraveny v kap. 5. |
| 6a | Změna data | **BLOCKED** | pozorování: ovládací prvek existuje | pole data, výchozí nejbližší neděle |
| 6b | Filtry | **BLOCKED** | pozorování: prvky existují | záložky „Prodejny / Rozdíly / K ověření / Shoda“, země „Vše / CZ / SK / PL“ |
| 6c | Ruční úpravy | **BLOCKED** | pozorování: popsáno v nápovědě | zápis „8–14“, „8:30–16:00“, „Z“. Smazání obnoví načtenou hodnotu. |
| 6d | Export | **BLOCKED** | pozorování: tlačítko existuje | „Export CSV“, podle textu vždy všech 37 poboček s poznámkami a odkazy |
| 7 | Jednoduchost pro běžného uživatele | **částečně** | závěr z textu | Plusy: bez instalace, automatický start, nápověda ve 3 krocích. Výhrady: W-3, W-4, W-5. |
| 8 | Nápověda – funkčnost a srozumitelnost | text **PASS**, funkce **BLOCKED** | pozorování | Text je stručný a srozumitelný: postup, význam stavů, ruční zápis, chování při chybě, export. Zda tlačítko „Nápověda“ funguje, nelze ověřit. |
| 9 | Rozlišení živých / uložených / neověřených údajů | **částečně** | pozorování | V textu je, že uložený rozpis ze 13. 12. 2026 je „jen k orientaci“, šedé časy jsou orientační a „Neověřeno“ neznamená zavřeno. **Není doloženo**, že každá hodnota v tabulce ukazuje svůj původ a čas načtení (W-2). |
| 10 | Doporučení | **NO-GO** do ověření | – | kap. 1 |

---

## 4. Zjištění

Rozdělení: **pozorovaná chyba** / **teoretické riziko** / **omezení prostředí**. Pozorované funkční chyby: **žádné**, funkce nebylo možné spustit.

### W-1 – Neznámý způsob získání dat ze zdrojů · **teoretické riziko, vysoká závažnost**
- **Kde:** celá aplikace, způsob načítání zdrojů.
- **Popis:** prohlížeč webové stránce nedovolí číst obsah google.com/maps, firmy.cz ani canis.cz (pravidlo CORS). Rozšíření 2.1.1 to obchází oprávněním rozšíření, běžná stránka takové oprávnění nemá. Stránka žádný server ani prostředníka neuvádí, ve statickém HTML nebyly nalezeny žádné odkazy na skripty ani rozhraní.
- **Možné důsledky (nepotvrzené):**
  - **(a)** aplikace ukazuje převážně **uložený rozpis** a výsledky nejsou živé,
  - **(b)** používá **cizí prostředníka** (proxy). To přináší závislost na třetí straně, riziko výpadku, otázky ochrany dat a podmínek služeb, a Google Mapy přes proxy často vrací jen stránku se souhlasem.
- **Očekáváno:** aplikace jasně uvede, odkud a kdy každý zdroj načetla, a při nedostupnosti to výrazně ohlásí. Totéž bylo požadováno u rozšíření (V2-5).
- **Ověření:** živý test v prohlížeči se záznamem síťových požadavků.
- **Návrh:** GPT doloží architekturu načítání (které adresy, přes co, cache 5 minut kde) a doplní panel „Diagnostika zdrojů“ (načteno X z 37, čas, důvod chyby).

### W-2 – Původ hodnoty není u jednotlivých údajů doložen · **riziko, střední závažnost**
- **Popis:** text odlišuje uložený rozpis, šedé orientační časy a „Neověřeno“. Uživatel ale musí u každé buňky poznat, zda jde o **živě načtenou** hodnotu (s časem), **uloženou**, **ruční**, nebo **neověřenou**.
- **Návrh:** u každé hodnoty štítek „živě hh:mm“ / „uloženo 13. 12.“ / „ručně“ / „neověřeno“, a totéž v CSV (sloupec „Původ“).
- **Regresní test:** při nedostupném zdroji nesmí žádná buňka nést štítek „živě“, výsledek nesmí být „Shoda“ a stránka zobrazí výrazné varování.

### W-3 – Nejednotné názvy stavů · **pozorování v textu, nízká závažnost**
- **Popis:** nápověda definuje čtyři výsledky: „Rozdíl“, „Prověřit“, „Možný rozdíl“, „Shoda“. Záložky jsou ale „Rozdíly“, „K ověření“, „Shoda“. Není jasné, kam patří „Možný rozdíl“, a „Prověřit“ a „K ověření“ jsou dva názvy téže věci.
- **Návrh:** jednotné názvy v záložkách, tabulce, nápovědě i exportu. Případně „Možný rozdíl“ sloučit s „Prověřit“.

### W-4 – Ruční úpravy se ztratí obnovením stránky · **pozorování v textu, nízká až střední závažnost (komfort)**
- **Popis:** podle nápovědy platí ruční úpravy jen v aktuální kartě a před zavřením nebo obnovením je třeba výsledek uložit. Na telefonu se stránka snadno obnoví omylem.
- **Návrh:** uchovat ruční zápisy v prohlížeči (localStorage) pro zvolené datum a před opuštěním stránky s neuloženými změnami upozornit.

### W-5 – Chybí číslo verze a zpráva pro vypnutý JavaScript · **pozorování, nízká závažnost**
- **Popis:** verze není uvedena, takže nelze spojit výsledky testu s konkrétním nasazením. Chybí zpráva `noscript`.
- **Návrh:** verze a datum nasazení v patičce i v exportu. Krátká zpráva pro prohlížeč bez JavaScriptu.

### W-6 – Při selhání první skupiny Google se další profily neprocházejí · **pozorování v textu, nízká závažnost**
- **Popis:** nápověda uvádí, že když nejde načíst první skupina Google profilů, další se automaticky neprocházejí. U rozšíření 2.1 bylo toto chování nahrazeno pozastavením a výzvou (V2-4). Ve webové variantě uživatel nemá jak souhlas vyřešit.
- **Návrh:** výrazně ohlásit „Google se nenačetl“ s odkazy na profily k ručnímu ověření. Nepočítat takové pobočky jako „Shoda“.

### Omezení prostředí
- Chromium nemohlo adresu otevřít (proxy prostředí, HTTP 403) a Claude in Chrome nebyl připojen.
- Nástroj pro čtení webu nespouští JavaScript a vrací převyprávěný obsah. Viditelné bylo jen statické HTML, žádné skripty ani datové soubory.

---

## 5. Referenční hodnoty pro budoucí porovnání (bod 5)

Živě ověřeno z canis.cz/vanoce dne 13. 12. 2026 (viz QA_REPORT_2_1.md, kap. 6):

| Den | Očekávaný výsledek CANIS |
|---|---|
| ne 13. 12. a ne 20. 12. | otevřeno jen 9 prodejen. Ostrava-Poruba a Olomouc OC Haná 9:00–13:00. Brno-Vídeňská, Praha-Hloubětín, Praha-Kunratice, České Budějovice, Plzeň U Prazdroje, Ústí n. L., Pardubice 8:00–14:00. Ostatní zavřeno. |
| po 21. a út 22. 12. | běžná pracovní doba (např. Hloubětín 7:00–18:00) |
| st 23. 12., po–st 28.–30. 12. | zkrácená doba do 16:00 na všech prodejnách (Hloubětín 7:00–16:00) |
| 24.–27. 12., 31. 12., 1.–3. 1. 2027 | zavřeno |
| **očekávaný rozdíl** | Firmy.cz uvádělo k 10. 12. na 23. 12. Hloubětín 7:00–18:00 a Kladno 8:00–17:00. Aplikace by tu měla ukázat **Rozdíl**. |

---

## 6. Doporučené testy po opravě (k zopakování s prohlížečem)

1. Otevření bez přihlášení na PC (1280 px) a telefonu (390 px): bez vodorovného posouvání, čitelná tabulka nebo karty.
2. Automatický start: do 2 minut viditelný průběh a hotový výsledek pro 37 poboček.
3. Síťový záznam: ověřit, odkud se data skutečně načítají (W-1).
4. Datum 13. 12. a 20. 12.: 9 otevřených CZ poboček, časy podle kap. 5.
5. Datum 23. 12.: Hloubětín CANIS 07:00–16:00. Firmy.cz s 7:00–18:00 → **Rozdíl**.
6. Nedostupný zdroj (např. režim offline): výrazné varování, žádná „Shoda“, štítek „neověřeno“.
7. Filtry, ruční zápis „8–14“ / „Z“ / neplatný „8–25“, smazání, obnovení stránky (W-4).
8. Export CSV: 37 řádků, středník, UTF-8, sloupec původu hodnoty (W-2).
9. Nápověda: otevření a zavření na PC i telefonu.
