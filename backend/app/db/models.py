"""Schema shared by the FastAPI server and the isolated browser demonstration."""

import os
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    UniqueConstraint,
    create_engine,
    event,
)


def now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


storage = Path(os.getenv("STORAGE_DIR", "storage"))
storage.mkdir(parents=True, exist_ok=True)
url = os.getenv("DATABASE_URL", "sqlite:///" + str(storage / "eduable.sqlite"))
engine = create_engine(
    url, connect_args={"check_same_thread": False} if url.startswith("sqlite") else {}
)
if url.startswith("sqlite"):

    @event.listens_for(engine, "connect")
    def enforce_constraints(conn, _):
        conn.execute("PRAGMA foreign_keys=ON")


meta = MetaData()


def table(name, *cols):
    return Table(name, meta, Column("id", Integer, primary_key=True), *cols)


def ref(name, target, nullable=False):
    return Column(name, Integer, ForeignKey(target + ".id"), nullable=nullable)


def field(name, dtype=String, default=None, nullable=False):
    return Column(name, dtype, default=default, nullable=nullable)


schools = table(
    "schools",
    field("name"),
    field("retention_days", Integer, 365),
    field("policy_version", Integer, 1),
)
classes = table("classes", ref("school_id", "schools"), field("name"))
users = table(
    "users",
    field("role"),
    ref("school_id", "schools"),
    ref("class_id", "classes", True),
    field("full_name"),
    Column("email", String, unique=True, nullable=False),
    field("password_hash"),
    field("created_at", DateTime, now),
)
assignments = table(
    "teaching_assignments",
    ref("teacher_id", "users"),
    ref("class_id", "classes"),
    UniqueConstraint("teacher_id", "class_id"),
)
consents = table(
    "parental_consents",
    ref("student_id", "users"),
    ref("parent_id", "users"),
    field("consent_status", Boolean, False),
    field("consented_at", DateTime, nullable=True),
    field("retention_policy_version", Integer, 1),
    UniqueConstraint("student_id", "parent_id"),
)
profiles = table(
    "accessibility_profiles",
    Column("student_id", Integer, ForeignKey("users.id"), unique=True, nullable=False),
    field("visual_settings", JSON),
    field("hearing_settings", JSON),
    field("font_scale", Float, 1.0),
    field("speech_rate", Float, 1.0),
    ref("updated_by", "users", True),
    field("updated_at", DateTime, now),
)
curriculum_matrix = table(
    "curriculum_matrix",
    Column("stable_key", String, unique=True, nullable=False),
    field("curriculum_version", String, "KM-2025.1"),
    field("academic_year", String, "2026/2027"),
    field("level", String, "SD"),
    field("grade", Integer, nullable=True),
    field("subject_key", String),
    field("subject_name", String),
    field("variant_key", String, "default"),
    field("variant_label", String, ""),
    field("requirement_status", String, "wajib"),
    field("transition_note", Text, ""),
    field("target_modules", Integer, 12),
    field("target_exams", Integer, 2),
    field("availability_status", String, "published"),
    field("source_reference", Text, ""),
    field("missing_source_note", Text, ""),
    field("updated_at", DateTime, now),
)
materials = table(
    "materials",
    ref("class_id", "classes"),
    ref("teacher_id", "users"),
    Column("stable_key", String, unique=True, nullable=True),
    field("curriculum_version", String, "KM-2025.1"),
    field("level", String, "SD"),
    field("grade", Integer, nullable=True),
    field("subject_key", String, ""),
    field("variant_key", String, "default"),
    field("activity_type", String, "module"),
    field("module_number", Integer, nullable=True),
    field("exam_after_module", Integer, nullable=True),
    field("learning_objective", Text, ""),
    field("cp_reference", String, ""),
    field("worked_example", Text, ""),
    field("needs_mapping", Boolean, False),
    field("question_count", Integer, 0),
    field("title"),
    field("subject"),
    field("topic"),
    field("original_content", Text),
    field("media_urls", JSON, dict),
    field("questions", JSON, list),
    field("foundation_question", JSON, list),
    field("status", String, "draft_ai"),
    field("updated_at", DateTime, now),
)
adaptations = table(
    "material_adaptations",
    ref("material_id", "materials"),
    field("adaptation_type"),
    field("ai_generated_output", Text),
    field("teacher_edited_output", Text, nullable=True),
    field("review_status", String, "pending"),
    field("enabled", Boolean, True),
    ref("reviewed_by", "users", True),
    field("reviewed_at", DateTime, nullable=True),
    UniqueConstraint("material_id", "adaptation_type"),
)
progress = table(
    "learning_progress",
    ref("student_id", "users"),
    ref("material_id", "materials"),
    field("completion_pct", Integer, 0),
    field("quiz_score", Integer, 0),
    field("attempts", Integer, 0),
    field("recommended_next_step", Text, ""),
    field("teacher_override", Text, ""),
    field("approved_level", String, "standard"),
    field("review_status", String, "pending"),
    field("last_submission_id", String, nullable=True),
    field("last_result", JSON, dict),
    field("updated_at", DateTime, now),
    UniqueConstraint("student_id", "material_id"),
)
exam_attempts = table(
    "exam_attempts",
    ref("student_id", "users"),
    ref("lesson_id", "materials"),
    field("activity_type", String),
    field("client_submission_id", String),
    field("score", Integer, 0),
    field("answers", JSON, list),
    field("correct_flags", JSON, list),
    field("weak_modules", JSON, list),
    field("attempt_number", Integer, 1),
    field("submitted_at", DateTime, now),
    UniqueConstraint("student_id", "lesson_id", "client_submission_id"),
)
plans = table(
    "ppi_plans",
    ref("student_id", "users"),
    ref("created_by", "users"),
    field("ai_draft", JSON),
    field("approved_content", JSON, nullable=True),
    field("accommodations_json", JSON, list),
    field("status", String, "draft_ai"),
    field("updated_at", DateTime, now),
)
attempts = table(
    "ai_literacy_attempts",
    ref("user_id", "users"),
    field("module_id", Integer),
    field("pretest_score", Integer),
    field("posttest_score", Integer, nullable=True),
    field("completed_at", DateTime, nullable=True),
    UniqueConstraint("user_id", "module_id"),
)
reports = table(
    "shared_reports",
    ref("student_id", "users"),
    ref("teacher_id", "users"),
    field("body", Text),
    field("created_at", DateTime, now),
)
quotas = table(
    "usage_quotas",
    field("bucket"),
    field("minute", Integer),
    field("count", Integer, 0),
    UniqueConstraint("bucket", "minute"),
)
audio_grants = table(
    "tts_grants",
    ref("user_id", "users"),
    field("cache_key"),
    UniqueConstraint("user_id", "cache_key"),
)

VISUAL = dict(
    screen_reader=False,
    high_contrast=False,
    enlarge_text=False,
    auto_alt_text=True,
    braille_support=False,
)
HEARING = dict(
    auto_caption=False,
    written_summary=True,
    simplified_text=False,
    visual_alerts=True,
    caption_size=1.0,
)


def add(c, t, **data):
    return c.execute(t.insert().values(**data)).inserted_primary_key[0]


def rows(c, t, *conditions):
    return [dict(row) for row in c.execute(t.select().where(*conditions)).mappings()]


def first(c, t, *conditions):
    row = c.execute(t.select().where(*conditions)).mappings().first()
    return dict(row) if row else None
