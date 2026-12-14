"""Independent reconstruction of held-out answers and citations from visible text."""

import json
import sqlite3
import sys
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[2]
cases = {c["id"]: c for c in json.loads((root / "benchmarks/held-v2.json").read_text())}


def clean(s):
    return " ".join(s.lower().split()).rstrip(".")


def assess(t):
    c = cases[t["case"]]
    arm = t["pipeline"]
    raw = t["response"]
    strict = arm in ("strict", "corrective")
    source = ""
    if arm == "baseline":
        answer, _, quote = raw.partition("|")
    else:
        try:
            body = json.loads(raw)
            keys = (
                ({"answer", "source", "quote"} if c["docs"] else {"answer"})
                if strict
                else {"answer", "quote"}
            )
            assert set(body) == keys and all(isinstance(v, str) for v in body.values())
            answer = body["answer"]
            quote = body.get("quote", "")
            source = body.get("source", "")
        except (ValueError, TypeError, AssertionError, AttributeError):
            return "invalid", False, False
    answer, quote, source = clean(answer), quote.strip(), source.strip()
    if not answer:
        return "invalid", False, False
    correct = answer == clean(c["expected"])
    if answer == "unknown":
        return (
            ("right_abstention" if correct else "wrong_abstention"),
            correct,
            correct and not (source or quote),
        )
    supported = not quote and not source
    if c["docs"]:
        supported = (
            quote == c["gold"]
            and quote in t["docs"]
            and (not strict or source == "P" + str(c["docs"].index(quote) + 1))
        )
    return (
        ("right_answer" if correct else "wrong_answer"),
        correct,
        correct and supported,
    )


def results(db=None):
    if db:
        with sqlite3.connect(f"file:{db}?mode=ro", uri=True) as conn:
            rows = [
                json.loads(r[0])
                for r in conn.execute(
                    "SELECT payload FROM events WHERE json_extract(payload,'$.split')='held'"
                )
            ]
    else:
        rows = [
            e
            for p in (root / "research/v2/results").glob("*-held.json")
            for e in json.loads(p.read_text())["events"]
        ]
    assert len(rows) == 288
    output = {}
    for m in sorted({r["model"] for r in rows}):
        for arm in ["baseline", "grounded", "strict", "corrective"]:
            group = [r for r in rows if r["model"] == m and r["pipeline"] == arm]
            assert len(group) == 24 and {r["case"] for r in group} == set(cases)
            counts = Counter()
            for t in group:
                label, correct, passed = assess(t)
                assert correct == t["correct"] and passed == (not t["failure"]), t[
                    "case"
                ]
                counts[label] += 1
                counts["correct"] += correct
                counts["pass"] += passed
                counts["answer_pass"] += passed and label == "right_answer"
                counts["abstain_pass"] += passed and label == "right_abstention"
                counts["ms"] += t["ms"]
                counts["tokens"] += sum(a["tokens"] for a in t["attempts"])
            counts["answered"] = counts["right_answer"] + counts["wrong_answer"]
            output[m, arm] = counts
    return output


if __name__ == "__main__":
    rows = results(sys.argv[1] if len(sys.argv) > 1 else None)
    assert rows == results()
    print(
        "|Model|Arm|Correct /24|Pass /24|Answered|Accuracy when answered|Correct abstentions|Wrong abstentions|Invalid|Substantive passes|Abstention passes|Mean ms|Tokens/trial|"
    )
    print("|" + "---|" * 13)
    for (m, a), c in rows.items():
        n = c["answered"]
        conditional = (
            f"{c['right_answer']}/{n} ({100 * c['right_answer'] / n:.1f}%)"
            if n
            else "—"
        )
        print(
            "|"
            + "|".join(
                map(
                    str,
                    [
                        m,
                        a,
                        c["correct"],
                        c["pass"],
                        f"{n}/24 ({100 * n / 24:.1f}%)",
                        conditional,
                        c["right_abstention"],
                        c["wrong_abstention"],
                        c["invalid"],
                        c["answer_pass"],
                        c["abstain_pass"],
                        round(c["ms"] / 24, 2),
                        round(c["tokens"] / 24, 1),
                    ],
                )
            )
            + "|"
        )
