# CANIS • kontrola otevírací doby 2.0.0

Zkušební rozšíření pro Chrome a Edge. Zahrnuje 37 provozoven v Česku, na Slovensku a v Polsku. Zdrojové soubory v CANIS2 odpovídají vydání 2.0.0.

## Rychlý test

V kořeni projektu spusťte `node tests/run.cjs` s Node.js 20 nebo novějším. Test nepotřebuje síť, klíče, npm ani další knihovny. Při úspěchu vypíše PASS. Počty snímků a zjištění v testu vycházejí ze simulace.

## Test v prohlížeči

Na stránce chrome://extensions nebo edge://extensions zapněte režim pro vývojáře a načtěte rozbalenou složku CANIS2. Použijte samostatný profil bez přihlášení. Klikněte na ikonu rozšíření. Podrobnosti jsou v [návodu](CANIS2/CTETE_ME.txt).

Otevření index.html jako souboru spouští pouze ukázku. Živý průchod potřebuje rozhraní rozšíření a nelze ho ověřit na GitHub Pages.

## Nezávislá kontrola

[Zadání pro Claude](CLAUDE.md) obsahuje postup, hraniční případy a formát protokolu. V tomto repozitáři nejsou aktivované placené služby ani automatické běhy.
