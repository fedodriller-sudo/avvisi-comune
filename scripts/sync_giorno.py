#!/usr/bin/env python3
"""Notizie ed eventi del giorno (Bolzano) da RSS → data/giorno.json."""

from __future__ import annotations

import html
import json
import re
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, datetime
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "data" / "sources.json"
GIORNO = ROOT / "data" / "giorno.json"
UA = "avvisi-comune-giorno/1.0"


def load_json(path: Path) -> dict[str, Any]:
    if not path.exists():
        return {}
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def save_json(path: Path, data: dict[str, Any]) -> None:
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=35) as resp:
        return resp.read()


def local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def strip_html(text: str) -> str:
    text = re.sub(r"<[^>]+>", " ", text or "")
    return re.sub(r"\s+", " ", text).strip()


def pub_to_date(pub: str | None) -> str | None:
    if not pub:
        return None
    try:
        dt = parsedate_to_datetime(pub)
        if dt.tzinfo:
            dt = dt.astimezone().replace(tzinfo=None)
        return dt.date().isoformat()
    except (TypeError, ValueError, OverflowError):
        return None


def first_img(html: str) -> str | None:
    m = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', html or "", re.I)
    return m.group(1) if m else None


def parse_rss_items(xml_bytes: bytes) -> list[dict[str, Any]]:
    root = ET.fromstring(xml_bytes)
    channel = root.find("channel")
    if channel is None:
        return []
    items: list[dict[str, Any]] = []
    for item in channel.findall("item"):
        title = html.unescape(strip_html(item.findtext("title") or ""))
        link = (item.findtext("link") or "").strip() or None
        desc = html.unescape(strip_html(item.findtext("description") or ""))
        content = ""
        for child in item:
            if local(child.tag) == "encoded":
                content = child.text or ""
                break
        pub = item.findtext("pubDate")
        image = None
        enc = item.find("enclosure")
        if enc is not None and enc.attrib.get("url"):
            image = enc.attrib["url"]
        if not image:
            image = first_img(content) or first_img(item.findtext("description") or "")
        items.append(
            {
                "titolo": title,
                "link": link,
                "sommario": desc[:500] if desc else None,
                "data": pub_to_date(pub),
                "immagine": image,
                "pub": pub,
            }
        )
    return items


def matches_keywords(text: str, keywords: list[str]) -> bool:
    if not keywords:
        return True
    blob = text.lower()
    return any(k.lower() in blob for k in keywords)


def sync_notizie(cfg: dict[str, Any]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    for feed in cfg.get("notizie_feeds") or []:
        if not feed.get("enabled"):
            continue
        url = feed.get("url")
        if not url:
            continue
        try:
            items = parse_rss_items(fetch(url))
        except (urllib.error.URLError, ET.ParseError) as e:
            print(f"notizie {feed.get('id')}: {e}", file=sys.stderr)
            continue
        keywords = feed.get("filter_keywords") or []
        fonte = feed.get("fonte") or feed.get("id", "RSS")
        for i, it in enumerate(items):
            if not it.get("data"):
                continue
            blob = f"{it['titolo']} {it.get('sommario') or ''}"
            if not matches_keywords(blob, keywords):
                continue
            key = (it.get("link") or it["titolo"]).lower()
            if key in seen:
                continue
            seen.add(key)
            out.append(
                {
                    "id": f"news-{feed.get('id', 'rss')}-{i}",
                    "data": it["data"],
                    "titolo": it["titolo"][:300],
                    "sommario": it.get("sommario"),
                    "immagine": it.get("immagine"),
                    "link": it.get("link"),
                    "fonte": fonte,
                }
            )
    out.sort(key=lambda x: (x["data"], x["titolo"]), reverse=True)
    return out[:200]


def main() -> int:
    cfg = load_json(SOURCES)
    prev = load_json(GIORNO)
    eventi = prev.get("eventi") or []
    if cfg.get("eventi_manuali"):
        eventi = cfg["eventi_manuali"] + [
            e for e in eventi if e.get("origine") != "config"
        ]

    notizie = sync_notizie(cfg)
    meta = {
        "zona": cfg.get("comune") or prev.get("meta", {}).get("zona") or "Bolzano / Bozen",
        "aggiornato": date.today().isoformat(),
        "notizie_count": len(notizie),
    }
    save_json(GIORNO, {"meta": meta, "notizie": notizie, "eventi": eventi})
    print(f"giorno.json: {len(notizie)} notizie, {len(eventi)} eventi")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())