"""Request/response schemas for the knowledge API (JSON keys are camelCase-free snake_case, same as photo-show)."""

from __future__ import annotations

from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

EntryTypeName = Literal[
    "concept",
    "technical_note",
    "paper",
    "tutorial",
    "experiment",
    "project",
    "post",
    "reflection",
    "resource",
]
SortKey = Literal["relevance", "source_created_at", "source_updated_at", "title"]
SortOrder = Literal["asc", "desc"]


class EntryListParams(BaseModel):
    """Validated filter/sort/page parameters shared by the list and facet endpoints."""

    q: str | None = None
    category: str | None = None
    subcategory: str | None = None
    entry_type: str | None = None
    tags: list[str] = Field(default_factory=list)
    sort: SortKey | None = None
    order: SortOrder = "desc"
    page: int = Field(1, ge=1)
    page_size: int = Field(20, ge=1, le=100)


class EntryBriefOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    title: str
    summary: str
    category: str | None
    subcategory: str | None
    entry_type: str = Field(alias="type")
    tags: list[str]


class EntrySummaryOut(EntryBriefOut):
    source_path: str
    source_created_at: datetime | None
    source_updated_at: datetime | None
    snippet: str | None = None


class EntryPageOut(BaseModel):
    items: list[EntrySummaryOut]
    total: int
    page: int
    page_size: int


class QuestionIn(BaseModel):
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    session_id: UUID | None = None


class QuestionSessionOut(BaseModel):
    session_id: UUID


class AnswerSourceOut(BaseModel):
    entry_id: str
    title: str
    excerpt: str


class AnswerOut(BaseModel):
    status: Literal["answered", "no_matches", "model_unavailable"]
    answer: str
    sources: list[AnswerSourceOut]


class GraphNodeOut(BaseModel):
    id: str
    label: str
    kind: Literal["article", "category", "subcategory", "tag"]
    group: str | None = None
    entry_id: str | None = None


class GraphLinkOut(BaseModel):
    source: str
    target: str
    kind: Literal["contains", "tagged", "related"]


class KnowledgeGraphOut(BaseModel):
    nodes: list[GraphNodeOut]
    links: list[GraphLinkOut]


class RelatedEntryOut(BaseModel):
    relation_id: str
    entry: EntryBriefOut


class RecommendationOut(BaseModel):
    entry: EntryBriefOut
    shared_tag_count: int


class EntryDetailOut(EntryBriefOut):
    model_config = ConfigDict(populate_by_name=True)

    content: str
    source_path: str
    source_created_at: datetime | None
    source_updated_at: datetime | None
    relations: list[RelatedEntryOut]
    recommendations: list[RecommendationOut]


class RelationCreate(BaseModel):
    target_id: str = Field(min_length=1, max_length=36)


class RelationOut(BaseModel):
    relation_id: str
    source_id: str
    target_id: str
    created_at: datetime


class FacetValue(BaseModel):
    value: str | None
    count: int


class OverviewEntryOut(BaseModel):
    id: str
    title: str
    category: str | None
    date: date


class KnowledgeActivityDayOut(BaseModel):
    date: date
    count: int


class KnowledgeActivityOut(BaseModel):
    start: date
    end: date
    days: list[KnowledgeActivityDayOut]


class KnowledgeOverviewOut(BaseModel):
    total_knowledge: int
    blog_posts: int
    projects: int
    learning_days: int
    activity: KnowledgeActivityOut
    distribution: list[FacetValue]
    recent_created: list[OverviewEntryOut]
    recent_updated: list[OverviewEntryOut]


class SubcategoryFacet(BaseModel):
    category: str | None
    value: str | None
    count: int


class FacetsOut(BaseModel):
    categories: list[FacetValue]
    subcategories: list[SubcategoryFacet]
    types: list[FacetValue]
    tags: list[FacetValue]


class SyncResultOut(BaseModel):
    added: int
    updated: int
    unchanged: int
    removed: int
