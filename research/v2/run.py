"""Manual local replication on macOS. Run against an idle AEGIS server."""

import json
import subprocess
import sys
import time
from pathlib import Path

import httpx

root = Path(sys.argv[1])
root.mkdir(exist_ok=True, parents=True)
client = httpx.Client(
    base_url="http://127.0.0.1:8765/api/live/",
    headers={"x-aegis": "1"},
    timeout=60,
    trust_env=False,
)
catalog = client.get("catalog").raise_for_status().json()
dev = [c["id"] for c in catalog["cases"] if c["id"] not in catalog["held"]]
for model in sys.argv[2:]:
    assert model in catalog["models"] and not model.startswith("external/")
    for label, cases in [
        ("pilot", dev[:9]),
        ("development", dev),
        ("held", catalog["held"]),
    ]:
        dest = root / (model.replace(":", "-") + "-" + label + ".json")
        if dest.exists():
            raise FileExistsError(dest)
        cfg = {
            "cases": cases,
            "models": [model],
            "pipelines": ["baseline", "grounded", "strict", "corrective"],
            "retries": 1,
            "temperature": 0,
            "timeout": 30,
            "limit": 96,
        }
        key = client.post("runs", json=cfg).raise_for_status().json()["id"]
        print(key, model, label, flush=True)
        while True:
            time.sleep(3)
            run = client.get(f"runs/{key}/json").raise_for_status().json()
            free = int(
                subprocess.check_output(["memory_pressure", "-Q"], text=True)
                .split()[-1]
                .strip("%")
            )
            loaded = httpx.get("http://127.0.0.1:11434/api/ps").json()["models"]
            with (root / "resources.csv").open("a") as f:
                print(
                    key,
                    time.time(),
                    len(run["events"]),
                    free,
                    sum(m["size"] for m in loaded),
                    len(loaded),
                    sep=",",
                    file=f,
                )
            if free < 12 and run["status"] == "running":
                client.post(f"runs/{key}/cancel")
                raise RuntimeError("Memory pressure")
            if run["status"] not in ("running", "queued"):
                break
        dest.write_text(json.dumps(run, separators=(",", ":")))
        assert run["status"] == "completed" and len(run["events"]) == run["total"]
        assert not any(e["failure"] == "provider" for e in run["events"])
    subprocess.run(["ollama", "stop", model], check=True)
