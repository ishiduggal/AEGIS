import collections
import json
import statistics
from pathlib import Path

for p in sorted(Path(__file__).parent.glob("*.json")):
    r = json.loads(p.read_text())
    for pipe in r["config"]["pipelines"]:
        events = [
            e for e in r["events"] if not e["simulated"] and e["pipeline"] == pipe
        ]
        print(
            p.stem[:6],
            pipe,
            len(events),
            sum(e["correct"] for e in events),
            collections.Counter(e["failure"] for e in events),
            round(statistics.mean(e["ms"] for e in events), 2),
            collections.Counter(e["evidence"] for e in events),
        )
        print(
            "Correct but rejected:",
            collections.Counter(
                e["category"] for e in events if e["correct"] and e["failure"]
            ),
        )
