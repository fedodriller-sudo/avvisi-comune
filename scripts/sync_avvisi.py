#!/usr/bin/env python3
"""Scarica feed RSS configurati in data/sources.json e aggiorna data/avvisi.json."""

from __future__ import annotations

import hashlib
import json
import re
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, datetime, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "data" / "sources.json"
AVVISI = ROOT / "data" / "avvisi.json"
UA = "avvisi-comune-sync/1.0 (+https://github.com/fedodriller-sudo/avvisi-comune)"


def load_json(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def save_json(path: Path, data: dict[str, Any]) -> None:
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def fetch(url: str, timeout: int = 30) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def strip_html(text: str) -> str:
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def parse_date_iso(value: str | None) -> str | None:
    if not value:
        return None
    value = value.strip()
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value[:10]):
        return value[:10]
    try:
        dt = parsedate_to_datetime(value)
        if dt.tzinfo:
            dt = dt.astimezone().replace(tzinfo=None)
        return dt.date().isoformat()
    except (TypeError, ValueError, OverflowError):
        pass
    for fmt in ("%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M:%S", "%d/%m/%Y"):
        try:
            return datetime.strptime(value[:19], fmt).date().isoformat()
        except ValueError:
            continue
    return None


def local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def iter_rss_items(root: ET.Element) -> list[dict[str, str | None]]:
    items: list[dict[str, str | None]] = []
    for item in root.iter():
        if local(item.tag) != "item":
            continue
        row: dict[str, str | None] = {
            "title": None,
            "link": None,
            "description": None,
            "pubDate": None,
            "guid": None,
        }
        for child in item:
            key = local(child.tag)
            if key in row:
                row[key] = (child.text or "").strip() or None
        if row["title"] or row["link"]:
            items.append(row)
    return items


def iter_atom_entries(root: ET.Element) -> list[dict[str, str | None]]:
    items: list[dict[str, str | None]] = []
    for entry in root.iter():
        if local(entry.tag) != "entry":
            continue
        row: dict[str, str | None] = {
            "title": None,
            "link": None,
            "description": None,
            "pubDate": None,
            "guid": None,
        }
        for child in entry:
            key = local(child.tag)
            if key == "title":
                row["title"] = (child.text or "").strip() or None
            elif key == "summary" or key == "content":
                if not row["description"]:
                    row["description"] = strip_html(child.text or "")
            elif key == "updated" or key == "published":
                row["pubDate"] = (child.text or "").strip() or row["pubDate"]
            elif key == "id":
                row["guid"] = (child.text or "").strip() or None
            elif key == "link" and child.attrib.get("rel") in (None, "", "alternate"):
                href = child.attrib.get("href")
                if href:
                    row["link"] = href
        if row["title"] or row["link"]:
            items.append(row)
    return items


def parse_feed(xml_bytes: bytes) -> list[dict[str, str | None]]:
    root = ET.fromstring(xml_bytes)
    tag = local(root.tag).lower()
    if tag == "rss":
        return iter_rss_items(root)
    if tag == "feed":
        return iter_atom_entries(root)
    return iter_rss_items(root) + iter_atom_entries(root)


def classify_tipo(title: str, desc: str, cfg: dict[str, Any]) -> str:
    blob = f"{title} {desc}".lower()
    best = cfg.get("default_tipo", "altro")
    best_score = 0
    for tipo, words in cfg.get("tipo_keywords", {}).items():
        score = sum(1 for w in words if w.lower() in blob)
        if score > best_score:
            best_score = score
            best = tipo
    return best


def make_id(feed_id: str, link: str | None, guid: str | None, title: str) -> str:
    raw = f"{feed_id}|{link or ''}|{guid or ''}|{title}"
    digest = hashlib.sha256(raw.encode()).hexdigest()[:12]
    return f"sync-{feed_id}-{digest}"


def item_to_avviso(item: dict[str, str | None], feed: dict[str, Any], cfg: dict[str, Any]) -> dict[str, Any]:
    title = strip_html(item.get("title") or "Senza titolo")
    desc = strip_html(item.get("description") or "")
    link = item.get("link")
    day = parse_date_iso(item.get("pubDate"))
    tipo = classify_tipo(title, desc, cfg)
    priorita = "alta" if tipo == "chiusura_strada" else "normale"
    return {
        "id": make_id(feed["id"], link, item.get("guid"), title),
        "tipo": tipo,
        "titolo": title[:300],
        "descrizione": desc[:2000] if desc else None,
        "luogo": None,
        "inizio": day,
        "fine": None,
        "fonte": feed.get("fonte") or feed["id"],
        "link": link,
        "priorita": priorita,
        "origine": "feed",
        "feed_id": feed["id"],
    }


def is_stale(avviso: dict[str, Any], max_days: int) -> bool:
    if avviso.get("origine") != "feed":
        return False
    ref = avviso.get("fine") or avviso.get("inizio")
    if not ref:
        return False
    try:
        d = date.fromisoformat(ref[:10])
    except ValueError:
        return False
    return d < date.today() - timedelta(days=max_days)


def merge_avvisi(
    existing: list[dict[str, Any]], synced: list[dict[str, Any]], max_days: int
) -> list[dict[str, Any]]:
    manual = [a for a in existing if a.get("origine") != "feed"]
    kept_manual_ids = {a["id"] for a in manual}
    out = list(manual)
    seen = set(kept_manual_ids)
    for a in synced:
        if is_stale(a, max_days):
            continue
        if a["id"] in seen:
            continue
        seen.add(a["id"])
        out.append(a)
    def sort_key(x: dict[str, Any]) -> tuple:
        ref = x.get("inizio") or x.get("fine") or ""
        return (0 if x.get("origine") == "feed" else 1, ref, x.get("titolo") or "")
    out.sort(key=sort_key, reverse=True)
    return out


def main() -> int:
    if not SOURCES.exists():
        print(f"Manca {SOURCES}", file=sys.stderr)
        return 1

    cfg = load_json(SOURCES)
    existing_data = load_json(AVVISI) if AVVISI.exists() else {"meta": {}, "avvisi": []}
    existing_avvisi = existing_data.get("avvisi") or []

    synced: list[dict[str, Any]] = []
    errors: list[str] = []

    for feed in cfg.get("feeds") or []:
        if not feed.get("enabled"):
            continue
        url = feed.get("url")
        if not url:
            continue
        try:
            xml = fetch(url)
            items = parse_feed(xml)
            for item in items[:80]:
                synced.append(item_to_avviso(item, feed, cfg))
            print(f"OK {feed['id']}: {len(items)} elementi")
        except (urllib.error.URLError, ET.ParseError, TimeoutError) as e:
            msg = f"ERRORE {feed.get('id', '?')}: {e}"
            print(msg, file=sys.stderr)
            errors.append(msg)

    max_days = int(cfg.get("synced_max_age_days", 120))
    merged = merge_avvisi(existing_avvisi, synced, max_days)

    meta = dict(existing_data.get("meta") or {})
    meta.update(
        {
            "comune": cfg.get("comune") or meta.get("comune"),
            "provincia": cfg.get("provincia") or meta.get("provincia"),
            "aggiornato": date.today().isoformat(),
            "sync_ultimo": datetime.now().strftime("%Y-%m-%dT%H:%M:%SZ"),
            "sync_feed_attivi": sum(1 for f in (cfg.get("feeds") or []) if f.get("enabled")),
            "sync_errori": errors or None,
        }
    )
    if not any(f.get("enabled") for f in (cfg.get("feeds") or [])):
        meta["nota"] = (
            "Nessun feed attivo: imposta enabled:true in data/sources.json oppure aggiungi avvisi a mano."
        )

    out = {"meta": meta, "avvisi": merged}
    save_json(AVVISI, out)
    print(f"Scritti {len(merged)} avvisi ({len(synced)} da feed, {len(merged) - len(synced)} manuali)")
    return 1 if errors and not synced else 0


if __name__ == "__main__":
    raise SystemExit(main())