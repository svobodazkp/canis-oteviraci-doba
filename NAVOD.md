## Návod k použití

Aplikace pro zvolený den porovná otvírací dobu prodejen Canis v **Česku, na Slovensku a v Polsku** z několika zdrojů a upozorní, kde si zdroje odporují.

### Rychlý postup
1. Vlevo v panelu **Nastavení** zvolte **Den kontroly**. Výchozí je nejbližší neděle. Na telefonu se panel otevře šipkou **>** vlevo nahoře.
2. Klikněte na **🔄 Načíst data**. Stahování trvá zhruba 30–90 sekund.
3. Na záložce **📋 Výsledek** uvidíte:
   - **Otevřeno**: kolik prodejen má ten den otevřeno,
   - **Rozpory**: u kolika prodejen si zdroje odporují,
   - **Katalog bez výjimky**: kde katalog neuvádí zvláštní otvírací dobu (třeba adventní neděli),
   - seznam prodejen jako **karty** (vhodné pro telefon) nebo jako **tabulku**.
4. Výsledek si můžete stáhnout tlačítkem **⬇️ Stáhnout výsledek** jako soubor pro Excel.

### Co znamenají stavy
| Stav | Význam | Co dělat |
|---|---|---|
| 🔴 **NESEDÍ** | Zdroje, které znají konkrétní den, si odporují (např. web říká zavřeno, Google otevřeno). | Ověřte na webu Canis nebo telefonicky v prodejně. |
| 🟡 **katalog bez výjimky** | Na ten den platí výjimka (adventní neděle, svátek) a katalog uvádí jen běžnou otvírací dobu. | Obvykle nic, jde jen o neaktualizovaný katalog. |
| 🟢 **OK** | Všechny zdroje se shodují. | Nic. |
| ⚪ **jen 1 zdroj / bez dat** | Nebylo s čím porovnat. | Doplňte ruční ověření. |

U karty je hodnota, která se liší od ostatních zdrojů, označena **❗**.

### Zdroje dat
- **Web Canis**: vánoční rozpis a mapa prodejen na canis.cz a canis.sk. Výjimky (adventní neděle, svátky) bere z vánočního rozpisu.
- **Mapy Google**: aktuální otvírací doba včetně zvláštních dnů, a to na 7 dní dopředu. Pro vzdálenější data jen běžná otvírací doba. Vyžaduje Google API klíč (viz níže). **Nejdůležitější zdroj**, protože právě tady zákazníci otvírací dobu hledají nejčastěji.
- **TomTom**: mapy v navigacích aut a v některých aplikacích. Aktuální otvírací doba na 7 dní dopředu. Vyžaduje bezplatný klíč (viz níže).
- **OpenStreetMap**: otevřená mapová data, ze kterých čerpá řada navigací a aplikací. Jen běžná otvírací doba. Klíč nepotřebuje. Pokud prodejna v OpenStreetMap chybí nebo nemá otvírací dobu, ukáže se „bez dat“.
- **Živéfirmy.cz**: katalog, jen běžná otvírací doba, bez výjimek. Jen české prodejny. **Ve výchozím stavu je vypnutý**, protože katalog blokuje přístup z cloudových serverů (chyba 403). Funguje jen tehdy, když aplikaci spustíte na vlastním počítači (viz README.md).
- **Mapy.cz a Facebook**: tyto služby automatické čtení nedovolují. Zadávají se ručně (viz dál).
- **Polsko**: web canis.pl automatické čtení blokuje, proto se u polských prodejen porovnává Google a ruční ověření. V Polsku je navíc většina nedělí ze zákona neprodejních.

### Ruční ověření (Mapy.cz, Facebook)
1. Otevřete záložku **✍️ Ruční ověření**.
2. U prodejny klikněte na **otevřít ↗**. Otevře se Mapy.cz nebo Facebook.
3. Do políčka zapište otvírací dobu ve tvaru `8:00-14:00` nebo `zavřeno`.
4. Klikněte na **💾 Uložit ruční ověření** a pak znovu na **🔄 Načíst data**.

Ruční ověření se ukládá ke konkrétnímu dni. Na bezplatném hostingu se může při restartu aplikace smazat. Zálohu stáhnete i nahrajete zpět v části **Záloha ručních ověření**.

### Úprava seznamu prodejen
Na záložce **⚙️ Prodejny** můžete prodejny upravit, přidat nebo smazat:
- **ID**: krátký identifikátor bez mezer, např. `brno-videnska`.
- **Ulice na mapě prodejen webu**: podle ní se prodejna najde na mapě prodejen canis.cz/canis.sk.
- **Název ve vánočním rozpisu**: přesně tak, jak ho Canis píše ve vánočním rozpisu, např. `Brno - Vídeňská`.
- **Hledání na Googlu**: např. `CANIS SAFETY Vídeňská 255/106c Brno`.

Tlačítko **Uložit do aplikace** platí jen do restartu. **Trvale** změnu uložíte tak, že stáhnete `stores.json` a nahrajete ho do repozitáře na GitHubu. Postup je v souboru README.md.

### Jak dosáhnout spolehlivé kontroly
Kontrola má smysl, jen když se porovnávají aspoň **dva automatické zdroje**. Doporučené nastavení:
1. **Web Canis** (funguje bez nastavení) slouží jako **správná otvírací doba**, se kterou se ostatní porovnávají.
2. **Mapy Google** (klíč, viz níže) jsou to, co vidí většina zákazníků.
3. **TomTom** (bezplatný klíč, viz níže) a **OpenStreetMap** (bez klíče) jako další mapy.
4. **Mapy.cz a Facebook** se ověřují ručně odkazem na záložce ✍️ Ruční ověření. Před adventními nedělemi a svátky stačí projít prodejny, které ten den otevírají.

Když aplikace ukáže **NESEDÍ**, otvírací dobu je potřeba opravit v tom zdroji, který se liší:
- **Mapy Google**: v Profilu firmy na Googlu (business.google.com), *Upravit profil → Otvírací doba*, pro svátky *Zvláštní otvírací doba*.
- **Mapy.cz**: v administraci Firmy.cz (admin.firmy.cz).
- **Facebook**: v nastavení stránky, *Upravit informace o stránce*.
- **OpenStreetMap**: kdokoli může opravit na openstreetmap.org (tlačítko *Upravit*).
- **TomTom**: přes TomTom MapShare (mapshare.tomtom.com).

### Nastavení klíče TomTom (jednou, zdarma)
1. Zaregistrujte se na **developer.tomtom.com** a v sekci *Keys* zkopírujte klíč.
2. Na share.streamlit.io otevřete u aplikace **Settings → Secrets** a přidejte řádek:
   `TOMTOM_API_KEY = "váš-klíč"`

### Nastavení Google klíče (jednou)
Bez klíče se zdroj Mapy Google přeskočí. Klíč se nastaví v **Google Cloud Console**:
1. Vytvořte projekt a zapněte **Places API (New)**.
2. V části *Credentials* vytvořte **API key**.
3. Na share.streamlit.io otevřete u aplikace **Settings → Secrets** a vložte:
   `GOOGLE_MAPS_API_KEY = "váš-klíč"`

Jedno načtení stojí asi 37 dotazů. Při běžném používání se to obvykle vejde do bezplatného měsíčního limitu Googlu.

### Časté problémy
- **Některý zdroj je „bez dat“**: rozbalte **🔧 Diagnostika zdrojů** pod čísly. Uvidíte, kolik prodejen se načetlo a proč ostatní ne. Chyba 403 znamená, že web přístup ze serveru blokuje. Jiná chyba bývá dočasná, zkuste načíst znovu později.
- **Rozpory jsou 0, ale porovnává se jen jeden zdroj**: k porovnání jsou potřeba aspoň dva zdroje. Nastavte Google klíč nebo doplňte ruční ověření.
- **Aplikace se dlouho probouzí**: bezplatný hosting aplikaci po několika dnech nečinnosti uspí. První otevření pak trvá asi půl minuty.
- **Prodejna chybí nebo přibyla**: upravte seznam na záložce ⚙️ Prodejny.
