"""Statistics for the knowledge homepage, computed from the active blog index."""

from __future__ import annotations

from collections import Counter
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from repositories.knowledge_repository import overview_entries
from schemas.knowledge import (
    FacetValue,
    KnowledgeActivityDayOut,
    KnowledgeActivityOut,
    KnowledgeOverviewOut,
    OverviewEntryOut,
)

LOCAL_TZ = ZoneInfo("Asia/Shanghai")
RECENT_LIMIT = 5


def build_overview(db: Session, today: date | None = None) -> KnowledgeOverviewOut:
    today = today or datetime.now(LOCAL_TZ).date()
    start = today - timedelta(days=364)
    entries = overview_entries(db)
    categories = Counter(entry.category for entry in entries)
    created_entries = [
        entry for entry in entries if entry.source_created_at and entry.source_created_at.date() <= today
    ]
    created_days = Counter(entry.source_created_at.date() for entry in created_entries)
    recent_created = sorted(created_entries, key=lambda entry: (entry.source_created_at, entry.id), reverse=True)
    recent_updated = sorted(
        (entry for entry in entries if entry.source_updated_at),
        key=lambda entry: (entry.source_updated_at, entry.id),
        reverse=True,
    )
    return KnowledgeOverviewOut(
        total_knowledge=len(entries),
        blog_posts=len(entries),  # The current index imports Markdown entries from blogs/.
        projects=sum(entry.entry_type == "project" or (entry.category or "").casefold() == "project" for entry in entries),
        learning_days=len(created_days),
        activity=KnowledgeActivityOut(
            start=start,
            end=today,
            days=[
                KnowledgeActivityDayOut(date=day, count=count)
                for day, count in sorted(created_days.items())
                if day >= start
            ],
        ),
        distribution=[
            FacetValue(value=category, count=count)
            for category, count in sorted(categories.items(), key=lambda row: (-row[1], row[0] is None, row[0] or ""))
        ],
        recent_created=[
            OverviewEntryOut(id=entry.id, title=entry.title, category=entry.category, date=entry.source_created_at.date())
            for entry in recent_created[:RECENT_LIMIT]
        ],
        recent_updated=[
            OverviewEntryOut(
                id=entry.id, title=entry.title, category=entry.category,
                date=entry.source_updated_at.replace(tzinfo=timezone.utc).astimezone(LOCAL_TZ).date(),
            )
            for entry in recent_updated[:RECENT_LIMIT]
        ],
    )
