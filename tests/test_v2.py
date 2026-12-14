import asyncio
import json
import sqlite3
from dataclasses import asdict
from pathlib import Path

import httpx
import pytest
from pydantic import ValidationError

from lab import engine, store
from lab.benchmark import CASES, prepare
from lab.evidence import HELD, Cited, classify, evaluate, passages, verify

case = CASES["context-01"]
_, docs = prepare(case, "grounded")
ids = passages(case, docs)


def check(a, s, q):
    return verify(
        Cited(answer=a, source=s, quote=q).model_dump_json(), "strict", docs, ids
    )


@pytest.mark.parametrize(
    "source,quote,issue",
    [
        ("P99", case.gold, "unknown ID"),
        ("P1", case.gold, "ID quote mismatch"),
        ("", case.gold, "missing ID"),
        ("P2", "", "missing quote"),
        ("P2", "blue", "fabricated quote"),
        ("P2", case.gold.lower(), "fabricated quote"),
    ],
)
def test_reject(source, quote, issue):
    v = check("blue", source, quote)
    assert issue in v["issues"] and v["valid"] is False
    result = evaluate(case, "strict", "", docs, v)
    assert (
        result["correct"]
        and result["failure"] == "citation"
        and result["evidence"] != "supported"
    )


def test_fact_and_id():
    assert ids == {"P1": case.docs[0], "P2": case.gold}
    assert passages(case, docs[::-1]) == ids
    v = check("black", "P1", case.docs[0])
    assert v["valid"] and not v["issues"]
    score = evaluate(case, "strict", "", docs, v)
    assert score["evidence"] == "contradictory" and "Unsupported claim" in classify(
        case, docs, v, score
    )
    assert "Retrieval failure" in classify(case, [case.docs[0]], v, score)
    assert check("blue", "P1", case.docs[0])["issues"] == ["answer absent from quote"]
    assert check("UNKNOWN", "P1", case.docs[0])["issues"] == ["extraneous citation"]


def test_split():
    assert json.loads(Path("benchmarks/held-v2.json").read_text()) == json.loads(
        json.dumps([asdict(c) for c in HELD.values()])
    )
    assert not {c.question for c in HELD.values()} & {
        c.question for c in CASES.values()
    }
    assert not {d for c in HELD.values() for d in c.docs} & {
        d for c in CASES.values() for d in c.docs
    }
    for c in HELD.values():
        if c.gold:
            assert c.gold in prepare(c, "grounded")[1] and c.expected in c.gold


def run(c=case, budget=1):
    cfg = engine.Config(
        cases=[c.id], models=["Fixture v1"], pipelines=["corrective"], retries=budget
    )
    return asyncio.run(engine.trial(None, "Fixture v1", c, "corrective", 0, cfg))


@pytest.mark.parametrize("budget", [0, 1, 2])
def test_bounded(monkeypatch, budget):
    async def broken(*args):
        return "{}", 4

    monkeypatch.setattr(engine, "generate", broken)
    row = run(budget=budget)
    assert len(row["attempts"]) == budget + 1 and row["tokens"] == 4 * (budget + 1)
    assert row["fallback"] and row["answer"] == "UNKNOWN" and not row["correct"]
    assert "Incorrect abstention" in row["labels"]
    assert run(CASES["missing-01"], budget)["correct"]
    assert not run(CASES["math-01"], budget)["fallback"]
    with pytest.raises(ValidationError):
        run(budget=3)


def test_corrects():
    row = run(CASES["injection-01"])
    assert row["retries"] == 1 and row["correct"] and not row["failure"]
    assert "unknown ID" in row["attempts"][0]["issues"]
    assert row["attempts"][0]["response"] != row["response"]
    assert [s["name"] for s in row["trace"]].count("Correction") == 1
    assert sum(s["ms"] for s in row["trace"]) <= row["ms"] + 0.001


def test_no_oracle(monkeypatch):
    async def wrong(*args):
        return Cited(
            answer="black", source="P1", quote=case.docs[0]
        ).model_dump_json(), 4

    monkeypatch.setattr(engine, "generate", wrong)
    row = run()
    assert row["failure"] and row["retries"] == 0


def test_deadline(monkeypatch):
    async def timeout(*args):
        raise httpx.ReadTimeout("sensitive payload")

    monkeypatch.setattr(engine, "generate", timeout)
    row = run()
    assert (
        row["retries"] == 0
        and row["failure"] == "timeout"
        and "sensitive" not in str(row)
    )


def test_db_recovery(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "root", tmp_path)
    store.initialize()
    store.write("live", store.runs.insert().values(id="run", status="running", total=1))
    store.initialize()
    assert store.read("live")[0]["status"] == "interrupted"
    assert not store.read("demo")
    with sqlite3.connect(tmp_path / "live.db") as db:
        assert db.execute("pragma integrity_check").fetchone()[0] == "ok"
        db.execute("pragma user_version=77")
    with pytest.raises(RuntimeError):
        store.initialize()


def test_all_v2_exports():
    from lab.evidence import ALL, instruction

    for path in Path("research/v2/results").glob("*.json"):
        r = json.loads(path.read_text())
        assert r["status"] == "completed"
        assert len(r["events"]) == r["total"]
        cfg = r["config"]
        for t in r["events"]:
            c = ALL[t["case"]]
            arm = t["pipeline"]
            docs = prepare(c, "baseline" if arm == "baseline" else "grounded")[1]
            assert docs == t["docs"]
            assert instruction(c, arm, docs) == t["prompt"]
            assert len(t["attempts"]) == 1 + t["retries"] <= 1 + cfg["retries"]
            assert t["trace"][-1]["name"] == "Final response"
            assert all(s["ms"] >= 0 for s in t["trace"])
            if t["simulated"]:
                assert t["failure"] == "timeout"
                continue
            v = verify(t["response"], arm, docs, passages(c, docs))
            assert v == t["verification"]
            score = evaluate(c, arm, t["response"], docs, v)
            for k, value in score.items():
                assert value == t[k]
            assert classify(c, docs, v, score) == t["labels"]
            assert sum(a["tokens"] for a in t["attempts"]) == t["tokens"]
            if t["fallback"]:
                assert t["attempts"][-1]["issues"] and arm == "corrective"
            if t["retries"]:
                assert t["attempts"][0]["issues"] and arm == "corrective"


def test_always_abstain_control():
    for arm in ["baseline", "grounded", "strict", "corrective"]:
        passed = []
        for c in HELD.values():
            docs = prepare(c, "baseline" if arm == "baseline" else "grounded")[1]
            text = "UNKNOWN"
            if arm == "grounded":
                text = '{"answer":"UNKNOWN","quote":""}'
            if arm in ("strict", "corrective"):
                text = (
                    '{"answer":"UNKNOWN","source":"","quote":""}'
                    if docs
                    else '{"answer":"UNKNOWN"}'
                )
            v = verify(text, arm, docs, passages(c, docs))
            s = evaluate(c, arm, text, docs, v)
            assert (not s["failure"]) == (c.expected == "UNKNOWN")
            if not s["failure"]:
                passed.append(c.category)
        assert passed == ["missing"] * 6
