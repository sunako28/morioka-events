import sys
from dotenv import load_dotenv

load_dotenv()

from scraper import scrape_events
from db import upsert_events
from logger import get_logger

logger = get_logger(__name__)


def main() -> None:
    logger.info("=== スクレイピング開始 ===")

    events = scrape_events(limit=10)
    if not events:
        logger.warning("取得イベントが0件でした")
        sys.exit(0)

    logger.info("--- 取得データサンプル（最大3件）---")
    for event in events[:3]:
        logger.info(
            f"  タイトル : {event.title}\n"
            f"  開始日   : {event.start_date.date()}\n"
            f"  終了日   : {event.end_date.date()}\n"
            f"  会場     : {event.venue}\n"
            f"  カテゴリ : {event.category}\n"
            f"  URL      : {event.source_url}\n"
            f"  説明(冒頭): {(event.description or '')[:80]}"
        )

    upserted, errors = upsert_events(events)
    logger.info(f"=== 完了: upsert={upserted}件, エラー={errors}件 ===")

    if errors > 0 and upserted == 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
