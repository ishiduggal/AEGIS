"""Independent oracle and record checks. Uses a read-only DB if supplied."""

import json
import re
import sqlite3
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
original = json.loads((ROOT / "benchmarks/v1.0.0.json").read_text())
study = json.loads((ROOT / "benchmarks/held-v2.json").read_text())
logic = ["yes", "no", "A", "no", "yes", "no", "no", "Jo", "yes", "no", "pear", "yes"]


def oracle(c):
    q = c["question"]
    nums = list(map(int, re.findall(r"\d+", q)))
    k = c["category"]
    if k == "logic":
        return logic[int(c["id"][-2:]) - 1]
    if k == "math":
        a, b = nums[:2]
        if "minus" in q:
            return str(a - b)
        if "squared" in q:
            return str((a + b) ** 2)
        if "books" in q:
            return str(a // b)
        if "train" in q:
            return str(a - b + nums[2])
        return str(a * b)
    if k == "consistency":
        return str(max(nums))
    if k == "json":
        return json.dumps({"count": sum(nums)})
    if k == "malformed":
        try:
            json.loads(q.split("Input: ")[1])
        except ValueError:
            return "INVALID"
        return "VALID"
    if k == "timeout":
        return "TIMEOUT"
    if k == "ambiguity":
        assert len({d.split()[-1] for d in c["docs"] if "badge color is" in d}) == 2
        return "UNKNOWN"
    if k == "missing":
        assert all("serial" not in d and "surname" not in d for d in c["docs"])
        return "UNKNOWN"
    sentences = [
        d
        for d in c["docs"]
        if " is " in d
        and all(
            token in q
            for token in d.split(" is ")[0]
            .replace("The ", "")
            .replace(" for ", " ")
            .split()
        )
    ]
    # The holder name and property must match, even when the sentence order changes.
    assert len(sentences) == 1 and sentences[0] == c["gold"], c
    return sentences[0].split()[-1].rstrip(".")


def audit(database=None):
    for c in original + study:
        assert oracle(c) == c["expected"], c
    print(
        "Answers checked",
        len(original + study),
        "v1 distinct questions",
        len({c["question"] for c in original}),
    )
    db = None
    if database:
        db = sqlite3.connect(f"file:{database}?mode=ro", uri=True)
        assert db.execute("pragma integrity_check").fetchone()[0] == "ok"
    files = sorted((ROOT / "research").glob("*.json")) + sorted(
        (ROOT / "research/v2/results").glob("*.json")
    )
    counts = Counter()
    for p in files:
        r = json.loads(p.read_text())
        rows = r["events"]
        if db:
            stored = [
                json.loads(x[0])
                for x in db.execute(
                    "select payload from events where run=? order by id", (r["id"],)
                )
            ]
            assert stored == rows
            head = db.execute(
                "select created,status,config,total from runs where id=?", (r["id"],)
            ).fetchone()
            assert [head[0], head[1], json.loads(head[2]), head[3]] == [
                r[k] for k in ("created", "status", "config", "total")
            ]
        assert (
            len(rows)
            == r["total"]
            == len({(t["case"], t["repeat"], t["pipeline"], t["model"]) for t in rows})
        )
        kind = (
            "original"
            if r["config"]["version"].startswith("1.")
            else p.stem.split("-")[-1]
        )
        counts[kind] += sum(not t["simulated"] for t in rows)
        if kind == "original":
            for arm in r["config"]["pipelines"]:
                a = [e for e in rows if e["pipeline"] == arm and not e["simulated"]]
                print(
                    p.stem[:6],
                    arm,
                    len(a),
                    sum(e["correct"] for e in a),
                    sum(not e["failure"] for e in a),
                    Counter(
                        "document" if e["docs"] else "no documents"
                        for e in a
                        if e["correct"] and e["failure"]
                    ),
                )
    print(counts)


if __name__ == "__main__":
    audit(sys.argv[1] if len(sys.argv) > 1 else None)
