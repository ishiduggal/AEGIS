import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { real, group, stats } from "../src/metrics.ts";
test("recorded Qwen experiment matches independently tabulated results", () => {
  const r = JSON.parse(
    readFileSync("research/79e33b4d662143e3ae4c99f1f6e759af.json", "utf8"),
  );
  const rows = real(r);
  assert.equal(rows.length, 264);
  const groups = group(rows);
  const a = stats(groups["qwen2.5:0.5b · baseline"]);
  const b = stats(groups["qwen2.5:0.5b · grounded"]);
  assert.equal(a.pass, 25);
  assert.equal(b.accuracy, 6000 / 132);
  assert.equal(b.pass, 700 / 132);
  assert.equal(b.claims, 35);
  assert.equal(b.risk, 3000 / 35);
  assert.equal(b.mean.toFixed(2), "186.56");
  assert.equal(b.consistent, 100);
  assert.ok(b.p95 >= b.mean && b.speed > 0);
});
test("unknown denominators and missing token counts stay unavailable", () => {
  const empty = stats([]);
  assert.ok(
    Number.isNaN(empty.consistent) &&
      Number.isNaN(empty.accuracy) &&
      Number.isNaN(empty.speed) &&
      Number.isNaN(empty.risk),
  );
});
import { research, selective } from "../src/metrics.ts";
test("selection ignores offline correctness and rejects disagreement", () => {
  const row = {
    verification: { abstain: false, valid: null, issues: [] },
    answer: "3",
    category: "consistency",
    case: "c",
    model: "local",
    pipeline: "strict",
    correct: false,
    ms: 1,
    tokens: 1,
  };
  assert.equal(selective([row, row, row]).coverage, 100);
  assert.equal(selective([row, row, row]).accuracy, 0);
  assert.equal(selective([row, row, { ...row, answer: "4" }]).coverage, 0);
  assert.equal(
    selective([
      {
        ...row,
        category: "math",
        correct: true,
        verification: { issues: ["missing quote"] },
      },
    ]).coverage,
    0,
  );
});
test("validity and gold support are independent", () => {
  const m = research([
    {
      verification: { valid: true, issues: [] },
      answer: "wrong",
      ms: 42,
      tokens: 6,
      correct: false,
      evidence: "contradictory",
    },
  ]);
  assert.equal(m.valid, 100);
  assert.equal(m.support, 0);
  assert.equal(m.tokens, 6);
  assert.ok(Number.isNaN(m.abstain));
});
import { outcomes } from "../src/metrics.ts";
test("abstentions do not raise substantive coverage", () => {
  const rows = Array.from({ length: 24 }, (_, i) => ({
    answer: "UNKNOWN",
    expected: i < 6 ? "UNKNOWN" : "blue",
    correct: i < 6,
    failure: i < 6 ? "" : "answer",
  }));
  const s = outcomes(rows);
  assert.equal(s.answered, 0);
  assert.equal(s.appropriate, 6);
  assert.equal(s.wrong, 18);
  assert.ok(Number.isNaN(s.conditional));
  assert.equal(s.passed, 0);
});
test("held-out corrective answer coverage", () => {
  const rows = ["qwen2.5-0.5b", "qwen2.5-1.5b", "smollm2-135m"]
    .flatMap(
      (m) =>
        JSON.parse(
          readFileSync("research/v2/results/" + m + "-held.json", "utf8"),
        ).events,
    )
    .filter((t) => t.pipeline === "corrective");
  const s = outcomes(rows);
  assert.deepEqual(
    [s.answered, s.exact, s.passed, s.appropriate, s.wrong, s.invalid],
    [24, 3, 3, 17, 31, 0],
  );
});
