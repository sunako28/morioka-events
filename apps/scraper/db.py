import os
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from supabase import create_client, Client

from logger import get_logger

if TYPE_CHECKING:
    from models import Event

logger = get_logger(__name__)


def get_client() -> Client:
    url = os.environ["SUPABASE_URL"]
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    return create_client(url, key)


def upsert_events(events: "list[Event]") -> tuple[int, int]:
    """
    イベントをupsertする。
    Returns: (upserted_count, error_count)
    """
    client = get_client()
    upserted = 0
    errors = 0

    for event in events:
        try:
            now = datetime.now(timezone.utc).isoformat()
            row = {
                "title": event.title,
                "description": event.description,
                "start_date": event.start_date.isoformat(),
                "end_date": event.end_date.isoformat(),
                "is_all_day": event.is_all_day,
                "venue": event.venue,
                "category": event.category,
                "source_url": event.source_url,
                "source_site": event.source_site,
                "detail_url": event.detail_url,
                "scraped_at": now,
            }
            client.table("events").upsert(
                row, on_conflict="source_url"
            ).execute()
            upserted += 1
            logger.info(f"upsert成功: {event.title}")
        except Exception as e:
            errors += 1
            logger.error(f"upsert失敗 [{event.source_url}]: {e}")

    return upserted, errors
