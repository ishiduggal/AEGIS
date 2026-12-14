export type Case = {
  id: string;
  category: string;
  question: string;
  expected: string;
  docs: string[];
  gold: string;
  repeats: number;
};
export type Catalog = {
  held: string[];
  version: string;
  models: Record<string, string>;
  cases: Case[];
};
export type Stage = {
  name: string;
  at: string;
  ms: number | null;
  status: string;
  detail: string;
};
export type Trial = {
  trace?: Stage[];
  split?: string;
  labels?: string[];
  retries?: number;
  fallback?: boolean;
  attempts?: {
    prompt: string;
    response: string;
    issues: string[];
    tokens: number | null;
  }[];
  verification?: {
    abstain: boolean;
    valid: boolean | null;
    issues: string[];
    quote: string;
    source: string;
  };

  model: string;
  case: string;
  pipeline: string;
  repeat: number;
  category: string;
  prompt: string;
  docs: string[];
  at: string;
  simulated: boolean;
  correct: boolean;
  answer: string;
  failure: string;
  evidence: string;
  response: string;
  errors: string[];
  tokens: number | null;
  ms: number;
  expected: string;
};
export type Config = {
  models: string[];
  pipelines: string[];
  cases: string[];
  retries: number;
  temperature: number;
  timeout: number;
  limit: number;
  parent: string | null;
};
export type Run = {
  id: string;
  created: string;
  status: string;
  total: number;
  config: Config & {
    version: string;
    mode: string;
    digests: Record<string, string>;
  };
  events: Trial[];
};
export const fresh: Config = {
  models: [],
  pipelines: ["baseline", "grounded", "strict", "corrective"],
  cases: [],
  retries: 1,
  temperature: 0,
  timeout: 30,
  limit: 96,
  parent: null,
};
export const group = (e: Trial[]) =>
  e.reduce<Record<string, Trial[]>>((acc, t) => {
    (acc[t.model + " · " + t.pipeline] ??= []).push(t);
    return acc;
  }, {});
export const fmt = (x: number, s = "%") =>
  Number.isFinite(x) ? x.toFixed(1) + s : "—";
export const real = (r?: Run) => r?.events.filter((t) => !t.simulated) ?? [];
export function stats(e: Trial[]) {
  const n = e.length,
    rate = (f: (v: Trial) => boolean) => (100 * e.filter(f).length) / n;
  const times = e.map((v) => v.ms).sort((a, b) => a - b);
  const claims = e.filter((v) => v.evidence !== "unverifiable");
  const repeats = Object.values(group(e))
    .flatMap((rows) =>
      Array.from(
        new Set(
          rows.filter((t) => t.category === "consistency").map((t) => t.case),
        ),
        (key) => rows.filter((t) => t.case === key),
      ),
    )
    .filter((g) => g.length === 3);
  const timed = e.filter((t) => t.tokens != null);
  return {
    n,
    accuracy: rate((v) => v.correct),
    pass: rate((v) => !v.failure),
    fail: rate((v) => !!v.failure),
    mean: times.reduce((a, b) => a + b, 0) / n,
    p95: times[Math.ceil(0.95 * n) - 1],
    speed:
      (1000 * timed.reduce((a, t) => a + t.tokens!, 0)) /
      timed.reduce((a, t) => a + t.ms, 0),
    risk:
      (100 * claims.filter((t) => t.evidence !== "supported").length) /
      claims.length,
    claims: claims.length,
    consistent:
      (100 *
        repeats.filter((g) =>
          g.every(
            (t) =>
              t.answer.trim() &&
              t.answer.trim().toLowerCase() ===
                g[0].answer.trim().toLowerCase(),
          ),
        ).length) /
      repeats.length,
  };
}

// Selection uses observable signals only. Never consult the benchmark oracle here.
export function selective(rows: Trial[]) {
  const accepted = rows.filter((t) => {
    const v = t.verification;
    if (!v || v.abstain || v.issues.length || !t.answer.trim()) return false;
    if (t.category !== "consistency") return true;
    const siblings = rows.filter(
      (r) =>
        r.case === t.case && r.model === t.model && r.pipeline === t.pipeline,
    );
    return (
      siblings.length === 3 &&
      siblings.every(
        (r) => r.answer.trim().toLowerCase() === t.answer.trim().toLowerCase(),
      )
    );
  });
  return {
    coverage: (100 * accepted.length) / rows.length,
    accuracy: stats(accepted).accuracy,
  };
}
export function research(rows: Trial[]) {
  const claims = rows.filter((t) => t.verification?.valid != null);
  const unknown = rows.filter((t) => t.expected === "UNKNOWN");
  const pct = (v: Trial[], pred: (t: Trial) => boolean) =>
    (100 * v.filter(pred).length) / v.length;
  return {
    valid: pct(claims, (t) => !!t.verification?.valid),
    support: pct(claims, (t) => t.evidence === "supported"),
    n: claims.length,
    abstain: pct(unknown, (t) => !!t.verification?.abstain),
    retry: pct(rows, (t) => !!t.retries),
    tokens: rows.every((t) => t.tokens != null)
      ? rows.reduce((s, t) => s + t.tokens!, 0) / rows.length
      : NaN,
    ...selective(rows),
  };
}

export function outcomes(rows: Trial[]) {
  const abstains = (t: Trial) =>
    t.answer.trim().toLowerCase().replace(/\.+$/, "") === "unknown";
  const answered = rows.filter((t) => t.answer.trim() && !abstains(t));
  const withheld = rows.filter(abstains);
  return {
    n: rows.length,
    answered: answered.length,
    coverage: (100 * answered.length) / rows.length,
    conditional:
      (100 * answered.filter((t) => t.correct).length) / answered.length,
    exact: answered.filter((t) => t.correct).length,
    passed: answered.filter((t) => !t.failure).length,
    appropriate: withheld.filter((t) => t.expected === "UNKNOWN").length,
    wrong: withheld.filter((t) => t.expected !== "UNKNOWN").length,
    invalid: rows.length - answered.length - withheld.length,
  };
}
