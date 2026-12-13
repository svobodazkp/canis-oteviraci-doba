# CANIS • kontrola otevírací doby 2.1.1

Zkušební rozšíření pro Chrome a Edge. Zahrnuje 37 provozoven v Česku, na Slovensku a v Polsku. Zdrojové soubory v CANIS2 odpovídají vydání 2.1.1.

## Rychlý test

Ve složce canis-v2 spusťte `node tests/run.cjs` s Node.js 20 nebo novějším. Test nepotřebuje síť, klíče, npm ani další knihovny. Při úspěchu vypíše PASS. Počty snímků a zjištění v testu vycházejí ze simulace.

## Test v prohlížeči

Na stránce chrome://extensions nebo edge://extensions zapněte režim pro vývojáře a načtěte rozbalenou složku CANIS2. Použijte samostatný profil bez přihlášení. Klikněte na ikonu rozšíření. Podrobnosti jsou v [návodu](CANIS2/CTETE_ME.txt).

Otevření index.html jako souboru spouští pouze ukázku. Živý průchod potřebuje rozhraní rozšíření a nelze ho ověřit na GitHub Pages.

## Nezávislá kontrola

[Zadání pro Claude](CLAUDE.md) obsahuje postup, hraniční případy a formát protokolu. V tomto repozitáři nejsou aktivované placené služby ani automatické běhy.


## Ověření 2.1.1

- [Změny a rozsah testů](OVERENI_2_1.md)
- [Výchozí nezávislý protokol pro verzi 2.0.0](QA_REPORT.md)
- Z kořene repozitáře spusťte `node canis-v2/tests/run.cjs` a `node canis-v2/tests/mutations.cjs`.
- Pro aktualizaci nahraďte obsah své složky rozšíření soubory z `canis-v2/CANIS2` a na stránce rozšíření stiskněte tlačítko pro opětovné načtení. Potom otevřete rozšíření v nové kartě.
