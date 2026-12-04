#!/usr/bin/env python3
"""Create a blank blogs/*.md with YAML frontmatter.

Examples:
  py scripts/new_blog.py torch模型构建汇总 -c Engineering -s PyTorch -t dl,python
  py scripts/new_blog.py 模型构建日志 --slug torch模型构建汇总 -c Engineering -s PyTorch -t dl,python
  py scripts/new_blog.py DETR汇总 -c "AI & ML" -s CV -t cv,detr --asset
"""

from __future__ import annotations

import argparse
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_BLOGS_DIR = ROOT / "blogs"

CATEGORIES = (
    "AI & ML",
    "Medical AI",
    "Engineering",
    "Research",
    "Project",
    "Personal",
)


def chinese_date(dt: datetime) -> str:
    return f"{dt.year}年{dt.month}月{dt.day}日"


def parse_tags(raw: str | None) -> list[str]:
    if not raw:
        return []
    tags: list[str] = []
    for part in raw.replace("，", ",").replace("、", ",").split(","):
        name = part.strip()
        if name and name not in tags:
            tags.append(name)
    return tags


def render_frontmatter(
    *,
    title: str,
    date: datetime,
    category: str,
    subcategory: str | None,
    tags: list[str],
) -> str:
    lines = [
        "---",
        f"title: {title}",
        f"date: {date.strftime('%Y-%m-%d %H:%M:%S')}",
        f"category: {category}",
    ]
    if subcategory:
        lines.append(f"subcategory: {subcategory}")
    lines.append("tags:")
    if tags:
        lines.extend(f"  - {tag}" for tag in tags)
    else:
        lines.append("  []")
    lines.extend(["---", "", ""])
    return "\n".join(lines)


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Create a blank blog markdown with frontmatter under blogs/.",
    )
    p.add_argument(
        "name",
        help="Default slug (and title stem). Filename becomes: 年月日-<slug>.md",
    )
    p.add_argument(
        "--slug",
        help="Override filename slug (default: name).",
    )
    p.add_argument(
        "--title",
        help="Title stem after the Chinese date (default: name). "
        "Stored as: '<年月日> <title>'.",
    )
    p.add_argument(
        "-c",
        "--category",
        default="Engineering",
        choices=CATEGORIES,
        help="Frontmatter category (default: Engineering).",
    )
    p.add_argument(
        "-s",
        "--subcategory",
        default=None,
        help="Frontmatter subcategory, e.g. PyTorch / Deploy / CV.",
    )
    p.add_argument(
        "-t",
        "--tags",
        default="",
        help="Comma-separated tags, e.g. dl,python.",
    )
    p.add_argument(
        "--date",
        default=None,
        help="Override timestamp, e.g. '2026-10-01 13:34:51' or '2026-10-01'.",
    )
    p.add_argument(
        "--dir",
        type=Path,
        default=DEFAULT_BLOGS_DIR,
        help=f"Output directory (default: {DEFAULT_BLOGS_DIR}).",
    )
    p.add_argument(
        "--asset",
        action="store_true",
        help="Also create a same-named asset folder next to the md.",
    )
    p.add_argument(
        "-f",
        "--force",
        action="store_true",
        help="Overwrite existing markdown file.",
    )
    return p


def parse_date(raw: str | None) -> datetime:
    if not raw:
        return datetime.now().replace(microsecond=0)
    text = raw.strip()
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d"):
        try:
            return datetime.strptime(text, fmt)
        except ValueError:
            continue
    raise SystemExit(f"invalid --date: {raw!r} (use YYYY-MM-DD[ HH:MM[:SS]])")


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    dt = parse_date(args.date)
    slug = (args.slug or args.name).strip()
    title_stem = (args.title or args.name).strip()
    if not slug:
        raise SystemExit("slug cannot be empty")
    if any(ch in slug for ch in r'\/:*?"<>|'):
        raise SystemExit(f"slug contains illegal path characters: {slug!r}")

    day = chinese_date(dt)
    filename = f"{day}-{slug}.md"
    out_dir = args.dir.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / filename

    if path.exists() and not args.force:
        raise SystemExit(f"already exists: {path} (use --force to overwrite)")

    body = render_frontmatter(
        title=f"{day} {title_stem}",
        date=dt,
        category=args.category,
        subcategory=args.subcategory,
        tags=parse_tags(args.tags),
    )
    path.write_text(body, encoding="utf-8")
    print(path)

    if args.asset:
        asset_dir = out_dir / f"{day}-{slug}"
        asset_dir.mkdir(parents=True, exist_ok=True)
        print(asset_dir)

    return 0


if __name__ == "__main__":
    sys.exit(main())
