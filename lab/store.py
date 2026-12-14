import os
from pathlib import Path

import sqlalchemy as sa

root = Path(os.getenv("AEGIS_DATA", "data"))
meta = sa.MetaData()
runs = sa.Table(
    "runs",
    meta,
    sa.Column("id", sa.String, primary_key=True),
    sa.Column("created", sa.String),
    sa.Column("status", sa.String),
    sa.Column("config", sa.JSON),
    sa.Column("total", sa.Integer),
)
events = sa.Table(
    "events",
    meta,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("run", sa.String, index=True),
    sa.Column("payload", sa.JSON),
)
engines = {}


def initialize():
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    for mode in ("demo", "live"):
        db = engines[mode] = sa.create_engine(f"sqlite:///{root}/{mode}.db")
        with db.begin() as cx:
            version = cx.exec_driver_sql("PRAGMA user_version").scalar()
            if version == 0:
                meta.create_all(cx)
                cx.exec_driver_sql("PRAGMA user_version=1")
            elif version != 1:
                raise RuntimeError("Unsupported database version")
            cx.execute(
                runs.update()
                .where(runs.c.status.in_(["queued", "running"]))
                .values(status="interrupted")
            )


def write(mode, statement):
    with engines[mode].begin() as cx:
        cx.execute(statement)


def read(mode, key=None):
    with engines[mode].connect() as cx:
        query = sa.select(runs).order_by(runs.c.created.desc())
        if key:
            query = query.where(runs.c.id == key)
        records = [dict(r, events=[]) for r in cx.execute(query).mappings()]
        by_id = {r["id"]: r for r in records}
        query = sa.select(events).order_by(events.c.id)
        if key:
            query = query.where(events.c.run == key)
        for e in cx.execute(query):
            if e.run in by_id:
                by_id[e.run]["events"].append(e.payload)
        return records


def updates(mode, after):
    """Return run metadata plus only newly committed trials in one SQLite snapshot."""
    with engines[mode].connect() as cx:
        cx.exec_driver_sql("BEGIN")
        records = [
            dict(r, events=[])
            for r in cx.execute(
                sa.select(runs).order_by(runs.c.created.desc())
            ).mappings()
        ]
        by_id = {r["id"]: r for r in records}
        cursor = after
        for e in cx.execute(
            sa.select(events).where(events.c.id > after).order_by(events.c.id)
        ):
            by_id[e.run]["events"].append(e.payload)
            cursor = e.id
        return {"runs": records, "cursor": cursor}
