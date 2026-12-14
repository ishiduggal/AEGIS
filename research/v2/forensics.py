"""Separate signal from fallback and inspect comparability of the first calls."""

import json
from collections import Counter
from pathlib import Path

for path in sorted((Path(__file__).parent / "results").glob("*-held.json")):
    r = json.loads(path.read_text())
    rows = r["events"]
    control = {t["case"]: t for t in rows if t["pipeline"] == "strict"}
    treatment = [e for e in rows if e["pipeline"] == "corrective"]
    print(
        path.stem,
        "exact first response matches",
        sum(
            control[t["case"]]["response"] == t["attempts"][0]["response"]
            for t in treatment
        ),
    )
    print(
        "pass sources",
        Counter(
            "system fallback"
            if t["fallback"]
            else "model abstention"
            if t["verification"]["abstain"]
            else "repaired answer"
            if t["retries"]
            else "first answer"
            for t in treatment
            if not t["failure"]
        ),
    )
    print(
        "first attempt issues",
        Counter(issue for t in treatment for issue in t["attempts"][0]["issues"]),
    )
    print(
        "strict pass -> corrective failure",
        sum(
            not control[t["case"]]["failure"] and bool(t["failure"]) for t in treatment
        ),
    )
    # Post-hoc replay of the D=0 branch on the same first attempt. No latency simulation.
    assert all(t["docs"] for t in treatment if t["retries"])
    no_retry = sum(
        t["expected"] == "UNKNOWN" if t["retries"] else not t["failure"]
        for t in treatment
    )
    extra = [a for t in treatment for a in t["attempts"][1:]]
    print(
        "zero-retry policy passes",
        no_retry,
        "additional calls",
        len(extra),
        "extra output tokens",
        sum(a["tokens"] for a in extra),
    )
