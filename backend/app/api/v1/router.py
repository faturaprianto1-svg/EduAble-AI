import re

from app.api.v1.common import routes
from app.core.security import Problem, identity, require, student_access
from app.db.models import engine

from . import account, learning, school  # Register the API operations.


def execute(c, entry, bearer, body, params):
    _, path, roles, fn = entry
    u = None if path in ("/auth/login", "/auth/register") else identity(c, bearer)
    if u:
        require(not roles or u["role"] in roles)
        if u["role"] == "student" and path != "/auth/me":
            student_access(c, u, u["id"])
    return fn(c, u, body, **params)


def dispatch(method, path, bearer, body):
    for entry in routes:
        if entry[0] != method:
            continue
        pattern = re.sub(r"\{(\w+)\}", r"(?P<\1>[0-9]+)", entry[1])
        match = re.fullmatch(pattern, path)
        if match:
            with engine.begin() as c:
                return execute(
                    c,
                    entry,
                    bearer,
                    body,
                    {k: int(v) for k, v in match.groupdict().items()},
                )
    raise Problem(404, "Halaman tidak ditemukan.")
