import { useEffect, useState } from "react";
import {
  Orbit,
  Layers,
  ScanSearch,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  Radio,
} from "lucide-react";
import { Run, Trial, fmt, real, group, research, stats } from "./metrics";

export function EvidenceTable({ rows }: { rows: Trial[] }) {
  if (!rows[0]?.verification) return null;
  return (
    <section>
      <header>
        <h2>
          <Layers />
          Verification and cost
        </h2>
        <small>Per model and pipeline · output tokens per trial</small>
      </header>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Series",
                "Claims",
                "Citations valid",
                "Supported",
                "Appropriate abstention",
                "Retried",
                "Tokens",
                "Selection coverage",
                "Selective accuracy",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(group(rows)).map(([k, v]) => {
              const m = research(v);
              return (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{m.n}</td>
                  <td>{fmt(m.valid)}</td>
                  <td>{fmt(m.support)}</td>
                  <td>{fmt(m.abstain)}</td>
                  <td>{fmt(m.retry)}</td>
                  <td>{fmt(m.tokens, "")}</td>
                  <td>{fmt(m.coverage)}</td>
                  <td>{fmt(m.accuracy)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <small>
        Validity checks quotes for A/B and IDs plus quotes for C/D. Support
        requires the reference answer and evidence. Selective accuracy excludes
        abstentions, validation issues and inconsistent triplets. No confidence
        probabilities.
      </small>
    </section>
  );
}
function Trace({ trial }: { trial: Trial }) {
  const [selected, set] = useState(-1);
  const trace = trial.trace ?? [];
  if (!trace.length)
    return <p>Legacy trial · stage timings were not recorded.</p>;
  const step =
    trace[selected] ??
    trace.find((x) => x.status === "failed") ??
    trace.at(-1)!;
  return (
    <>
      <div className="flow">
        {trace.map((s, i) => {
          const Icon =
            s.status === "failed"
              ? AlertCircle
              : s.status === "ok"
                ? CheckCircle2
                : Clock;
          return (
            <button
              className={"stage " + s.status + (step === s ? " focused" : "")}
              key={i}
              onClick={() => set(i)}
            >
              <span>
                <Icon size={16} /> {String(i + 1).padStart(2, "0")}
              </span>
              <b>{s.name}</b>
              <small>
                {s.status} ·{" "}
                {s.ms === null
                  ? "in progress"
                  : s.ms < 0.01
                    ? "<0.01 ms"
                    : s.ms.toFixed(2) + " ms"}
              </small>
            </button>
          );
        })}
      </div>
      <div className="readout">
        <header>
          <b>{step.name}</b>
          <small>{step.at}</small>
        </header>
        <pre>{step.detail || step.status}</pre>
      </div>
    </>
  );
}
function Compare({ trial, rows }: { trial: Trial; rows: Trial[] }) {
  const attempts = trial.attempts ?? [];
  const peer = rows.find(
    (t) =>
      t.model === trial.model &&
      t.case === trial.case &&
      t.repeat === trial.repeat &&
      t.pipeline === (trial.pipeline === "baseline" ? "grounded" : "baseline"),
  );
  return (
    <>
      <div className="halves">
        <div>
          <h3>
            {attempts.length > 1 || trial.fallback
              ? "Initial generation"
              : (peer?.pipeline ?? "Reference")}
          </h3>
          <pre>
            {attempts.length > 1 || trial.fallback
              ? attempts[0]?.response
              : (peer?.response ?? trial.expected)}
          </pre>
        </div>
        <div>
          <h3>
            Final · {trial.pipeline}
            {trial.fallback ? " · system abstention" : ""}
          </h3>
          <pre>{trial.response || "No response"}</pre>
        </div>
      </div>
      <div className="row">
        <small>
          {trial.model} · {trial.case} · {trial.evidence} ·{" "}
          {trial.errors.join(" / ") || "Passed all checks"}
        </small>
      </div>
      {attempts.map((a, i) => (
        <details key={i}>
          <summary>
            Attempt {i + 1} · {a.tokens ?? "—"} tokens ·{" "}
            {a.issues.join(", ") || "No runtime issues"}
          </summary>
          <pre>{a.prompt}</pre>
          <pre>{a.response}</pre>
        </details>
      ))}
    </>
  );
}
export function Mission({
  run,
  url,
  replay,
}: {
  run: Run;
  url: string;
  replay?: (t: Trial) => void;
}) {
  const [live, set] = useState<Trial>(),
    [index, pick] = useState(-1);
  const running = run.status === "running";
  useEffect(() => {
    if (!running) {
      set(undefined);
      return;
    }
    let stop = false;
    const timer = setInterval(async () => {
      try {
        const r = await fetch(url + "/stage/" + run.id);
        if (r.ok) {
          const t = await r.json();
          if (!stop && t.trace) set(t);
        }
      } catch {
        /* history polling surfaces connection errors */
      }
    }, 350);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [running, url, run.id]);
  const rows = run.events;
  const trial =
    index < 0 ? (running && live ? live : rows.at(-1)) : rows[index];
  return (
    <>
      <section className="mission">
        <header>
          <h2>
            <Orbit />
            Execution trace
          </h2>
          <div className="row">
            <select
              aria-label="Trace trial"
              value={index}
              onChange={(e) => pick(+e.target.value)}
            >
              <option value={-1}>
                {running ? "Follow live" : "Latest event"}
              </option>
              {rows.map((t, i) => (
                <option key={i} value={i}>
                  #{i + 1} · {t.case} · {t.pipeline} · {t.failure || "pass"}
                </option>
              ))}
            </select>
          </div>
        </header>
        {trial ? (
          <>
            <div className="row">
              <Radio size={16} className="green" />
              <b>{trial.case}</b>
              <small>
                {trial.pipeline} · {trial.model} ·{" "}
                {trial.ms == null ? "running" : fmt(trial.ms, " ms")}
              </small>
            </div>
            <Trace key={trial.at} trial={trial} />
          </>
        ) : (
          <p>Waiting for first event…</p>
        )}
      </section>
      {trial?.errors && (
        <section>
          <header>
            <h2>Response comparison</h2>
            {replay && (
              <button onClick={() => replay(trial)}>
                Replay <ArrowRight size={14} />
              </button>
            )}
          </header>
          <Compare trial={trial} rows={rows} />
        </section>
      )}
      <EvidenceTable rows={real(run)} />
    </>
  );
}
export function Failures({
  run,
  replay,
}: {
  run: Run;
  replay?: (t: Trial) => void;
}) {
  const all = real(run),
    [filters, set] = useState<Record<string, string>>({}),
    [label, select] = useState(""),
    [at, pick] = useState(0);
  const fields = ["model", "pipeline", "category"] as const;
  const subset = all.filter((t) =>
    fields.every((k) => !filters[k] || t[k] === filters[k]),
  );
  const failures = subset.filter((t) => t.failure);
  const tags = (t: Trial) => t.labels ?? [t.failure];
  const counts = Array.from(new Set(failures.flatMap(tags)))
    .map((name) => ({
      name,
      n: failures.filter((t) => tags(t).includes(name)).length,
    }))
    .sort((a, b) => b.n - a.n);
  const shown = failures.filter((t) => !label || tags(t).includes(label)),
    trial = shown[at] ?? shown[0];
  return (
    <>
      <section>
        <header>
          <h2>
            <ScanSearch />
            Failure patterns
          </h2>
          <small>
            {failures.length} failed / {subset.length} scored ·{" "}
            {fmt(stats(subset).fail)}
          </small>
        </header>
        <div className="row">
          {fields.map((k) => (
            <select
              key={k}
              aria-label={"Filter " + k}
              value={filters[k] ?? ""}
              onChange={(e) => {
                set({ ...filters, [k]: e.target.value });
                select("");
                pick(0);
              }}
            >
              <option value="">All · {k}</option>
              {Array.from(new Set(all.map((t) => t[k])), (x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          ))}
        </div>
        <p>
          Labels can overlap. They identify observed symptoms. A reasoning label
          does not establish internal cause.
        </p>
        {counts.map(({ name, n }) => (
          <button
            key={name}
            className={"pattern " + (label === name ? "on" : "")}
            onClick={() => {
              select(label === name ? "" : name);
              pick(0);
            }}
          >
            <span>{name}</span>
            <div>
              <div style={{ width: (100 * n) / failures.length + "%" }} />
            </div>
            <b>{n}</b>
          </button>
        ))}
      </section>
      {trial ? (
        <section>
          <header>
            <select
              aria-label="Failed trial"
              value={at}
              onChange={(e) => pick(+e.target.value)}
            >
              {shown.map((t, i) => (
                <option value={i} key={i}>
                  {t.case} · {t.model} · {t.pipeline} · {t.repeat}
                </option>
              ))}
            </select>
            {replay && <button onClick={() => replay(trial)}>Replay</button>}
          </header>
          <Compare trial={trial} rows={all} />
          <Trace key={trial.at} trial={trial} />
        </section>
      ) : (
        <section>No matching failures.</section>
      )}
    </>
  );
}
