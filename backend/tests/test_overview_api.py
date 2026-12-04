from datetime import date

from internal.db import session_factory
from services.overview_service import build_overview


def test_overview_counts_active_entries_and_uses_creation_days(synced_client, blogs_dir):
    for name, meta in {
        "project.md": "category: Project\ntype: project\ndate: 2026-02-01 13:00:00",
        "category.md": "category: Project\ndate: 2026-02-02",
        "old.md": "category: Engineering\ntype: project\ndate: 2025-01-01",
        "future.md": "date: 2026-02-03",
    }.items():
        (blogs_dir / name).write_text(f"---\n{meta}\n---\nTest entry", encoding="utf-8")
    assert synced_client.post("/api/knowledge/sync").status_code == 200

    with session_factory()() as db:
        overview = build_overview(db, today=date(2026, 2, 2))

    assert overview.total_knowledge == overview.blog_posts == 9
    assert overview.projects == 3
    assert overview.learning_days == 4
    assert (overview.activity.end - overview.activity.start).days == 364
    assert {item.date.isoformat(): item.count for item in overview.activity.days} == {
        "2026-01-02": 1, "2026-02-01": 2, "2026-02-02": 1,
    }
    assert overview.recent_created[0].title == "category"
    assert len(overview.recent_updated) == 5
    assert sum(facet.count for facet in overview.distribution) == 9

    (blogs_dir / "project.md").unlink()
    assert synced_client.post("/api/knowledge/sync").status_code == 200
    response = synced_client.get("/api/knowledge/overview")
    assert response.status_code == 200
    result = response.json()
    assert result["total_knowledge"] == 8 and result["projects"] == 2
    assert all(entry["title"] != "project" for entry in result["recent_created"] + result["recent_updated"])


def test_overview_with_an_empty_index(client):
    response = client.get("/api/knowledge/overview")
    assert response.status_code == 200
    result = response.json()
    assert result["total_knowledge"] == 0
    assert result["activity"]["days"] == result["distribution"] == []
    assert result["recent_created"] == result["recent_updated"] == []
