# Nezávislé QA vydání CANIS 2.0.0

Proveď testy a napiš česky QA_REPORT.md. Zdrojové soubory neměň. Uveď revizi, prostředí, datum, provedené příkazy a omezení. Odděl skutečná pozorování od závěrů ze čtení kódu.

1. Spusť node tests/run.cjs. Ověř také, zda simulace nemůže dát falešné PASS. Zkontroluj manifest, start.js, app.js, data.js a index.html.
2. Pokud máš dostupné Chromium s podporou rozšíření, načti CANIS2 jako rozbalené rozšíření do čistého dočasného profilu. Pro automatizaci lze využít již dostupný Playwright s trvalým kontextem. Ověř spuštění z ikony, volbu data, ukázku, filtry, úpravu času, zastavení, opakovaný běh a oba exporty. Samotné otevření index.html nepovažuj za test rozšíření.
3. Na simulovaných datech ověř neděli 13. 12. 2026, devět otevřených českých poboček, rozdíl Hloubětín 14:00 proti 14:30, chybnou adresu, jiný rok, běžnou neděli bez výjimky, zastaralý slovenský rozpis a polskou neděli. Ověř dělenou směnu, půlnoc v Praze, shodu po ruční opravě a prázdný zdroj.
4. Pokud je veřejný web dostupný, spusť krátkou živou kontrolu s rozsahem SK nebo PL. Prověř také jeden český profil, pokud to prostředí dovoluje. Porovnej skutečné datum, adresu a čas s protokolem. Ověř přesměrování, stránku se souhlasem a nepřístupný zdroj. Neobcházej blokace. Nezadávej přihlašovací údaje.
5. Posuď rozsah oprávnění a úklid pomocného okna. Bez výslovného souhlasu neuděluj přístup ke všem webům. Snímky ověř simulací, včetně nesprávné aktivní karty a přerušení. Nezveřejňuj citlivá data ani snímky. Nepoužívej placené služby, API ani kredity. Neposílej změny do repozitáře.
6. V protokolu rozděl testy na PASS, FAIL a BLOCKED. U každé chyby uveď závažnost, soubor a řádek, reprodukci, očekávaný a skutečný výsledek, návrh opravy a regresní test. Zvlášť vypiš, které zdroje jsi ověřil živě. Uzavři doporučením pro pilotní provoz. Netvrď, že živý průchod prošel, pokud jsi jej nemohl spustit.
