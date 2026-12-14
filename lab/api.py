import asyncio
import csv
import io
import json
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.staticfiles import StaticFiles
from starlette.middleware.gzip import GZipMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .engine import Config, Mode, current, execute, jobs, now
from .evidence import ALL as CASES
from .evidence import HELD, VERSION
from .providers import discover
from .store import initialize, read, runs, updates, write


@asynccontextmanager
async def lifespan(app):
    initialize()
    yield
    pending = list(jobs.values())
    for task in pending:
        task.cancel()
    await asyncio.gather(*pending, return_exceptions=True)


app = FastAPI(title="AEGIS", version=VERSION, lifespan=lifespan)
app.add_middleware(GZipMiddleware, minimum_size=4096, compresslevel=2)
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)


@app.middleware("http")
async def local(request: Request, call_next):
    if request.method == "POST" and request.headers.get("x-aegis") != "1":
        return Response(status_code=403)
    return await call_next(request)


@app.get("/api/{mode}/catalog")
async def catalog(mode: Mode):
    return {
        "version": VERSION,
        "models": await discover(mode),
        "cases": list(CASES.values()),
        "held": list(HELD),
    }


@app.get("/api/{mode}/stage/{key}")
async def stage(mode: Mode, key: str):
    if key in current and current[key].get("mode") == mode:
        return current[key]
    return {}


@app.get("/api/{mode}/updates")
def changes(mode: Mode, after: int = 0):
    if not 0 <= after < 2**63:
        raise HTTPException(422, "Invalid cursor")
    return updates(mode, after)


@app.get("/api/{mode}/runs")
def history(mode: Mode):
    return read(mode)


@app.post("/api/{mode}/runs", status_code=202)
async def start(mode: Mode, cfg: Config):
    models = await discover(mode)
    if (
        not set(cfg.models) <= models.keys()
        or not set(cfg.cases) <= CASES.keys()
        or any(len(set(v)) != len(v) for v in [cfg.models, cfg.pipelines, cfg.cases])
    ):
        raise HTTPException(422, "Unknown or duplicate selection")
    if len(jobs) >= 6:
        raise HTTPException(429, "Queue full")
    key = uuid.uuid4().hex
    digests = {m: models[m] for m in cfg.models}
    total = (
        sum(CASES[k].repeats for k in cfg.cases) * len(cfg.models) * len(cfg.pipelines)
    )
    write(
        mode,
        runs.insert().values(
            id=key,
            created=now(),
            status="queued",
            config=dict(
                **cfg.model_dump(),
                context=2048,
                order="cyclic",
                version=VERSION,
                digests=digests,
                mode=mode,
            ),
            total=total,
        ),
    )
    jobs[key] = asyncio.create_task(execute(mode, key, cfg, digests))
    await asyncio.sleep(0)
    return {"id": key}


@app.post("/api/{mode}/runs/{key}/cancel")
async def cancel(mode: Mode, key: str):
    if key not in jobs or not read(mode, key):
        raise HTTPException(409, "Job no longer active")
    jobs[key].cancel()
    return {"id": key}


@app.get("/api/{mode}/runs/{key}/{fmt}")
def export(mode: Mode, key: str, fmt: str):
    rows = read(mode, key)
    if not rows or fmt not in ("csv", "json"):
        raise HTTPException(404)
    record = rows[0]
    headers = {"Content-Disposition": f"attachment; filename=aegis-{mode}-{key}.{fmt}"}
    if fmt == "json":
        return Response(
            json.dumps(record, indent=2), media_type="application/json", headers=headers
        )
    out = io.StringIO()

    def cell(v):
        if isinstance(v, (list, dict)):
            return json.dumps(v)
        return (
            "'" + v
            if isinstance(v, str) and v.lstrip().startswith(("=", "+", "-", "@"))
            else v
        )

    for i, e in enumerate(record.pop("events")):
        row = {**record, **e}
        if not i:
            writer = csv.DictWriter(out, fieldnames=row.keys())
            writer.writeheader()
        writer.writerow({k: cell(v) for k, v in row.items()})
    return Response(out.getvalue(), media_type="text/csv", headers=headers)


if Path("dist").exists():
    app.mount("/", StaticFiles(directory="dist", html=True))
