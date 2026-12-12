"""Every requirement must be pinned, or the typegen gate measures PyPI (P-6/Wave C).

`frontend-e2e` regenerates `api.d.ts` from a venv built out of `requirements.txt`
and fails on any diff. One `>=` is enough to let a release upstream change the
generated OpenAPI, so `main` goes red with no code change — a gate that reports
on the internet instead of on the branch.
"""

import re
from pathlib import Path

REQUIREMENTS = Path(__file__).with_name("requirements.txt")

#: `name`, optional extras, then `==version`. Markers (`; python_version < ...`)
#: are allowed after the version; anything else is a deliberate failure.
_PINNED = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*(\[[^\]]+\])?\s*==\s*[^\s;]+(\s*;.*)?$")


def _requirement_lines() -> list[str]:
    lines = []
    for raw in REQUIREMENTS.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        lines.append(line)
    return lines


def test_every_requirement_is_pinned_exactly():
    unpinned = [line for line in _requirement_lines() if not _PINNED.match(line)]
    assert not unpinned, (
        "requirements.txt has unpinned entries (use ==): " + "; ".join(unpinned)
    )


def test_the_file_actually_lists_the_runtime_dependencies():
    """A pin guard over an empty file would pass while the app cannot install."""
    names = {re.split(r"[=\[]", line, maxsplit=1)[0].lower() for line in _requirement_lines()}
    for required in ("fastapi", "sqlalchemy", "pydantic", "alembic", "uvicorn"):
        assert required in names, f"{required} missing from requirements.txt"
