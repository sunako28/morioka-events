"""
fam-net イベントスクレイパー
https://fam-net.com/eventinfo/

ページ構造:
  <h4> ... "2026年3月開催イベント" ... 年・月のコンテキスト
  <p class="stk-mb_0 is-style-simple_bg-sitecolor_rgba"> 地域 + 日付
  <div class="accordion stk-mt_0">
      <input id="UUID">            ← 一意識別子
      <label><strong>タイトル</strong></label>
      <div class="accordion_content">
          <p> 説明文 </p>
          <table> 時間/会場/料金/問合せ </table>
      </div>
  </div>
  ※ 詳細ページは存在しない。source_url = LIST_URL#UUID
"""
import re
import time
import urllib.parse
from datetime import date, datetime
from typing import Optional
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup, Tag

from logger import get_logger
from models import Event

logger = get_logger(__name__)

LIST_URL = "https://fam-net.com/eventinfo/"
SOURCE_SITE = "fam-net"
REQUEST_INTERVAL = 1.5
JST = ZoneInfo("Asia/Tokyo")


# ──────────────────────────────────────────────
# HTTP
# ──────────────────────────────────────────────

def _get(url: str) -> Optional[BeautifulSoup]:
    try:
        resp = requests.get(
            url, timeout=15,
            headers={"User-Agent": "MoriokaEventsBot/1.0"},
        )
        resp.raise_for_status()
        resp.encoding = resp.apparent_encoding
        return BeautifulSoup(resp.text, "lxml")
    except Exception as e:
        logger.error(f"[fam-net] GET失敗 {url}: {e}")
        return None


# ──────────────────────────────────────────────
# 日付パース
# ──────────────────────────────────────────────

def _to_jst_dt(d: date) -> datetime:
    return datetime(d.year, d.month, d.day, tzinfo=JST)


def _parse_md(text: str, year: int, hint_month: Optional[int] = None) -> Optional[date]:
    """
    「3月1日」「29日」のような M月D日 / D日 をパース。
    D日のみの場合は hint_month を使う。
    """
    m = re.search(r"(\d{1,2})月(\d{1,2})日", text)
    if m:
        try:
            return date(year, int(m.group(1)), int(m.group(2)))
        except ValueError:
            pass
    # 「29日」のみ
    m2 = re.search(r"(\d{1,2})日", text)
    if m2 and hint_month:
        try:
            return date(year, hint_month, int(m2.group(1)))
        except ValueError:
            pass
    return None


def _parse_date_text(
    text: str,
    context_year: int,
    today: date,
) -> Optional[tuple[datetime, datetime]]:
    """
    <p> 内の日付テキストをパースして (start_dt, end_dt) を返す。

    想定パターン:
      "盛岡市11月7日(金)～終了未定"
      "盛岡市～3月20日(金・祝)"
      "盛岡市3月1日(土)～29日(日)までの毎週土日曜、3月20日(金・祝)"
      "盛岡市3月14日(土)・15日(日)"
      "盛岡市4月25日(土)・26日(日)"
    """
    # 地域名プレフィックスを除去（盛岡市, 一戸町, 滝沢市 など）
    text = re.sub(r"^[^\d\s（〜～~・]+\s*", "", text).strip()

    # 終了未定 → start 日付のみ
    if "終了未定" in text or "終了日未定" in text:
        left = text.split("～")[0].split("~")[0].split("〜")[0]
        s = _parse_md(left, context_year)
        if s:
            # end を遠い将来に設定（常時開催扱い）
            far_future = date(today.year + 1, today.month, today.day)
            return _to_jst_dt(s), _to_jst_dt(far_future)
        return None

    # 「～MM月DD日」（end のみ）
    if text.startswith("～") or text.startswith("〜") or text.startswith("~"):
        end_text = text.lstrip("～〜~")
        e = _parse_md(end_text, context_year)
        if e:
            # start は不明なので today を使う
            return _to_jst_dt(today), _to_jst_dt(e)
        return None

    # 最初の日付を start として取得
    first_date_m = re.search(r"(\d{1,2})月(\d{1,2})日", text)
    if not first_date_m:
        return None

    start_month = int(first_date_m.group(1))
    start_day = int(first_date_m.group(2))
    try:
        start = date(context_year, start_month, start_day)
    except ValueError:
        return None

    # 「～」区切りで終了日を探す
    tilde_parts = re.split(r"[～〜~]", text, maxsplit=1)
    if len(tilde_parts) == 2:
        end_text = tilde_parts[1].strip()
        # 「29日」のように日だけの場合は start の月を使う
        e = _parse_md(end_text, context_year, hint_month=start_month)
        if e:
            return _to_jst_dt(start), _to_jst_dt(e)

    # 「・」区切りで複数日（3月14日(土)・15日(日)）→ 最初と最後
    dot_parts = re.split(r"[・]", text)
    if len(dot_parts) >= 2:
        last_text = dot_parts[-1].strip()
        e = _parse_md(last_text, context_year, hint_month=start_month)
        if e and e >= start:
            return _to_jst_dt(start), _to_jst_dt(e)

    # 単日
    return _to_jst_dt(start), _to_jst_dt(start)


# ──────────────────────────────────────────────
# ページパース
# ──────────────────────────────────────────────

def _parse_section_year(h4_text: str, fallback_year: int) -> int:
    """
    "2026年3月開催イベント" → 2026
    "現在開催中のイベント"  → fallback_year (今年)
    """
    m = re.search(r"(\d{4})年", h4_text)
    if m:
        return int(m.group(1))
    return fallback_year


_PRIORITY_KEYWORDS = ["詳しく", "公式", "check"]


def _extract_official_link(content: Tag) -> Optional[str]:
    """
    accordion_content 内から公式外部リンクを取得する。
    優先順位:
      1. テキストに「詳しく」「公式」「check」を含む外部リンク
      2. 上記なければ最初に見つかった外部リンク
    fam-net ドメイン・javascript: は除外。
    """
    priority: Optional[str] = None
    fallback: Optional[str] = None

    for a in content.find_all("a", href=True):
        href: str = a["href"].strip()
        # http/https のみ許可
        if not href.startswith(("http://", "https://")):
            continue
        # fam-net 自身のリンクは除外
        if "fam-net.com" in href:
            continue
        text = a.get_text(strip=True).lower()
        if priority is None and any(kw in text or kw in href.lower() for kw in _PRIORITY_KEYWORDS):
            priority = href
        if fallback is None:
            fallback = href

    return priority or fallback


def _parse_accordion(acc: Tag) -> dict:
    """accordion div からタイトル・説明・会場・UUID・公式リンクを抽出。"""
    # UUID → source_url の suffix
    inp = acc.find("input", class_="accordion_check")
    uid = inp["id"] if inp and inp.get("id") else None

    # タイトル
    label = acc.find("label", class_="accordion_label")
    title = label.get_text(strip=True) if label else None

    content = acc.find("div", class_="accordion_content")
    description = None
    venue = None
    detail_url = None

    if content:
        # 最初の <p> を説明文に（最大500文字）
        p = content.find("p")
        if p:
            raw = p.get_text(" ", strip=True)
            description = raw[:500] if raw else None

        # テーブルから会場を探す
        for row in content.find_all("tr"):
            cells = row.find_all("td")
            if len(cells) >= 2:
                label_txt = cells[0].get_text(strip=True)
                value_txt = cells[1].get_text(" ", strip=True)
                if any(kw in label_txt for kw in ["会場", "場所"]):
                    venue = value_txt[:200]
                    break

        # 公式外部リンクを取得
        detail_url = _extract_official_link(content)

    return {"uid": uid, "title": title, "description": description, "venue": venue, "detail_url": detail_url}


def _parse_page(soup: BeautifulSoup, today: date) -> list[dict]:
    """
    ページ全体を走査してイベントリストを返す。
    各要素: {uid, title, description, venue, date_text, context_year}
    """
    section = soup.find("section", class_="entry-content")
    if section is None:
        # entry-content が見つからない場合は article 全体にフォールバック
        section = soup.find("article") or soup.body
    if section is None:
        return []

    children = [el for el in section.children if hasattr(el, "name") and el.name]
    result = []
    context_year = today.year
    pending_date_text: Optional[str] = None

    for el in children:
        # セクションヘッダー → 年コンテキストを更新
        if el.name == "h4":
            context_year = _parse_section_year(el.get_text(strip=True), today.year)
            continue

        # <p class="stk-mb_0 is-style-simple_bg-sitecolor_rgba"> → 日付テキスト
        if el.name == "p" and "is-style-simple_bg-sitecolor_rgba" in el.get("class", []):
            pending_date_text = el.get_text(strip=True)
            continue

        # <div class="accordion"> → イベント本体
        if el.name == "div" and "accordion" in el.get("class", []):
            parsed = _parse_accordion(el)
            parsed["date_text"] = pending_date_text
            parsed["context_year"] = context_year
            result.append(parsed)
            pending_date_text = None
            continue

    return result


# ──────────────────────────────────────────────
# メインエントリポイント
# ──────────────────────────────────────────────

def scrape(today: date, cutoff: date) -> tuple[list[Event], int, int]:
    """
    fam-net からイベントを取得する。

    Returns:
        (events, skipped_no_date, skipped_out_of_range)
    """
    logger.info(f"[fam-net] 一覧ページ取得: {LIST_URL}")
    soup = _get(LIST_URL)
    if soup is None:
        return [], 0, 0
    time.sleep(REQUEST_INTERVAL)

    raw_events = _parse_page(soup, today)
    logger.info(f"[fam-net] {len(raw_events)} 件のイベントブロックを検出")

    events: list[Event] = []
    skipped_no_date = 0
    skipped_out_of_range = 0

    for raw in raw_events:
        date_text = raw.get("date_text") or ""
        context_year = raw.get("context_year", today.year)

        date_range = _parse_date_text(date_text, context_year, today)
        if date_range is None:
            skipped_no_date += 1
            logger.warning(
                f"[fam-net] 日付不明スキップ: {raw.get('title')!r} / date_text={date_text!r}"
            )
            continue

        start_dt, end_dt = date_range
        start_d = start_dt.date()
        end_d = end_dt.date()

        if not (end_d >= today and start_d <= cutoff):
            skipped_out_of_range += 1
            logger.info(
                f"[fam-net] 期間外スキップ: {raw.get('title')!r} ({start_d} 〜 {end_d})"
            )
            continue

        uid = raw.get("uid") or ""
        source_url = f"{LIST_URL}#{uid}" if uid else LIST_URL
        title = raw.get("title") or source_url

        detail_url = raw.get("detail_url")
        events.append(Event(
            title=title,
            description=raw.get("description"),
            start_date=start_dt,
            end_date=end_dt,
            is_all_day=True,
            venue=raw.get("venue"),
            category=None,
            source_url=source_url,
            source_site=SOURCE_SITE,
            detail_url=detail_url,
        ))
        logger.info(
            f"[fam-net] 取得成功: {title!r} ({start_d} 〜 {end_d})"
            + (f" detail_url={detail_url}" if detail_url else "")
        )

    logger.info(
        f"[fam-net] スクレイピング完了:\n"
        f"  イベントブロック  : {len(raw_events)} 件\n"
        f"  日付不明スキップ  : {skipped_no_date} 件\n"
        f"  期間外除外        : {skipped_out_of_range} 件\n"
        f"  保存対象          : {len(events)} 件"
    )
    return events, skipped_no_date, skipped_out_of_range
