from dataclasses import dataclass
from datetime import datetime
from typing import Optional


@dataclass
class Event:
    title: str
    description: Optional[str]
    start_date: datetime
    end_date: datetime
    is_all_day: bool
    venue: Optional[str]
    category: Optional[str]
    source_url: str
    source_site: str = "unknown"
    detail_url: Optional[str] = None
