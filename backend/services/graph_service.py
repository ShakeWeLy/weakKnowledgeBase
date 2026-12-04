"""Build a graph from indexed entries, taxonomy, tags, and saved relations."""

import json

from sqlalchemy.orm import Session

from repositories import knowledge_repository as repo
from schemas.knowledge import GraphLinkOut, GraphNodeOut, KnowledgeGraphOut


def build_graph(db: Session) -> KnowledgeGraphOut:
    nodes: dict[str, GraphNodeOut] = {}
    links: dict[tuple[str, str, str], GraphLinkOut] = {}
    articles: dict[str, str] = {}

    def add_link(source: str, target: str, kind: str) -> None:
        key = (source, target, kind)
        if key not in links:
            links[key] = GraphLinkOut(source=source, target=target, kind=kind)

    for entry in repo.graph_entries(db):
        article_id = f"article:{entry.id}"
        category_id = f"category:{json.dumps(entry.category, ensure_ascii=False)}"
        if category_id not in nodes:
            nodes[category_id] = GraphNodeOut(
                id=category_id, label=entry.category or "未分类", kind="category", group=category_id
            )

        parent_id = category_id
        if entry.subcategory:
            parent_id = f"subcategory:{json.dumps([entry.category, entry.subcategory], ensure_ascii=False)}"
            if parent_id not in nodes:
                nodes[parent_id] = GraphNodeOut(
                    id=parent_id, label=entry.subcategory, kind="subcategory", group=category_id
                )
                add_link(category_id, parent_id, "contains")

        articles[entry.id] = article_id
        nodes[article_id] = GraphNodeOut(
            id=article_id, label=entry.title, kind="article", group=category_id, entry_id=entry.id
        )
        add_link(parent_id, article_id, "contains")
        for tag in entry.tags:
            tag_id = f"tag:{tag.id}"
            if tag_id not in nodes:
                nodes[tag_id] = GraphNodeOut(id=tag_id, label=tag.name, kind="tag")
            add_link(article_id, tag_id, "tagged")

    for source, target in repo.graph_relations(db):
        if source in articles and target in articles:
            left, right = sorted((articles[source], articles[target]))
            add_link(left, right, "related")

    return KnowledgeGraphOut(nodes=list(nodes.values()), links=list(links.values()))
