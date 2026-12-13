# Kontrola otvírací doby prodejen Canis (CZ, SK, PL)

Webová aplikace, která pro zvolený den porovná otvírací dobu prodejen z webu Canis, Map Google, katalogu Živéfirmy.cz a z ručního ověření (Mapy.cz, Facebook) a upozorní na rozpory. Funguje na počítači i v telefonu.

Návod k používání je v souboru [NAVOD.md](NAVOD.md) a v aplikaci na záložce **❓ Nápověda**.

## Nasazení zdarma na Streamlit Community Cloud (asi 5 minut)
1. Otevřete **https://share.streamlit.io** a přihlaste se tlačítkem **Continue with GitHub**.
2. Klikněte na **Create app**, pak na **Deploy a public app from GitHub**.
3. Vyplňte:
   - **Repository**: tento repozitář
   - **Branch**: `main`
   - **Main file path**: `app.py`
   - **App URL**: např. `canis-oteviraci-doba` (adresa pak bude `https://canis-oteviraci-doba.streamlit.app`)
4. V **Advanced settings → Secrets** vložte Google klíč (volitelné, viz NAVOD.md):
   ```
   GOOGLE_MAPS_API_KEY = "váš-klíč"
   ```
5. Klikněte na **Deploy**. Za 1–2 minuty aplikace běží na zvolené adrese.

Aplikaci lze nastavit jako soukromou (Settings → Sharing). Přístup pak mají jen pozvané e-mailové adresy.

## Trvalá změna seznamu prodejen
V aplikaci na záložce **⚙️ Prodejny** upravte seznam a stáhněte `stores.json`. Na GitHubu v repozitáři klikněte na soubor `stores.json` → ikona tužky, nebo **Add file → Upload files**, nahrajte nový soubor a potvrďte **Commit changes**. Aplikace se sama aktualizuje.

## Spuštění na vlastním počítači
```
pip install -r requirements.txt
streamlit run app.py
```

## Soubory
| Soubor | Obsah |
|---|---|
| `app.py` | webová aplikace (uživatelské rozhraní) |
| `check_hours.py` | stahování a porovnání zdrojů; lze spustit i z příkazové řádky: `python check_hours.py --date 2026-12-20` |
| `stores.json` | seznam prodejen a adresy stránek webu Canis |
| `NAVOD.md` | uživatelský návod (zobrazuje se v aplikaci) |
