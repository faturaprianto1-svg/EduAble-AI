"""Purge expired individual learning records according to each school's retention setting."""

from datetime import timedelta

from app.db.models import (
    attempts,
    engine,
    now,
    plans,
    progress,
    reports,
    rows,
    schools,
    users,
)


def purge():
    with engine.begin() as c:
        for school in rows(c, schools):
            until = now() - timedelta(days=school["retention_days"])
            ids = (
                users.select()
                .with_only_columns(users.c.id)
                .where(users.c.school_id == school["id"])
            )
            for t, who, stamp in [
                (progress, progress.c.student_id, progress.c.updated_at),
                (reports, reports.c.student_id, reports.c.created_at),
                (plans, plans.c.student_id, plans.c.updated_at),
                (attempts, attempts.c.user_id, attempts.c.completed_at),
            ]:
                c.execute(t.delete().where(who.in_(ids), stamp < until))


if __name__ == "__main__":
    purge()
