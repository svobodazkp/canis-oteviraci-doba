"""
Kontrola otvírací doby prodejen – webová aplikace (Streamlit).

Lokálně:   pip install -r requirements.txt  &&  streamlit run app.py
Nasazení:  viz README.md (Streamlit Community Cloud, zdarma)
"""
from __future__ import annotations

import datetime as dt
import json
import os
import urllib.parse
from pathlib import Path
from zoneinfo import ZoneInfo

import pandas as pd
import streamlit as st

import check_hours as ch

HERE = Path(__file__).parent
CONFIG = HERE / "stores.json"
MANUAL = HERE / "manual_checks.json"
GUIDE = HERE / "NAVOD.md"
TZ = ZoneInfo("Europe/Prague")


def now():
    return dt.datetime.now(TZ)

SOURCE_LABELS = {
    "web": "Web Canis",
    "google": "Mapy Google",
    "zivefirmy": "Živéfirmy",
    "osm": "OpenStreetMap",
    "tomtom": "TomTom",
    "facebook_api": "Facebook (API)",
    "mapy_cz": "Mapy.cz",
    "facebook": "Facebook",
}
COUNTRY_LABELS = {"CZ": "Česko", "SK": "Slovensko", "PL": "Polsko"}
STATUS_STYLE = {
    "NESEDÍ": ("🔴", "background-color:#fde8e6;color:#b3261e;font-weight:600"),
    "katalog bez výjimky": ("🟡", "background-color:#fff3d6;color:#7a5200"),
    "OK": ("🟢", "background-color:#e3f2f2;color:#0b5d63"),
    "jen 1 zdroj": ("⚪", "color:#6c757d"),
    "bez dat": ("⚪", "color:#6c757d"),
}

st.set_page_config(page_title="Kontrola otvírací doby", page_icon="🕘", layout="wide",
                   initial_sidebar_state="auto")
st.markdown("""<style>
.block-container{padding-top:1.5rem;padding-bottom:3rem}
@media (max-width:640px){.block-container{padding-left:.8rem;padding-right:.8rem}h1{font-size:1.7rem!important}}
</style>""", unsafe_allow_html=True)


# ------------------------------------------------------------------ pomocné
def secret(name: str) -> str:
    try:
        v = st.secrets.get(name, "")
    except Exception:  # noqa: BLE001  (secrets.toml nemusí existovat)
        v = ""
    return v or os.environ.get(name, "")


def load_json(path: Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return default


def save_json(path: Path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def next_sunday(today: dt.date) -> dt.date:
    return today + dt.timedelta(days=(6 - today.weekday()) % 7)


def q(store):
    return urllib.parse.quote(store.get("google_query") or store["name"])


def links(store):
    return {
        "Mapy.cz": "https://mapy.com/cs/?q=" + q(store),
        "Mapy Google": "https://www.google.com/maps/search/?api=1&query=" + q(store),
        "Facebook": store.get("facebook_url") or "https://www.facebook.com/canissafety/",
    }


def nice_date(d: dt.date) -> str:
    return f"{ch.CZ_DAYS[d.weekday()]} {d.day}. {d.month}. {d.year}"


cfg = load_json(CONFIG, {"web": {}, "stores": []})
manual = load_json(MANUAL, {})

# ------------------------------------------------------------------ boční panel
with st.sidebar:
    st.header("Nastavení")
    date = st.date_input("Den kontroly", value=next_sunday(now().date()), format="DD.MM.YYYY")
    st.caption(nice_date(date).capitalize())
    countries = sorted({s.get("country", "?") for s in cfg["stores"]})
    sel_countries = st.multiselect("Země", countries, default=countries,
                                   format_func=lambda c: COUNTRY_LABELS.get(c, c))
    st.subheader("Zdroje")
    use = {
        "web": st.checkbox("Web Canis", True),
        "google": st.checkbox("Mapy Google", True),
        "osm": st.checkbox("OpenStreetMap", True, help="Otevřená mapová data, bez klíče."),
        "tomtom": st.checkbox("TomTom", True, help="Potřebuje bezplatný klíč TOMTOM_API_KEY v Secrets."),
        "zivefirmy": st.checkbox("Živéfirmy.cz", False,
                                 help="Katalog blokuje přístup z cloudových serverů (chyba 403). "
                                      "Funguje jen při spuštění aplikace na vlastním počítači."),
        "manual:mapy_cz": st.checkbox("Mapy.cz (ručně)", True),
        "manual:facebook": st.checkbox("Facebook (ručně)", True),
    }
    gkey = secret("GOOGLE_MAPS_API_KEY")
    with st.expander("Pokročilé"):
        if not gkey:
            gkey = st.text_input("Google Maps API klíč", type="password",
                                 help="Lepší je uložit ho trvale do Secrets aplikace – viz Nápověda.")
        else:
            st.caption("Google klíč je nastaven v Secrets aplikace.")
        fbtoken = secret("FACEBOOK_ACCESS_TOKEN")
        use["facebook_api"] = st.checkbox("Facebook Graph API", False, disabled=not fbtoken,
                                          help="Jen se schváleným přístupem k Facebook API.")
    run = st.button("🔄 Načíst data", type="primary", use_container_width=True)
    st.caption("Stáhne aktuální údaje ze všech zdrojů. Trvá zhruba 30–90 s.")

stores = [s for s in cfg["stores"] if s.get("country") in sel_countries]

st.title("Kontrola otvírací doby prodejen")
tab_res, tab_man, tab_help, tab_st = st.tabs(["📋 Výsledek", "✍️ Ruční ověření", "❓ Nápověda", "⚙️ Prodejny"])

# ------------------------------------------------------------------ výsledek
with tab_res:
    if run:
        os.environ["GOOGLE_MAPS_API_KEY"] = gkey or ""
        os.environ["FACEBOOK_ACCESS_TOKEN"] = secret("FACEBOOK_ACCESS_TOKEN")
        os.environ["TOMTOM_API_KEY"] = secret("TOMTOM_API_KEY")
        sources = [k for k, v in use.items() if v]
        fetcher = ch.Fetcher(None, offline=False)  # vždy čerstvá data
        with st.status("Načítám zdroje…", expanded=False) as status:
            results = ch.collect(cfg, stores, date, sources, fetcher, manual=manual,
                                 progress=lambda s: status.write(SOURCE_LABELS.get(s.split(":")[-1], s)))
            status.update(label="Hotovo", state="complete")
        st.session_state["last"] = {"date": date, "results": results, "stores": stores,
                                    "errors": dict(fetcher.errors),
                                    "at": now().strftime("%d. %m. %Y %H:%M")}

    last = st.session_state.get("last")
    if not last:
        st.info(f"Zvolte den v panelu vlevo (na telefonu přes ikonu **>** vlevo nahoře) a klikněte na "
                f"**🔄 Načíst data**. Výchozí den je nejbližší neděle: {nice_date(date)}.")
        st.caption("Jak aplikace funguje, najdete na záložce ❓ Nápověda.")
    else:
        results, rstores = last["results"], last["stores"]
        if last["date"] != date:
            st.warning(f"Zobrazená data jsou pro {nice_date(last['date'])}. Pro {nice_date(date)} "
                       f"klikněte znovu na Načíst data.")
        def has_data(src):
            return any(v[0] is not None for v in results[src].values())
        srcs = [s for s in results if has_data(s)]
        empty = [SOURCE_LABELS.get(s, s) for s in results if not has_data(s)]
        rows = ch.compare(rstores, {s: results[s] for s in srcs})

        def main_value(r):
            vals = [v for v, _, k in r["vals"].values() if v]
            dated = [v for v, _, k in r["vals"].values() if v and k != "regular"]
            pool = dated or vals
            return max(set(pool), key=pool.count) if pool else None

        st.subheader(nice_date(last["date"]).capitalize())
        c1, c2, c3, c4 = st.columns(4)
        c1.metric("Otevřeno", sum(1 for r in rows if main_value(r) not in (None, ch.CLOSED)))
        c2.metric("Rozpory", sum(r["status"] == "NESEDÍ" for r in rows))
        c3.metric("Katalog bez výjimky", sum(r["status"] == "katalog bez výjimky" for r in rows))
        c4.metric("Prodejen", len(rows))
        st.caption(f"Načteno {last['at']}." + (f" Bez dat: {', '.join(empty)}." if empty else ""))

        with st.expander("🔧 Diagnostika zdrojů"):
            for src, res in results.items():
                ok = sum(1 for v in res.values() if v[0] is not None)
                bad = [v[1] for v in res.values() if v[0] is None]
                line = f"**{SOURCE_LABELS.get(src.split(':')[-1], src)}:** načteno {ok} z {len(rstores)} prodejen"
                if not res:
                    line += " (zdroj nebyl použit – chybí klíč, nebo nic nezadáno)"
                st.markdown(line)
                if bad:
                    st.caption("Důvod: " + bad[0])
            if last.get("errors"):
                st.caption("Chyby stahování: " + " | ".join(f"{u}: {e}" for u, e in list(last["errors"].items())[:2]))
        fc1, fc2 = st.columns([2, 1])
        flt = fc1.radio("Zobrazit", ["Vše", "Otevřené", "Jen rozdíly"], horizontal=True)
        view = fc2.radio("Vzhled", ["Karty", "Tabulka"], horizontal=True,
                         help="Karty se lépe čtou na telefonu.")
        order = {"NESEDÍ": 0, "katalog bez výjimky": 1}
        shown = []
        for r in sorted(rows, key=lambda r: (order.get(r["status"], 2), main_value(r) == ch.CLOSED, r["store"]["name"])):
            mv = main_value(r)
            if flt == "Otevřené" and mv in (None, ch.CLOSED):
                continue
            if flt == "Jen rozdíly" and r["status"] not in ("NESEDÍ", "katalog bez výjimky"):
                continue
            shown.append((r, mv))

        if not shown:
            st.success("Žádné prodejny neodpovídají filtru.")
        elif view == "Tabulka":
            df = pd.DataFrame([{
                "Prodejna": r["store"]["name"], "Země": r["store"].get("country", ""),
                **{SOURCE_LABELS.get(s, s): r["vals"][s][0] or "–" for s in srcs},
                "Stav": r["status"]} for r, _ in shown])
            st.dataframe(df.style.map(lambda v: STATUS_STYLE.get(v, ("", ""))[1], subset=["Stav"]),
                         width="stretch", hide_index=True)
        else:
            for r, mv in shown:
                icon = STATUS_STYLE.get(r["status"], ("", ""))[0]
                with st.container(border=True):
                    a, b = st.columns([3, 2])
                    a.markdown(f"**{r['store']['name']}**  \n"
                               f"<span style='color:#6c757d;font-size:.9em'>{r['store'].get('google_query','').replace('CANIS SAFETY ','').replace('CANIS ','')}</span>",
                               unsafe_allow_html=True)
                    b.markdown(f"{icon} **{r['status']}**  \n{'🕘 ' + mv if mv and mv != ch.CLOSED else '⛔ zavřeno' if mv else ''}")
                    parts = []
                    for s in srcs:
                        v = r["vals"][s][0]
                        if v:
                            mark = "" if v == mv else " ❗"
                            parts.append(f"{SOURCE_LABELS.get(s, s)}: **{v}**{mark}")
                    st.markdown(" · ".join(parts) if parts else "_bez dat_")
                    if r["status"] == "NESEDÍ":
                        with st.expander("Detail a poznámky ke zdrojům"):
                            for s in srcs:
                                v, note, _ = r["vals"][s]
                                st.markdown(f"- **{SOURCE_LABELS.get(s, s)}:** {v or '–'} — {note}")

        csv = pd.DataFrame([{
            "Prodejna": r["store"]["name"], "Země": r["store"].get("country", ""),
            **{SOURCE_LABELS.get(s, s): r["vals"][s][0] or "" for s in srcs}, "Stav": r["status"]}
            for r in rows]).to_csv(index=False, sep=";").encode("utf-8-sig")
        st.download_button("⬇️ Stáhnout výsledek (CSV pro Excel)", csv,
                           file_name=f"oteviraci_doba_{last['date']}.csv", mime="text/csv")

# ------------------------------------------------------------------ ruční ověření
with tab_man:
    st.markdown(f"Mapy.cz a Facebook nejde číst automaticky. Otevřete odkaz u prodejny, podívejte se na "
                f"otvírací dobu pro **{nice_date(date)}** a zapište ji, např. `8:00-14:00` nebo `zavřeno`. "
                f"Prázdné políčko = neověřeno. Po uložení klikněte znovu na **🔄 Načíst data**.")
    day = manual.get(date.isoformat(), {})
    mdf = pd.DataFrame([{
        "id": s["id"], "Prodejna": s["name"],
        "Mapy.cz": links(s)["Mapy.cz"], "Mapy.cz – otvírací doba": day.get("mapy_cz", {}).get(s["id"], ""),
        "Facebook": links(s)["Facebook"], "Facebook – otvírací doba": day.get("facebook", {}).get(s["id"], ""),
    } for s in stores])
    edited = st.data_editor(
        mdf, hide_index=True, width="stretch", disabled=["id", "Prodejna", "Mapy.cz", "Facebook"],
        column_config={"id": None,
                       "Mapy.cz": st.column_config.LinkColumn("Mapy.cz", display_text="otevřít ↗"),
                       "Facebook": st.column_config.LinkColumn("Facebook", display_text="otevřít ↗")},
        key=f"manual_{date}")
    if st.button("💾 Uložit ruční ověření", type="primary"):
        bad, entry = [], {"mapy_cz": {}, "facebook": {}}
        for _, r in edited.iterrows():
            for col, key in (("Mapy.cz – otvírací doba", "mapy_cz"), ("Facebook – otvírací doba", "facebook")):
                v = str(r[col] or "").strip()
                if v:
                    if ch.parse_hours_value(v) is None:
                        bad.append(f"{r['Prodejna']}: „{v}“")
                    entry[key][r["id"]] = v
        manual[date.isoformat()] = entry
        save_json(MANUAL, manual)
        if bad:
            st.warning("Uloženo, ale těmto hodnotám nerozumím (zadejte 8:00-14:00 nebo zavřeno): " + "; ".join(bad))
        else:
            st.success("Uloženo. Klikněte na 🔄 Načíst data, aby se ověření promítlo do porovnání.")
    with st.expander("Záloha ručních ověření"):
        st.caption("Na bezplatném hostingu se uložená ověření mohou při restartu aplikace smazat. "
                   "Zálohu si můžete stáhnout a později nahrát zpět.")
        st.download_button("⬇️ Stáhnout zálohu", json.dumps(manual, ensure_ascii=False, indent=2),
                           file_name="manual_checks.json", mime="application/json")
        up = st.file_uploader("Nahrát zálohu", type="json")
        if up and st.button("Obnovit ze zálohy"):
            try:
                data = json.loads(up.read().decode("utf-8"))
                manual.update(data)
                save_json(MANUAL, manual)
                st.success("Obnoveno.")
            except Exception as e:  # noqa: BLE001
                st.error(f"Soubor nejde načíst: {e}")

# ------------------------------------------------------------------ nápověda
with tab_help:
    st.markdown(GUIDE.read_text(encoding="utf-8") if GUIDE.exists() else "Návod nebyl nalezen.")

# ------------------------------------------------------------------ prodejny
with tab_st:
    st.markdown("Seznam kontrolovaných prodejen. Řádky můžete upravovat, přidávat i mazat. "
                "**Trvale** se změna uloží jen nahráním souboru `stores.json` do GitHubu – viz Nápověda.")
    cols = ["id", "name", "country", "web_key", "web_special_alias", "google_query", "zivefirmy_url", "facebook_url"]
    sdf = pd.DataFrame([{c: s.get(c, "") for c in cols} for s in cfg["stores"]], columns=cols)
    sedit = st.data_editor(
        sdf, num_rows="dynamic", hide_index=True, width="stretch",
        column_config={
            "id": "ID (bez mezer)", "name": "Název",
            "country": st.column_config.SelectboxColumn("Země", options=["CZ", "SK", "PL"]),
            "web_key": st.column_config.TextColumn("Ulice na mapě prodejen webu"),
            "web_special_alias": st.column_config.TextColumn("Název ve vánočním rozpisu"),
            "google_query": "Hledání na Googlu",
            "zivefirmy_url": st.column_config.LinkColumn("Živéfirmy URL"),
            "facebook_url": st.column_config.LinkColumn("Facebook URL"),
        })
    new_cfg = {"web": cfg.get("web", {}), "stores": [
        {c: str(r[c]).strip() for c in cols if pd.notna(r[c]) and str(r[c]).strip()}
        for _, r in sedit.iterrows() if str(r["id"] or "").strip()]}
    c1, c2 = st.columns(2)
    if c1.button("💾 Uložit do aplikace"):
        save_json(CONFIG, new_cfg)
        st.success(f"Uloženo {len(new_cfg['stores'])} prodejen (do příštího restartu aplikace).")
        st.rerun()
    c2.download_button("⬇️ Stáhnout stores.json (pro GitHub)",
                       json.dumps(new_cfg, ensure_ascii=False, indent=2), file_name="stores.json",
                       mime="application/json")
