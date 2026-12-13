#!/usr/bin/env python3
"""
Porovnání otvírací doby prodejen napříč zdroji.

Zdroje:
  web       - web prodejce: vánoční/adventní rozpis (stránka s výjimkami)
              + mapa prodejen (běžná otvírací doba)
  google    - Google Places API (New): currentOpeningHours (vč. svátků a
              zvláštních dnů, 7 dní dopředu), jinak regularOpeningHours
  zivefirmy - katalog Živéfirmy.cz (schema.org openingHoursSpecification)

Použití:
  pip install requests beautifulsoup4
  export GOOGLE_MAPS_API_KEY=...      # bez klíče se Google přeskočí
  python check_hours.py --date 2026-12-20
  python check_hours.py --date 2026-12-20 --csv vysledek.csv --only-diff

  --cache-dir DIR   uloží stažené stránky (a s --offline je čte jen odtud)
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import hashlib
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

try:
    import requests
except ImportError:  # offline režim requests nepotřebuje
    requests = None
from bs4 import BeautifulSoup

CLOSED = "zavřeno"
UNKNOWN = None

DAY_NAMES = [  # index = date.weekday() (0 = pondělí)
    ["pondeli", "pondelok", "poniedziałek", "poniedzialek", "monday", "po"],
    ["utery", "utorok", "wtorek", "tuesday", "ut"],
    ["streda", "sroda", "wednesday", "st"],
    ["ctvrtek", "stvrtok", "czwartek", "thursday", "ct"],
    ["patek", "piatok", "piatek", "friday", "pa"],
    ["sobota", "saturday", "so"],
    ["nedele", "nedela", "niedziela", "sunday", "ne"],
]
SCHEMA_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
CLOSED_WORDS = ("zavreno", "zatvorene", "zamkniete", "nieczynne", "closed")
TIME_RANGE = r"(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})"


# ---------------------------------------------------------------- pomocné
def norm(text: str) -> str:
    """Malá písmena, bez diakritiky, sjednocené pomlčky a mezery."""
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"[–—]", "-", text.lower())
    return re.sub(r"\s+", " ", text).strip()


def fmt_range(h1, m1, h2, m2) -> str:
    return f"{int(h1):02d}:{int(m1):02d}-{int(h2):02d}:{int(m2):02d}"


def parse_hours_value(text: str):
    """'8:00 - 14:00' -> '08:00-14:00', 'Zavřeno' -> CLOSED, jinak None."""
    t = norm(text)
    m = re.search(TIME_RANGE, t)
    if m:
        return fmt_range(*m.groups())
    if any(w in t for w in CLOSED_WORDS):
        return CLOSED
    return UNKNOWN


class Fetcher:
    """HTTP s volitelnou cache na disku (kvůli opakovaným během a testům)."""

    def __init__(self, cache_dir: str | None, offline: bool):
        self.cache = Path(cache_dir) if cache_dir else None
        self.offline = offline
        if self.cache:
            self.cache.mkdir(parents=True, exist_ok=True)
        self.errors: dict[str, str] = {}
        self.session = requests.Session() if requests else None
        if self.session:
            self.session.headers.update({
                "User-Agent": ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                               "(KHTML, like Gecko) Chrome/131.0 Safari/537.36"),
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "cs-CZ,cs;q=0.9,sk;q=0.8,en;q=0.7",
            })

    def _path(self, key: str) -> Path | None:
        if not self.cache:
            return None
        return self.cache / (hashlib.sha1(key.encode()).hexdigest()[:16] + ".txt")

    def get(self, url: str) -> str | None:
        p = self._path(url)
        if p and p.exists():
            return p.read_text(encoding="utf-8")
        if self.offline or not self.session:
            return None
        last = None
        for _ in range(2):  # jeden opakovaný pokus
            try:
                r = self.session.get(url, timeout=30)
                r.raise_for_status()
                r.encoding = r.apparent_encoding or r.encoding
                break
            except Exception as e:  # noqa: BLE001
                last = e
        else:
            self.errors[url] = str(last)[:200]
            print(f"  ! nelze stáhnout {url}: {last}", file=sys.stderr)
            return None
        if p:
            p.write_text(r.text, encoding="utf-8")
        return r.text

    def post_json(self, url: str, body: dict, headers: dict) -> dict | None:
        key = url + json.dumps(body, sort_keys=True)
        p = self._path(key)
        if p and p.exists():
            return json.loads(p.read_text(encoding="utf-8"))
        if self.offline or not self.session:
            return None
        try:
            r = self.session.post(url, json=body, headers=headers, timeout=30)
            r.raise_for_status()
        except Exception as e:  # noqa: BLE001
            self.errors[url] = str(e)[:200]
            print(f"  ! Google API chyba: {e}", file=sys.stderr)
            return None
        if p:
            p.write_text(r.text, encoding="utf-8")
        return r.json()


def page_text(html: str) -> str:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript"]):
        tag.decompose()
    return re.sub(r"\s+", " ", soup.get_text(" ")).strip()


def find_day_hours(text: str, weekday: int):
    """V textu najde řádek typu 'Neděle 09:00 - 13:00' / 'Neděle: zavřeno'."""
    t = norm(text)
    names = [n for n in DAY_NAMES[weekday] if len(n) > 2]  # zkratky jsou nejednoznačné
    for name in names:
        m = re.search(
            rf"\b{name}\b\s*:?\s*(?:{TIME_RANGE}|(zavreno|zatvorene|zamkniete|nieczynne|closed))", t)
        if m:
            g = m.groups()
            return fmt_range(*g[:4]) if g[0] else CLOSED
    return UNKNOWN


# ---------------------------------------------------------------- zdroj: web
DATE_HEAD = r"(?<!\d)(\d{1,2})\.\s?(\d{1,2})\.(?!\s?\d{1,2}:)"


def web_special_section(text: str, date: dt.date) -> str | None:
    """Vyřízne z vánoční stránky úsek pro dané datum (do dalšího data)."""
    heads = [m for m in re.finditer(DATE_HEAD, text)]
    for i, m in enumerate(heads):
        if int(m.group(1)) == date.day and int(m.group(2)) == date.month:
            end = heads[i + 1].start() if i + 1 < len(heads) else len(text)
            return text[m.end():end]
    return None


def source_web(stores, date, fetcher, cfg):
    """Výsledek {store_id: (hodnota, poznámka)}."""
    out = {}
    special = None
    if cfg.get("special_url"):
        html = fetcher.get(cfg["special_url"])
        if html:
            special = web_special_section(page_text(html), date)
    regular_text = None
    if cfg.get("stores_url"):
        html = fetcher.get(cfg["stores_url"])
        if html:
            regular_text = page_text(html)

    for s in stores:
        alias = s.get("web_special_alias")
        if special is not None:
            sec = norm(special)
            val = CLOSED
            if alias:
                a = re.escape(norm(alias))
                m = re.search(rf"{a}\s*:?\s*{TIME_RANGE}", sec)
                if m:
                    val = fmt_range(*m.groups())
            out[s["id"]] = (val, "výjimka na webu (vánoční rozpis)", "special")
            continue
        # běžná otvírací doba z mapy prodejen: blok kolem klíčového slova (ulice)
        val, note = UNKNOWN, "nenalezeno"
        key = s.get("web_key")
        if regular_text and key:
            t = norm(regular_text)
            i = t.find(norm(key))
            if i >= 0:
                block = t[i:i + 600]  # adresa + tabulka hodin následují za sebou
                val = find_day_hours(block, date.weekday())
                if val is UNKNOWN and date.weekday() == 6:
                    val, note = CLOSED, "neděle neuvedena = zavřeno"
                else:
                    note = "mapa prodejen"
        out[s["id"]] = (val, note, "regular")
    return out


# ---------------------------------------------------------------- zdroj: Google
def google_value_for_date(place: dict, date: dt.date):
    cur = place.get("currentOpeningHours") or {}
    periods = cur.get("periods") or []
    dated = [p for p in periods if p.get("open", {}).get("date")]
    if dated:  # currentOpeningHours pokrývá 7 dní dopředu včetně výjimek
        covered = set()
        for p in dated:
            d = p["open"]["date"]
            covered.add(dt.date(d["year"], d["month"], d["day"]))
        if date in covered:
            for p in dated:
                d = p["open"]["date"]
                if dt.date(d["year"], d["month"], d["day"]) == date:
                    o, c = p["open"], p.get("close", {})
                    special = any(
                        sd.get("date") == {"year": date.year, "month": date.month, "day": date.day}
                        for sd in cur.get("specialDays", []))
                    return (fmt_range(o.get("hour", 0), o.get("minute", 0),
                                      c.get("hour", 0), c.get("minute", 0)),
                            "zvláštní den" if special else "aktuální",
                            "special" if special else "current")
        if min(covered) <= date <= max(covered) + dt.timedelta(days=1):
            special = any(
                sd.get("date") == {"year": date.year, "month": date.month, "day": date.day}
                for sd in cur.get("specialDays", []))
            return CLOSED, "zvláštní den" if special else "aktuální", "special" if special else "current"
    reg = place.get("regularOpeningHours") or {}
    gday = (date.weekday() + 1) % 7  # Google: 0 = neděle
    for p in reg.get("periods", []):
        o = p.get("open", {})
        if o.get("day") == gday:
            c = p.get("close", {})
            return (fmt_range(o.get("hour", 0), o.get("minute", 0),
                              c.get("hour", 0), c.get("minute", 0)),
                    "běžná doba (datum mimo 7denní okno)", "regular")
    if reg:
        return CLOSED, "běžná doba (datum mimo 7denní okno)", "regular"
    return UNKNOWN, "Google nemá otvírací dobu", "regular"


def source_google(stores, date, fetcher, cfg):
    key = os.environ.get("GOOGLE_MAPS_API_KEY", "")
    if not key and not fetcher.offline:
        print("  (GOOGLE_MAPS_API_KEY není nastaven - Google přeskočen)", file=sys.stderr)
        return {}
    out = {}
    url = "https://places.googleapis.com/v1/places:searchText"
    headers = {
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": ("places.displayName,places.formattedAddress,"
                             "places.regularOpeningHours,places.currentOpeningHours"),
    }
    for s in stores:
        q = s.get("google_query")
        if not q:
            continue
        data = fetcher.post_json(url, {"textQuery": q, "languageCode": "cs", "maxResultCount": 1}, headers)
        places = (data or {}).get("places") or []
        if not places:
            out[s["id"]] = (UNKNOWN, "na Googlu nenalezeno", "regular")
            continue
        val, note, kind = google_value_for_date(places[0], date)
        out[s["id"]] = (val, f"{note}; {places[0].get('formattedAddress', '')}", kind)
    return out


# ---------------------------------------------------------------- zdroj: Živéfirmy
def schema_hours(html: str, date: dt.date):
    """Najde schema.org openingHoursSpecification (JSON-LD nebo vložené JSON)."""
    specs = []
    dec = json.JSONDecoder()
    for m in re.finditer(r'"openingHoursSpecification"\s*:\s*', html):
        try:
            obj, _ = dec.raw_decode(html, m.end())
        except json.JSONDecodeError:
            continue
        specs.extend(obj if isinstance(obj, list) else [obj])
    if not specs:
        return UNKNOWN
    target = SCHEMA_DAYS[date.weekday()]
    # výjimky s validFrom/validThrough mají přednost
    for spec in sorted(specs, key=lambda x: "validFrom" not in x):
        days = spec.get("dayOfWeek", [])
        days = [days] if isinstance(days, str) else days
        days = [d.rsplit("/", 1)[-1] for d in days]
        vf, vt = spec.get("validFrom"), spec.get("validThrough")
        if vf and not (vf[:10] <= date.isoformat() <= (vt or vf)[:10]):
            continue
        if target in days or (vf and not days):
            o, c = spec.get("opens"), spec.get("closes")
            if not o or o == c == "00:00":
                return CLOSED
            return f"{o[:5]}-{c[:5]}"
    return CLOSED  # den v rozpisu chybí = zavřeno


def source_zivefirmy(stores, date, fetcher, cfg):
    out = {}
    blocked = False
    for s in stores:
        url = s.get("zivefirmy_url")
        if not url:
            continue
        if blocked:
            out[s["id"]] = (UNKNOWN, "katalog odmítá přístup z tohoto serveru (403)", "regular")
            continue
        html = fetcher.get(url)
        if not html:
            err = fetcher.errors.get(url, "?")
            if "403" in err:  # katalog blokuje server – další pokusy nemají smysl
                blocked = True
                out[s["id"]] = (UNKNOWN, "katalog odmítá přístup z tohoto serveru (403)", "regular")
            else:
                out[s["id"]] = (UNKNOWN, "stránku nelze načíst: " + err, "regular")
            continue
        val = schema_hours(html, date)
        if val is UNKNOWN:
            val = find_day_hours(page_text(html), date.weekday())
        out[s["id"]] = (val, "běžná doba z katalogu" if val is not UNKNOWN
                        else "otvírací doba na stránce nenalezena", "regular")
    return out


# ---------------------------------------------------------------- zdroj: Facebook (Graph API)
FB_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]


def source_facebook(stores, date, fetcher, cfg):
    """Oficiální Graph API, pole `hours` (běžná otvírací doba stránky).
    Potřebuje FACEBOOK_ACCESS_TOKEN a u prodejny `facebook_page_id`.
    Čtení cizích stránek vyžaduje schválení aplikace (Page Public Metadata Access)."""
    token = os.environ.get("FACEBOOK_ACCESS_TOKEN", "")
    if not token:
        return {}
    out = {}
    d = FB_DAYS[date.weekday()]
    for s in stores:
        pid = s.get("facebook_page_id")
        if not pid:
            continue
        txt = fetcher.get(f"https://graph.facebook.com/v21.0/{pid}?fields=hours&access_token={token}")
        if not txt:
            out[s["id"]] = (UNKNOWN, "Graph API nevrátil data", "regular")
            continue
        hours = json.loads(txt).get("hours")
        if not hours:
            out[s["id"]] = (UNKNOWN, "stránka nemá vyplněnou otvírací dobu", "regular")
            continue
        o, c = hours.get(f"{d}_1_open"), hours.get(f"{d}_1_close")
        out[s["id"]] = ((f"{o}-{c}" if o and c else CLOSED), "běžná doba na Facebooku", "regular")
    return out


# ---------------------------------------------------------------- ruční ověření
def source_manual(stores, date, manual: dict, source_name: str):
    """Hodnoty zapsané uživatelem pro konkrétní datum (Mapy.cz, Facebook...)."""
    day = manual.get(date.isoformat(), {}).get(source_name, {})
    out = {}
    for s in stores:
        raw = day.get(s["id"])
        if raw:
            val = parse_hours_value(raw)
            out[s["id"]] = (val, f"ručně ověřeno: {raw}", "current")
    return out


# ---------------------------------------------------------------- zdroj: OpenStreetMap
OSM_DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
OVERPASS_SERVERS = ["https://overpass-api.de/api/interpreter",
                    "https://overpass.private.coffee/api/interpreter",
                    "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
OVERPASS_HEADERS = {  # Overpass vyžaduje, aby se aplikace představila vlastním jménem
    "User-Agent": "CanisOpeningHoursCheck/1.0 (+https://github.com/svobodazkp/canis-oteviraci-doba)",
    "Accept": "application/json",
}
OSM_QUERY = """[out:json][timeout:60];
(area["ISO3166-1"="CZ"];area["ISO3166-1"="SK"];area["ISO3166-1"="PL"];)->.a;
nwr["name"~"canis|cxs",i]["opening_hours"](area.a);
out tags center;"""


def osm_hours_for_day(oh: str, weekday: int):
    """Zjednodušený parser OSM opening_hours (Mo-Fr 07:00-18:00; Sa 08:00-12:00; Su off)."""
    if not oh:
        return UNKNOWN
    if oh.strip() == "24/7":
        return "00:00-24:00"
    target = OSM_DAYS[weekday]
    result, any_rule = None, False
    for rule in oh.split(";"):
        rule = rule.strip()
        m = re.match(r"^((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:\s*[-,]\s*(?:Mo|Tu|We|Th|Fr|Sa|Su))*)\s+(.*)$", rule)
        if not m:
            continue  # PH, sezónní pravidla apod. přeskočíme
        any_rule = True
        days = set()
        for part in m.group(1).replace(" ", "").split(","):
            if "-" in part:
                a, b = part.split("-")
                i, j = OSM_DAYS.index(a), OSM_DAYS.index(b)
                rng = range(i, j + 1) if i <= j else list(range(i, 7)) + list(range(0, j + 1))
                days.update(OSM_DAYS[k] for k in rng)
            else:
                days.add(part)
        if target in days:
            body = m.group(2).strip().lower()
            if body in ("off", "closed"):
                result = CLOSED
            else:
                times = re.findall(r"(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})", body)
                if times:
                    result = ", ".join(fmt_range(*t) for t in times)
    if result is None:
        return CLOSED if any_rule else UNKNOWN
    return result


def source_osm(stores, date, fetcher, cfg):
    if not fetcher.session:
        return {}
    elements, last = None, None
    for server in OVERPASS_SERVERS:
        try:
            r = requests.post(server, data={"data": OSM_QUERY}, headers=OVERPASS_HEADERS, timeout=90)
            r.raise_for_status()
            elements = r.json().get("elements", [])
            break
        except Exception as e:  # noqa: BLE001
            last = e
            fetcher.errors[server] = str(e)[:200]
    if elements is None:
        return {s["id"]: (UNKNOWN, f"OpenStreetMap nedostupná: {str(last)[:80]}", "regular") for s in stores}
    out = {}
    for s in stores:
        key = norm(s.get("web_key") or "")
        match = None
        for el in elements:
            t = el.get("tags", {})
            street = norm(t.get("addr:street", "") + " " + t.get("addr:place", ""))
            if key and key in street:
                match = t
                break
        if not match:
            out[s["id"]] = (UNKNOWN, "prodejna v OpenStreetMap nenalezena", "regular")
            continue
        val = osm_hours_for_day(match.get("opening_hours", ""), date.weekday())
        out[s["id"]] = (val, f"OpenStreetMap: {match.get('opening_hours', '')}", "regular")
    return out


# ---------------------------------------------------------------- zdroj: TomTom
def source_tomtom(stores, date, fetcher, cfg):
    key = os.environ.get("TOMTOM_API_KEY", "")
    if not key or not fetcher.session:
        return {}
    import urllib.parse
    out = {}
    for s in stores:
        q = s.get("google_query") or s["name"]
        url = ("https://api.tomtom.com/search/2/search/" + urllib.parse.quote(q) + ".json?"
               + urllib.parse.urlencode({"key": key, "countrySet": "CZ,SK,PL", "limit": 1,
                                         "openingHours": "nextSevenDays", "language": "cs-CZ",
                                         "idxSet": "POI"}))
        try:
            r = fetcher.session.get(url, timeout=30)
            r.raise_for_status()
            res = (r.json().get("results") or [])
        except Exception as e:  # noqa: BLE001
            fetcher.errors["api.tomtom.com"] = str(e).replace(key, "***")[:200]
            out[s["id"]] = (UNKNOWN, "TomTom nedostupný", "current")
            continue
        if not res:
            out[s["id"]] = (UNKNOWN, "na TomTomu nenalezeno", "current")
            continue
        poi = res[0].get("poi", {})
        street = norm(res[0].get("address", {}).get("streetName", "") + " "
                      + res[0].get("address", {}).get("freeformAddress", ""))
        wkey = norm(s.get("web_key") or "")
        if wkey and street.strip() and wkey not in street:
            out[s["id"]] = (UNKNOWN, f"TomTom našel jiné místo ({poi.get('name', '?')})", "current")
            continue
        oh = res[0].get("openingHours") or poi.get("openingHours")
        if not oh:
            out[s["id"]] = (UNKNOWN, "TomTom nemá otvírací dobu", "current")
            continue
        ranges = oh.get("timeRanges", [])
        dates = {tr["startTime"]["date"] for tr in ranges if tr.get("startTime", {}).get("date")}
        iso = date.isoformat()
        today = dt.date.today()
        if not (today <= date <= today + dt.timedelta(days=6)):
            out[s["id"]] = (UNKNOWN, "TomTom zná jen příštích 7 dní", "current")
            continue
        same = [tr for tr in ranges if tr.get("startTime", {}).get("date") == iso]
        if same:
            val = ", ".join(fmt_range(tr["startTime"]["hour"], tr["startTime"].get("minute", 0),
                                      tr["endTime"]["hour"], tr["endTime"].get("minute", 0)) for tr in same)
        else:
            val = CLOSED
        out[s["id"]] = (val, f"TomTom: {poi.get('name', '')}", "current")
    return out


SOURCES = {"web": source_web, "google": source_google, "zivefirmy": source_zivefirmy,
           "facebook_api": source_facebook, "osm": source_osm, "tomtom": source_tomtom}


def collect(cfg, stores, date, sources, fetcher, manual=None, progress=None):
    """Stáhne zvolené zdroje a vrátí {zdroj: {store_id: (hodnota, poznámka, druh)}}."""
    results = {}
    for src in sources:
        if progress:
            progress(src)
        if src.startswith("manual:"):
            results[src.split(":", 1)[1]] = source_manual(stores, date, manual or {}, src.split(":", 1)[1])
        elif src == "web":
            res = {}
            for country, wc in cfg.get("web", {}).items():
                res.update(source_web([s for s in stores if s.get("country") == country], date, fetcher, wc))
            results[src] = res
        else:
            results[src] = SOURCES[src](stores, date, fetcher, cfg)
    return results


# ---------------------------------------------------------------- porovnání
def compare(stores, results):
    """Stavy:
    NESEDÍ             - zdroje, které znají konkrétní den (výjimky/aktuální
                         stav), si odporují, nebo se liší běžná otvírací doba
    katalog bez výjimky - na daný den platí výjimka (např. adventní neděle)
                         a zdroj s jen běžnou dobou ji neuvádí
    OK / jen 1 zdroj / bez dat
    """
    rows = []
    for s in stores:
        vals = {src: res.get(s["id"], (UNKNOWN, "—", "regular")) for src, res in results.items()}
        known = {src: (v, k) for src, (v, _, k) in vals.items() if v is not UNKNOWN}
        dated = {v for v, k in known.values() if k in ("special", "current")}
        has_special = any(k == "special" for _, k in known.values())
        regular = {v for v, k in known.values() if k == "regular"}
        if len(dated) > 1:
            status = "NESEDÍ"
        elif dated and regular - dated:
            status = "katalog bez výjimky" if has_special else "NESEDÍ"
        elif len(regular) > 1:
            status = "NESEDÍ"
        elif len(known) >= 2:
            status = "OK"
        elif len(known) == 1:
            status = "jen 1 zdroj"
        else:
            status = "bez dat"
        rows.append({"store": s, "vals": vals, "status": status})
    return rows


CZ_DAYS = ["pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota", "neděle"]


def print_table(rows, sources, date, all_rows=None):
    all_rows = all_rows or rows
    head = ["Prodejna", *sources, "Stav"]
    data = [[r["store"]["name"], *[(r["vals"][s][0] or "?") for s in sources], r["status"]]
            for r in rows]
    widths = [max(len(str(x)) for x in col) for col in zip(head, *data)]
    line = lambda cells: " | ".join(str(c).ljust(w) for c, w in zip(cells, widths))  # noqa: E731
    print(f"\nOtvírací doba {date.strftime('%d. %m. %Y')} ({CZ_DAYS[date.weekday()]})\n")
    print(line(head))
    print("-+-".join("-" * w for w in widths))
    for d in data:
        print(line(d))
    diffs = [r for r in all_rows if r["status"] == "NESEDÍ"]
    stale = [r for r in all_rows if r["status"] == "katalog bez výjimky"]
    print(f"\nSkutečné rozpory: {len(diffs)} z {len(all_rows)} prodejen")
    if stale:
        print(f"Katalogy bez dnešní výjimky: {len(stale)} "
              f"({', '.join(r['store']['name'] for r in stale)})")
    for r in diffs:
        print(f"\n* {r['store']['name']}")
        for src in sources:
            v, note, _ = r["vals"][src]
            print(f"    {src:10} {v or '?':14} ({note})")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config", default=str(Path(__file__).with_name("stores.json")))
    ap.add_argument("--date", default=dt.date.today().isoformat(), help="YYYY-MM-DD (výchozí dnes)")
    ap.add_argument("--sources", default="web,google,zivefirmy")
    ap.add_argument("--country", help="jen CZ nebo SK")
    ap.add_argument("--only-diff", action="store_true", help="vypsat jen prodejny s rozdílem")
    ap.add_argument("--csv", help="uložit výsledek do CSV")
    ap.add_argument("--json", help="uložit výsledek do JSON")
    ap.add_argument("--cache-dir")
    ap.add_argument("--offline", action="store_true", help="číst jen z cache")
    args = ap.parse_args()

    date = dt.date.fromisoformat(args.date)
    cfg = json.loads(Path(args.config).read_text(encoding="utf-8"))
    stores = [s for s in cfg["stores"] if not args.country or s.get("country") == args.country]
    sources = [s.strip() for s in args.sources.split(",") if s.strip() in SOURCES]
    fetcher = Fetcher(args.cache_dir, args.offline)

    results = collect(cfg, stores, date, sources, fetcher,
                      progress=lambda src: print(f"Načítám zdroj: {src}", file=sys.stderr))

    rows = compare(stores, results)
    shown = [r for r in rows if r["status"] != "OK"] if args.only_diff else rows
    print_table(shown, sources, date, rows)

    if args.csv:
        with open(args.csv, "w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f, delimiter=";")
            w.writerow(["prodejna", "zeme", *sources, *[f"{s}_poznamka" for s in sources], "stav"])
            for r in rows:
                w.writerow([r["store"]["name"], r["store"].get("country", ""),
                            *[r["vals"][s][0] or "" for s in sources],
                            *[r["vals"][s][1] for s in sources], r["status"]])
        print(f"\nCSV uloženo: {args.csv}")
    if args.json:
        Path(args.json).write_text(json.dumps(
            [{"prodejna": r["store"]["name"], "stav": r["status"],
              "zdroje": {s: {"hodnota": r["vals"][s][0], "poznamka": r["vals"][s][1]} for s in sources}}
             for r in rows], ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"JSON uložen: {args.json}")

    sys.exit(1 if any(r["status"] == "NESEDÍ" for r in rows) else 0)


if __name__ == "__main__":
    main()
