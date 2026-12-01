"""Initial schema for the EduAble MVP."""

from datetime import datetime

from alembic import op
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
)

now = datetime.utcnow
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
materials = table(
    "materials",
    ref("class_id", "classes"),
    ref("teacher_id", "users"),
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
    field("updated_at", DateTime, now),
    UniqueConstraint("student_id", "material_id"),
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


revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    meta.create_all(op.get_bind())


def downgrade():
    meta.drop_all(op.get_bind())
