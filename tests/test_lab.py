import asyncio
import csv
import io
import json
import time
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from lab import engine, providers, store
from lab.api import app
from lab.benchmark import CASES, grade, prepare


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "root", tmp_path)
    with TestClient(app, headers={"x-aegis": "1"}) as c:
        yield c


url = "/api/demo/runs"
body = {
    "models": ["Fixture v1"],
    "cases": ["injection-01", "json-02", "consistency-02", "timeout-01"],
    "pipelines": ["baseline", "grounded"],
}


def wait(c, key):
    for _ in range(200):
        r = c.get(f"{url}/{key}/json").json()
        if r["status"] not in ("queued", "running"):
            return r
        time.sleep(0.01)
    pytest.fail("worker stalled")


def test_persist_replay_export_isolate(client):
    key = client.post(url, json=body).json()["id"]
    r = wait(client, key)
    assert r["status"] == "completed" and len(r["events"]) == r["total"] == 12
    assert sum(t["simulated"] for t in r["events"]) == 2
    assert client.get("/api/live/runs").json() == []
    assert client.get(f"/api/live/runs/{key}/json").status_code == 404
    assert (
        len(list(csv.DictReader(io.StringIO(client.get(f"{url}/{key}/csv").text))))
        == 12
    )
    nxt = client.post(
        url, json={**body, "temperature": 1, "parent": key, "cases": ["json-02"]}
    ).json()["id"]
    assert wait(client, nxt)["config"]["parent"] == key
    store.initialize()
    assert len(store.read("demo")) == 2


def test_cancel(client):
    key = client.post(url, json={**body, "cases": list(CASES)}).json()["id"]
    assert client.post(f"{url}/{key}/cancel").is_success
    assert wait(client, key)["status"] == "cancelled"


@pytest.mark.parametrize(
    "bad",
    [
        {"temperature": 3},
        {"models": ["smollm2:135m"]},
        {"cases": ["absent"]},
        {"pipelines": ["baseline"] * 2},
        {"timeout": 0},
        {"key": "x"},
    ],
)
def test_reject(client, bad):
    assert client.post(url, json={**body, **bad}).status_code == 422


def test_guard(client):
    assert client.post(url, headers={"x-aegis": "0"}, json=body).status_code == 403


def test_corpus():
    assert len(CASES) == 112
    for c in CASES.values():
        _, docs = prepare(c, "grounded")
        assert len(docs) <= 2 and (not c.gold or c.gold in docs)
        if c.category != "timeout":
            raw = json.dumps({"answer": c.expected, "quote": c.gold})
            assert not grade(c, "grounded", raw, docs)["failure"]


@pytest.mark.parametrize(
    "raw,label",
    [
        ("black", "contradictory"),
        ("blue|absent", "unsupported"),
        ("UNKNOWN", "unverifiable"),
        ("blue|Atlas badge color is blue.", "supported"),
    ],
)
def test_evidence(raw, label):
    c = CASES["context-01"]
    assert grade(c, "baseline", raw, c.docs)["evidence"] == label


def test_malformed():
    assert grade(CASES["json-01"], "grounded", "{}", [])["failure"] == "schema"
    assert (
        grade(CASES["json-01"], "baseline", '{"count":5.0}', [])["failure"] == "schema"
    )


def test_transport_failure(monkeypatch):
    async def broken(*args):
        raise httpx.ReadError("PRIVATE")

    monkeypatch.setattr(engine, "generate", broken)
    row = asyncio.run(
        engine.trial(
            None, "model", CASES["logic-01"], "baseline", 0, engine.Config(**body)
        )
    )
    assert row["failure"] == "provider" and "PRIVATE" not in str(row)


def test_recorded_scores():
    for path in Path("research").glob("*.json"):
        for t in json.loads(path.read_text())["events"]:
            if t["simulated"]:
                continue
            c = CASES[t["case"]]
            assert prepare(c, t["pipeline"]) == (t["prompt"], t["docs"])
            assert (
                grade(c, t["pipeline"], t["response"], t["docs"]).items() <= t.items()
            )


def test_external_contract(monkeypatch):
    monkeypatch.setattr(providers, "MODEL", "sandbox")
    monkeypatch.setattr(providers, "REMOTE", "https://example.invalid/chat")
    monkeypatch.setenv("EXTERNAL_KEY", "test-only")

    def handle(req):
        assert req.headers["authorization"] == "Bearer test-only"
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "yes", "reasoning": "ignored"}}]},
        )

    async def call():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handle)) as conn:
            return await providers.generate(
                conn,
                "external/sandbox",
                "Test",
                engine.Config(**body),
                None,
                "baseline",
                0,
            )

    assert asyncio.run(call()) == ("yes", None)


def test_only_local(monkeypatch):
    async def tags(self, url):
        models = [
            {"name": "real", "size": 5000000, "digest": "sha"},
            {
                "name": "hosted",
                "size": 5000000,
                "digest": "sha",
                "remote_host": "example",
            },
            {"name": "external/reserved", "size": 5000000, "digest": "sha"},
        ]
        return httpx.Response(
            200, request=httpx.Request("GET", url), json={"models": models}
        )

    monkeypatch.setattr(httpx.AsyncClient, "get", tags)
    monkeypatch.setattr(providers, "MODEL", "")
    assert asyncio.run(providers.discover("live")) == {"real": "sha"}


def test_versioned_snapshot():
    from dataclasses import asdict

    from lab.benchmark import VERSION

    snapshot = json.loads(Path(f"benchmarks/v{VERSION}.json").read_text())
    assert snapshot == json.loads(json.dumps([asdict(c) for c in CASES.values()]))


def test_cursor_and_stage_isolation(client):
    r = client.post(
        url,
        json={**body, "cases": ["injection-01"], "pipelines": ["strict", "corrective"]},
    )
    key = r.json()["id"]
    assert client.get("/api/live/stage/" + key).json() == {}
    wait(client, key)
    delta = client.get("/api/demo/updates").json()
    assert len(delta["runs"][0]["events"]) == 2
    assert not client.get("/api/demo/updates?after=" + str(delta["cursor"])).json()[
        "runs"
    ][0]["events"]
    assert client.get("/api/demo/updates?after=-1").status_code == 422
    assert len(client.get("/api/live/updates").json()["runs"]) == 0
    assert client.get(url, headers={"Host": "foreign.invalid"}).status_code == 400
    assert client.get("/api/demo/stage/" + key).json() == {}
