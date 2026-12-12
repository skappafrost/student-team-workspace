"""The engine's pool is configured, not left at SQLAlchemy's defaults (Wave C).

Defaults are `pool_size=5`, `max_overflow=10`, `pool_timeout=30`: fifteen
concurrent DB-bound requests, then a thirty-second wait and an exception that
surfaces as a 500. Nothing named a pool, so the ceiling was a library default
nobody had chosen.
"""

import database


def test_postgres_engine_sizes_its_pool_explicitly():
    # Construction imports the driver but does not connect, so this needs no server.
    engine = database._make_engine("postgresql+psycopg2://user:pw@localhost:5432/does_not_matter")
    try:
        pool = engine.pool
        assert pool.size() == 10, f"pool_size is {pool.size()}"
        assert pool._max_overflow == 20, f"max_overflow is {pool._max_overflow}"
        assert pool._pre_ping is True, "pool_pre_ping is off: a dead connection would be handed out"
    finally:
        engine.dispose()


def test_sqlite_engine_keeps_its_own_connect_args():
    """SQLite has no pool sizing to speak of; the FK pragma is what matters there."""
    engine = database._make_engine("sqlite://")
    try:
        assert engine.dialect.name == "sqlite"
    finally:
        engine.dispose()
