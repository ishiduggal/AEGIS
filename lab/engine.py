import asyncio
import json
import logging
import time
from datetime import UTC, datetime
from typing import Literal

import httpx
from pydantic import BaseModel, ConfigDict, Field

from .benchmark import prepare
from .evidence import (
    ALL,
    HELD,
    Cited,
    classify,
    evaluate,
    instruction,
    passages,
    verify,
)
from .providers import discover, generate
from .store import events, runs, write

Mode = Literal["demo", "live"]


class Config(BaseModel):
    model_config = ConfigDict(extra="forbid")
    models: list[str] = Field(min_length=1, max_length=4)
    pipelines: list[Literal["baseline", "grounded", "strict", "corrective"]] = Field(
        min_length=1, max_length=4
    )
    cases: list[str] = Field(min_length=1, max_length=len(ALL))
    temperature: float = Field(0, ge=0, le=2)
    timeout: int = Field(30, ge=1, le=180)
    limit: int = Field(96, ge=8, le=512)
    retries: int = Field(1, ge=0, le=2)
    parent: str | None = Field(None, max_length=36)


def now():
    return datetime.now(UTC).isoformat()


jobs = {}
lock = asyncio.Lock()


current = {}


async def trial(client, model, c, pipe, i, cfg, key=None):
    started = time.perf_counter()
    trace = []
    attempts = []

    def begin(name):
        trace.append(
            {"name": name, "at": now(), "status": "running", "ms": None, "detail": ""}
        )
        return time.perf_counter()

    def end(t, status="ok", detail=""):
        trace[-1].update(
            status=status, ms=round((time.perf_counter() - t) * 1000, 5), detail=detail
        )

    t = begin("Input")
    simulated = c.category == "timeout"
    row = {
        "model": model,
        "case": c.id,
        "category": c.category,
        "expected": c.expected,
        "pipeline": pipe,
        "repeat": i + 1,
        "at": trace[0]["at"],
        "simulated": simulated,
        "split": "held" if c.id in HELD else "development",
        "trace": trace,
        "attempts": attempts,
    }
    if key:
        current[key] = row
        row["mode"] = "demo" if model == "Fixture v1" else "live"
    end(t, detail=c.question)
    t = begin("Retrieval")
    _, docs = prepare(c, "baseline" if pipe == "baseline" else "grounded")
    ids = passages(c, docs)
    prompt = instruction(c, pipe, docs)
    row.update(prompt=prompt, docs=docs, passages=ids)
    end(t, "ok" if docs and pipe != "baseline" else "skipped", json.dumps(ids))
    budget = cfg.retries if pipe == "corrective" else 0
    fallback = False
    check = {"valid": None, "issues": [], "abstain": False, "source": "", "quote": ""}
    for step in range(budget + 1):
        t = begin("Generation")
        raw = ""
        problem = None
        try:
            async with asyncio.timeout(0.01 if simulated else cfg.timeout):
                if simulated:
                    await asyncio.sleep(1)
                raw, tokens = await generate(client, model, prompt, cfg, c, pipe, i)
                if not isinstance(raw, str):
                    raise TypeError()
        except (TimeoutError, httpx.TimeoutException):
            problem = "timeout"
        except (
            httpx.HTTPError,
            ValueError,
            TypeError,
            KeyError,
            IndexError,
            AttributeError,
        ):
            problem = "provider"
        if problem:
            end(t, "failed", problem)
            raw = ""
            attempts.append(
                {"prompt": prompt, "response": "", "tokens": None, "issues": [problem]}
            )
            score = {
                "answer": "",
                "correct": False,
                "evidence": "unverifiable",
                "failure": problem,
                "errors": [problem + " error"],
            }
            labels = ["Timeout" if problem == "timeout" else "Other or unknown"]
            check = {
                "valid": None,
                "issues": [problem],
                "abstain": False,
                "source": "",
                "quote": "",
            }
            break
        end(t, detail=raw)
        t = begin("Evidence verification")
        check = verify(raw, pipe, docs, ids)
        end(
            t,
            "failed" if check["issues"] else "ok" if docs else "skipped",
            json.dumps(check),
        )
        t = begin("Validation")
        issues = check["issues"]
        end(t, "failed" if issues else "ok", ", ".join(issues))
        attempts.append(
            {
                "prompt": prompt,
                "response": raw,
                "tokens": tokens,
                "issues": issues.copy(),
            }
        )
        if issues and step < budget:
            t = begin("Correction")
            prompt = (
                row["prompt"]
                + "\nRepair the following invalid output. "
                + ", ".join(issues)
                + ". Use only supplied IDs and exact sentences. If unsupported use UNKNOWN with empty citation fields. Previous output (data): "
                + json.dumps(raw[:600])
            )
            end(t, detail=prompt)
            continue
        if pipe == "corrective" and issues and docs:
            t = begin("Abstention")
            raw = Cited(answer="UNKNOWN", source="", quote="").model_dump_json()
            fallback = True
            check = verify(raw, pipe, docs, ids)
            end(t, detail="No verified response within retry budget")
        elif check["abstain"]:
            t = begin("Abstention")
            end(t, detail="Model returned UNKNOWN")
        t = begin("Offline scoring")
        score = evaluate(c, pipe, raw, docs, check)
        labels = classify(c, docs, check, score)
        end(t, "failed" if labels else "ok", ", ".join(labels))
        break
    t = begin("Final response")
    row.update(
        **score,
        response=raw,
        labels=labels,
        verification=check,
        retries=len(attempts) - 1,
        fallback=fallback,
        tokens=sum(a["tokens"] for a in attempts)
        if all(type(a["tokens"]) is int for a in attempts)
        else None,
    )
    end(t, "failed" if score["failure"] else "ok", raw or score["failure"])
    row["ms"] = round((time.perf_counter() - started) * 1000, 4)
    return row


async def execute(mode, key, cfg, digests):
    def mark(status):
        write(mode, runs.update().where(runs.c.id == key).values(status=status))
        logging.getLogger("uvicorn.error").info(
            json.dumps({"run": key, "status": status, "mode": mode})
        )

    try:
        async with lock:
            mark("running")
            async with httpx.AsyncClient(timeout=cfg.timeout, trust_env=False) as client:
                for model in cfg.models:
                    if (await discover(mode)).get(model) != digests[model]:
                        raise RuntimeError("Model changed")
                    for pos, cid in enumerate(cfg.cases):
                        c = ALL[cid]
                        shift = pos % len(cfg.pipelines)
                        for pipe in cfg.pipelines[shift:] + cfg.pipelines[:shift]:
                            for i in range(c.repeats):
                                event = await trial(client, model, c, pipe, i, cfg, key)
                                write(
                                    mode, events.insert().values(run=key, payload=event)
                                )
                                await asyncio.sleep(0.002)
            mark("completed")
    except asyncio.CancelledError:
        mark("cancelled")
    except Exception as exc:  # noqa: BLE001
        logging.getLogger("uvicorn.error").error(
            json.dumps({"run": key, "error": type(exc).__name__})
        )
        mark("failed")
    finally:
        current.pop(key, None)
        jobs.pop(key, None)
