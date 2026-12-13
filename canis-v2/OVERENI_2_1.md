# CANIS 2.1.1 • ověření oprav N-1 a N-2

Neděle 13. 12. 2026 • Node.js 24.24.0 • výchozí revize `a2e4f07` • [nezávislý protokol 2.1.0, kapitola 4](QA_REPORT_2_1.md)

- `node tests/run.cjs` prošel (PASS, návratový kód 0). Oba zápisy „Ne 13. 12.“ a „ne 13.12.“ pro Hloubětín vracejí 08:00–14:00 s označením „Datum na profilu“. Pro středu 23. 12. 2026 vyvolal profil 07:00–18:00 proti CANIS 07:00–16:00 stav „Rozdíl“. Ověřeno na testovacích datech včetně zkratek všech sedmi dnů, hranice slova, nesprávného roku, „Dnes“ a nepřijetí běžného rozpisu o adventní neděli a svátku.
- `node tests/mutations.cjs` prošel (13/13, návratový kód 0). Po odstranění volání `finishPause('stop')` z obsluhy tlačítka Zastavit test po jedné sekundě vyvolal `AssertionError` se zprávou „pauza po Zastavit neukončena“. Výsledek byl `N8 detected • Zastavit během pauzy`. Časový limit celé sady nevypršel.

V2-3 a N-3 zůstaly beze změny. Živý průchod rozšířením neproběhl.

---

# CANIS 2.1.0 • kontrola změn

Neděle 13. 12. 2026. Vlastní ověření oprav podle kapitoly 8 v [QA protokolu 2.0.0](QA_REPORT.md). Živý průchod rozšířením v Chrome zatím chybí.

| Oblast | Změna a kontrola |
|---|---|
| Prosinec | Pro každou z 31 českých poboček se 21. a 22. 12. použije běžný rozpis. Pro 23. a 28.–30. 12. se převezme začátek a použije uvedený konec. Ve dnech 24.–27. a 31. 12. platí zveřejněné uzavření. Chybějící nebo nerozpoznaný rozpis se nepotvrdí. |
| Firmy.cz | V běžných dnech od dneška do šestého dne včetně se přijímá týdenní údaj. Dnes bez dne v týdnu platí jen pro dnešní datum. Adventní neděle a svátky vyžadují konkrétní údaj. |
| Souhlas | Simulace ověřuje pozastavení, opakování téhož profilu, přeskočení zdroje a zastavení během čekání. Webové výzvy řeší uživatel. |
| Mapy.cz / Firmy.cz | Jeden společný sloupec v rozhraní i exportech čte Firmy.cz. Kladno a Olomouc–OC Haná mají přímé adresy, celkem 31. |
| Nedostupnost | Žádná dvojice CANIS a Google ve zvoleném rozsahu znamená výrazné varování. Počty se vztahují na zvolený rozsah. |
| Filtry | Přednost mají rozdíly, poté neúplné výsledky. Export obsahuje všech 37 záznamů. |
| Testy | Vlastní scénáře podle S1–S15 a P1–P9 prošly. Vlastní rekonstrukce mutací B1–B12 odhalila 12 z 12 chyb. U B12 je chybou odmítnutí běžného rozpisu. Původní externí testovací skripty nebyly k dispozici. |

## Kontrola na získaných textech

Samostatně načtené veřejné texty z [CANIS](https://www.canis.cz/vanoce) a české a slovenské mapy prodejen byly zpracovány funkcemi rozšíření mimo prohlížeč. Všechny české pobočky měly referenční výsledek od 20. do 31. 12. 2026. Pro 13. 12. byly na Firmy.cz načteny časy Hloubětína a Vídeňské 08:00–14:00 a OC Haná 09:00–13:00. Výpis pro Kladno neobsahoval datum kontroly. Při ověření odkazů byla zkontrolována adresa a e-mail. Slovenská mapa pro Prešov poskytla na pondělí 14. 12. běžný čas 07:00–17:00.

## Co ověřit před ostrým použitím

V testovacím prostředí není spustitelný Chromium. Výsledky simulací nezaručují, že se na skutečném webu podaří otevřít správný panel, přečíst jeho obsah a uložit správný snímek.

1. Načtěte rozbalené rozšíření v čistém profilu Chrome. Ověřte verzi 2.1.0.
2. Vyberte nejbližší dostupný kontrolní termín. U Hloubětína, Brna–Vídeňské, OC Haná a Prešova porovnejte název, adresu, datum a čas s původním profilem. U Hloubětína zkontrolujte zejména závěr prodeje. Běžný nedělní rozpis není důkazem zvláštní otevírací doby.
3. Při žádosti o souhlas vyřešte výzvu v pracovním okně. Po kliknutí na Pokračovat ověřte opakování stejného profilu. Při zastavení zkontrolujte uzavření pomocné karty.
4. Porovnejte výsledek a oba exporty. Přístup ke snímkům je volitelný. Před sdílením vynechte osobní údaje. Pro nezávislé opakování použijte samostatný soubor QA_REPORT_2_1.md, zachovejte protokol 2.0.0.
