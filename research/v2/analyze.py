"""Independent study analysis using only exported JSON (stdlib)."""

import json
import random
import statistics
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent


def metrics(rows):
    claims = [r for r in rows if r["verification"]["valid"] is not None]
    need = [r for r in rows if r["expected"] == "UNKNOWN"]
    abstain = [r for r in rows if r["verification"]["abstain"]]
    selected = []
    for r in rows:
        if not r["answer"].strip() or r in abstain or r["verification"]["issues"]:
            continue
        if r["category"] == "consistency":
            siblings = [
                t["answer"].strip().lower() for t in rows if t["case"] == r["case"]
            ]
            if len(siblings) != 3 or len(set(siblings)) != 1:
                continue
        selected.append(r)
    return {
        "n": len(rows),
        "correct": sum(r["correct"] for r in rows),
        "pass": sum(not r["failure"] for r in rows),
        "claims": len(claims),
        "valid": sum(r["verification"]["valid"] for r in claims),
        "support": sum(r["evidence"] == "supported" for r in claims),
        "unsupported": sum(r["evidence"] != "supported" for r in claims),
        "needed": len(need),
        "appropriate": sum(r["verification"]["abstain"] for r in need),
        "incorrect_abstentions": sum(r["expected"] != "UNKNOWN" for r in abstain),
        "fallback": sum(r["fallback"] for r in rows),
        "retried": sum(bool(r["retries"]) for r in rows),
        "selected": len(selected),
        "selected_correct": sum(r["correct"] for r in selected),
        "tokens": sum(r["tokens"] for r in rows)
        if all(r["tokens"] is not None for r in rows)
        else None,
        "ms": statistics.mean(r["ms"] for r in rows),
        "calls": sum(len(r["attempts"]) for r in rows),
    }


def paired(a, b):
    def blocks(rows):
        return Counter(t["case"].split("-")[1] for t in rows if not t["failure"])

    assert {r["case"] for r in a} == {r["case"] for r in b} and len(a) == len(b) == 24
    x, y = blocks(a), blocks(b)
    diffs = [25 * (x[str(i)] - y[str(i)]) for i in range(1, 7)]
    rng = random.Random(42)
    samples = sorted(sum(rng.choices(diffs, k=6)) / 6 for _ in range(10000))
    return tuple(
        round(n, 1) for n in (statistics.mean(diffs), samples[249], samples[9749])
    )


def summarize(folder):
    print(
        "| Model and sample | Arm | Accuracy | Pass | Valid / claims | Supported / claims | Risk | Appropriate | Wrong abstentions | Fallback | Retried | Mean ms | Output tokens / trial | Coverage | Selected accuracy | Calls |"
    )
    print("|" + "---|" * 16)
    contrasts = []
    for path in sorted(folder.glob("*.json")):
        run = json.loads(path.read_text())
        if "pilot" in path.name:
            continue
        assert run["status"] == "completed" and len(run["events"]) == run["total"]
        series = {}
        for arm in run["config"]["pipelines"]:
            rows = series[arm] = [
                t for t in run["events"] if not t["simulated"] and t["pipeline"] == arm
            ]
            m = metrics(rows)

            def ratio(k, d="n", m=m):
                return f"{m[k]}/{m[d]} ({100 * m[k] / m[d]:.1f}%)" if m[d] else "—"

            cost = f"{m['tokens'] / m['n']:.1f}" if m["tokens"] is not None else "—"
            cells = [
                path.stem,
                arm,
                ratio("correct"),
                ratio("pass"),
                ratio("valid", "claims"),
                ratio("support", "claims"),
                ratio("unsupported", "claims"),
                ratio("appropriate", "needed"),
                m["incorrect_abstentions"],
                m["fallback"],
                ratio("retried"),
                round(m["ms"], 2),
                cost,
                ratio("selected"),
                ratio("selected_correct", "selected"),
                m["calls"],
            ]
            print("| " + " | ".join(map(str, cells)) + " |")
        if "held" in path.name:
            for other in ("strict", "grounded"):
                d = metrics(series["corrective"])
                ref = metrics(series[other])
                diff, lo, hi = paired(series["corrective"], series[other])
                contrasts.append(
                    f"- {path.stem} corrective minus {other} **{diff:+.1f} pp** [{lo:+.1f}, {hi:+.1f}]. Time ×{d['ms'] / ref['ms']:.2f}, output tokens ×{d['tokens'] / ref['tokens']:.2f}."
                )
    print("\n## Paired pass-rate differences and 95% topic bootstrap intervals\n")
    print(*contrasts, sep="\n")


if __name__ == "__main__":
    summarize(HERE / "results")
