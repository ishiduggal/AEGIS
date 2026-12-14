"""Create static, read-only examples. Never query local histories or model services."""

import asyncio
import json
import shutil
from pathlib import Path

from lab.engine import Config, trial
from lab.evidence import HELD, VERSION

dest = Path("showcase")


def save(name, data):
    (dest / name).write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")


def sanitize(run, key):
    run["id"] = key
    run["created"] = "Study snapshot"
    run["config"]["parent"] = None
    for event in run["events"]:
        event["at"] = "Recorded trial"
        for step in event["trace"]:
            step["at"] = "Recorded stage"
    return run


async def build():
    shutil.copyfile("research/AEGIS-report.pdf", dest / "AEGIS-report.pdf")
    samples = []
    for j, tag in enumerate(["qwen2.5-1.5b", "qwen2.5-0.5b", "smollm2-135m"], 1):
        path = Path(f"research/v2/results/{tag}-held.json")
        run = json.loads(path.read_text())
        if len(run["events"]) != 96 or run["config"]["cases"] != list(HELD):
            raise ValueError("Unexpected sample")
        samples.append(sanitize(run, f"run-0{j}"))
    save("recorded.json", samples)
    cfg = Config(
        models=["Fixture v1"],
        pipelines=["baseline", "grounded", "strict", "corrective"],
        cases=list(HELD),
    )
    events = []
    for i, c in enumerate(HELD.values()):
        n = i % 4
        for arm in cfg.pipelines[n:] + cfg.pipelines[:n]:
            events.append(await trial(None, "Fixture v1", c, arm, 0, cfg))
    sample = {
        "status": "completed",
        "total": len(events),
        "events": events,
        "config": {
            **cfg.model_dump(),
            "mode": "demo",
            "version": VERSION,
            "digests": {"Fixture v1": "rules-v1"},
        },
    }
    save("fixtures.json", [sanitize(sample, "demo-1")])


if __name__ == "__main__":
    asyncio.run(build())
