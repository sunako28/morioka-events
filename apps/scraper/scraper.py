import calendar as cal_module
import os
import re
import sys
import time
import urllib.parse
from datetime import datetime, date
from typing import Optional
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup

import fam_net
from logger import get_logger
from models import Event

# 後方互換: db.py が `from scraper import Event` している場合のため再エクスポート
__all__ = ["Event", "scrape_events"]

logger = get_logger(__name__)

# GitHub Actions 上では CI=true が自動でセットされる
_CI = os.environ.get("CI") == "true"


def _gha_group(name: str) -> None:
    """GitHub Actions のロググループを開く（ローカル実行では何もしない）。"""
    if _CI:
        sys.stdout.flush()
        print(f"::group::{name}", flush=True)


def _gha_endgroup() -> None:
    """GitHub Actions のロググループを閉じる（ローカル実行では何もしない）。"""
    if _CI:
        sys.stdout.flush()
        print("::endgroup::", flush=True)

BASE_URL = "https://www.city.morioka.iwate.jp"
JST = ZoneInfo("Asia/Tokyo")
REQUEST_INTERVAL = 1.5  # 秒

# スクレイピング対象のカテゴリページ（カテゴリ名, URL）
CATEGORY_PAGES = [
    ("催し",           f"{BASE_URL}/event/event/index.html"),
    ("観光・祭り",     f"{BASE_URL}/event/kanko/index.html"),
    ("歴史・文化・芸術", f"{BASE_URL}/event/bunka/index.html"),
    ("講座・講演会",   f"{BASE_URL}/event/koza/index.html"),
    ("スポーツ",       f"{BASE_URL}/event/sports/index.html"),
    ("体験学習",       f"{BASE_URL}/event/taiken/index.html"),
    ("赤ちゃん・子ども", f"{BASE_URL}/event/kosodate/index.html"),
    ("健康・福祉",     f"{BASE_URL}/event/fukushi/index.html"),
    ("相談",           f"{BASE_URL}/event/soudan/index.html"),
    ("行政・議会",     f"{BASE_URL}/event/gyosei/index.html"),
]

# 元号 → 開始西暦年
ERA_MAP = {
    "令和": 2019,
    "平成": 1989,
    "昭和": 1926,
}


def _add_months(d: date, months: int) -> date:
    """
    日付に月数を加算する。月末をまたぐ場合はその月の末日に丸める。
    例: 1月31日 + 2ヶ月 → 3月31日
    """
    month = d.month + months
    year = d.year + (month - 1) // 12
    month = (month - 1) % 12 + 1
    day = min(d.day, cal_module.monthrange(year, month)[1])
    return date(year, month, day)


def _get(url: str) -> Optional[BeautifulSoup]:
    try:
        resp = requests.get(url, timeout=15, headers={"User-Agent": "MoriokaEventsBot/1.0"})
        resp.raise_for_status()
        resp.encoding = resp.apparent_encoding
        return BeautifulSoup(resp.text, "lxml")
    except Exception as e:
        logger.error(f"GET失敗 {url}: {e}")
        return None


def _parse_date(text: str) -> Optional[date]:
    """
    西暦「2025年4月1日」または元号「令和7年4月1日」形式をパース。
    """
    # 西暦
    m = re.search(r"(\d{4})年(\d{1,2})月(\d{1,2})日", text)
    if m:
        try:
            return date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        except ValueError:
            pass

    # 元号（令和/平成/昭和）
    m = re.search(r"(令和|平成|昭和)(\d{1,2})年(\d{1,2})月(\d{1,2})日", text)
    if m:
        era_start = ERA_MAP.get(m.group(1), 2019)
        year = era_start + int(m.group(2)) - 1
        try:
            return date(year, int(m.group(3)), int(m.group(4)))
        except ValueError:
            pass

    return None


def _to_jst_datetime(d: date) -> datetime:
    return datetime(d.year, d.month, d.day, tzinfo=JST)


def _parse_date_range(text: str) -> Optional[tuple[datetime, datetime]]:
    """
    例:
      「令和8年3月3日（火曜日）から令和8年3月11日（水曜日）まで」
      「2025年4月1日～4月30日」
      「令和7年4月1日」
    """
    # 「から...まで」パターン
    m = re.search(
        r"((?:令和|平成|昭和)?\d{1,4}年\d{1,2}月\d{1,2}日).{0,10}?から.{0,5}?((?:令和|平成|昭和)?\d{1,4}年\d{1,2}月\d{1,2}日)",
        text,
    )
    if m:
        start_d = _parse_date(m.group(1))
        end_d = _parse_date(m.group(2))
        if start_d and end_d:
            return _to_jst_datetime(start_d), _to_jst_datetime(end_d)

    # 「～/〜/~」パターン
    parts = re.split(r"[～~〜]", text)
    start_d = _parse_date(parts[0])
    if start_d is None:
        return None

    if len(parts) >= 2 and parts[1].strip():
        end_d = _parse_date(parts[1])
        if end_d is None:
            end_d = start_d
    else:
        end_d = start_d

    return _to_jst_datetime(start_d), _to_jst_datetime(end_d)


def _collect_event_links(category_url: str) -> list[str]:
    """
    カテゴリページからイベント詳細ページのURLを収集する。
    イベントリンクは /event/*/数字.html の形式。
    """
    soup = _get(category_url)
    if soup is None:
        return []

    seen: set[str] = set()
    links: list[str] = []

    for a in soup.find_all("a", href=True):
        href = a["href"]
        # イベント詳細ページ: /event/カテゴリ/数字.html の形式のみ対象
        if not re.search(r"/event/[^/]+/\d+\.html$", href) and \
           not re.search(r"/event/[^/]+/\d+\.html$", urllib.parse.urljoin(category_url, href)):
            continue
        # 絶対URL化
        if href.startswith("http"):
            full_url = href
        elif href.startswith("/"):
            full_url = BASE_URL + href
        else:
            # 相対パス（../../event/event/1055538.html 等）
            full_url = urllib.parse.urljoin(category_url, href)

        # 盛岡市ドメイン以外は除外
        if not full_url.startswith(BASE_URL):
            continue
        if full_url in seen:
            continue
        seen.add(full_url)
        links.append(full_url)

    return links


def _scrape_detail(url: str) -> Optional[dict]:
    soup = _get(url)
    if soup is None:
        return None

    # タイトル: h1 を優先
    title_el = soup.find("h1")
    title = title_el.get_text(strip=True) if title_el else None

    date_range = None
    venue = None
    description_parts = []

    # dl/dt/dd 形式（盛岡市公式サイトの標準フォーマット）
    for dl in soup.find_all("dl"):
        dts = dl.find_all("dt")
        dds = dl.find_all("dd")
        for dt, dd in zip(dts, dds):
            label = dt.get_text(strip=True)
            value = dd.get_text(" ", strip=True)
            if any(kw in label for kw in ["開催期間", "開催日", "日時", "期間", "日程"]):
                if date_range is None:
                    date_range = _parse_date_range(value)
            elif any(kw in label for kw in ["開催場所", "場所", "会場"]):
                if venue is None:
                    venue = value
            elif any(kw in label for kw in ["内容", "説明", "概要"]):
                description_parts.append(value)

    if date_range is None:
        logger.warning(f"日付取得失敗のためスキップ: {url}")
        return None

    # 説明文：冒頭500文字のみ（全文転載禁止）
    raw_description = " ".join(description_parts)
    description = raw_description[:500] if raw_description else None

    return {
        "title": title,
        "description": description,
        "start_date": date_range[0],
        "end_date": date_range[1],
        "venue": venue,
    }


def _scrape_morioka_city(today: date, cutoff: date) -> tuple[list[Event], int, int]:
    """
    盛岡市公式サイトからイベントを取得する。

    Returns:
        (events, skipped_no_date, skipped_out_of_range)
    """
    events: list[Event] = []
    seen_urls: set[str] = set()
    total_fetched = 0
    skipped_no_date = 0
    skipped_out_of_range = 0

    for category_name, category_url in CATEGORY_PAGES:
        logger.info(f"[盛岡市] カテゴリページ取得: [{category_name}] {category_url}")
        detail_urls = _collect_event_links(category_url)
        logger.info(f"[盛岡市]   → {len(detail_urls)} 件のリンクを取得")
        time.sleep(REQUEST_INTERVAL)

        for url in detail_urls:
            if url in seen_urls:
                continue
            seen_urls.add(url)
            total_fetched += 1

            logger.info(f"[盛岡市]   詳細取得: {url}")
            detail = _scrape_detail(url)
            time.sleep(REQUEST_INTERVAL)

            if detail is None:
                skipped_no_date += 1
                continue

            start_d = detail["start_date"].date()
            end_d = detail["end_date"].date()

            if not (end_d >= today and start_d <= cutoff):
                skipped_out_of_range += 1
                logger.info(
                    f"[盛岡市]   スキップ（期間外）: {detail.get('title') or url}"
                    f" ({start_d} 〜 {end_d})"
                )
                continue

            title = detail.get("title") or url
            events.append(Event(
                title=title,
                description=detail["description"],
                start_date=detail["start_date"],
                end_date=detail["end_date"],
                is_all_day=True,
                venue=detail["venue"],
                category=category_name,
                source_url=url,
                source_site="盛岡市公式",
            ))
            logger.info(f"[盛岡市]   取得成功: {title} ({start_d} 〜 {end_d})")

    logger.info(
        f"[盛岡市] スクレイピング完了:\n"
        f"  総取得件数        : {total_fetched} 件\n"
        f"  日付不明・取得失敗: {skipped_no_date} 件\n"
        f"  期間外で除外      : {skipped_out_of_range} 件\n"
        f"  最終保存対象      : {len(events)} 件"
    )
    return events, skipped_no_date, skipped_out_of_range


def scrape_events() -> list[Event]:
    """
    全ソースからイベントをスクレイピングし、
    今日〜2ヶ月先の範囲内のものだけを返す。
    source_url で重複除去を行う。
    """
    today = datetime.now(JST).date()
    cutoff = _add_months(today, 2)

    logger.info(f"=== スクレイピング開始: 対象期間 {today} 〜 {cutoff} ===")

    all_events: list[Event] = []
    seen_urls: set[str] = set()

    # ── ソース別サマリー集計用 ──────────────────────
    # { source_name: {fetched, no_date, out_of_range, saved} }
    summary: dict[str, dict[str, int]] = {}

    def _merge(source: str, events: list[Event], no_date: int, out_of_range: int) -> None:
        saved = 0
        for ev in events:
            if ev.source_url not in seen_urls:
                seen_urls.add(ev.source_url)
                all_events.append(ev)
                saved += 1
        summary[source] = {
            "no_date":      no_date,
            "out_of_range": out_of_range,
            "saved":        saved,
            "dup_skipped":  len(events) - saved,
        }

    # ── 盛岡市公式 ──────────────────────────────────
    _gha_group("盛岡市公式 詳細ログ")
    try:
        morioka_events, nd, oor = _scrape_morioka_city(today, cutoff)
        _merge("盛岡市公式", morioka_events, nd, oor)
    except Exception as e:
        logger.error(f"[盛岡市] スクレイピング中に予期しないエラー: {e}")
        summary["盛岡市公式"] = {"no_date": 0, "out_of_range": 0, "saved": 0, "dup_skipped": 0}
    finally:
        _gha_endgroup()

    # ── fam-net ─────────────────────────────────────
    _gha_group("fam-net 詳細ログ")
    try:
        fam_events, nd, oor = fam_net.scrape(today, cutoff)
        _merge("fam-net", fam_events, nd, oor)
    except Exception as e:
        logger.error(f"[fam-net] スクレイピング中に予期しないエラー: {e}")
        summary["fam-net"] = {"no_date": 0, "out_of_range": 0, "saved": 0, "dup_skipped": 0}
    finally:
        _gha_endgroup()

    # ── 集計ログ（グループ外 → Actions で常時表示） ──
    logger.info(f"=== 全ソース集計 (対象期間: {today} 〜 {cutoff}) ===")
    total_saved = 0
    for source, s in summary.items():
        dup_part = f"  | 重複除外: {s['dup_skipped']} 件" if s["dup_skipped"] else ""
        logger.info(
            f"  [{source}]"
            f"  保存対象: {s['saved']} 件"
            f"  | 日付不明: {s['no_date']} 件"
            f"  | 期間外: {s['out_of_range']} 件"
            + dup_part
        )
        total_saved += s["saved"]
    logger.info(f"  [合計] 保存対象: {total_saved} 件")

    return all_events
