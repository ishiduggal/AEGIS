import { Outcomes } from "./Outcomes";
import { Mission, Failures, EvidenceTable } from "./Mission";
import { Orbit, ScanSearch } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Layers,
  FlaskConical,
  ScanLine,
  AudioLines,
  History,
  FileChartColumn,
  Settings,
  Plus,
  Box,
  ChevronRight,
  Menu,
  Play,
  RotateCcw,
  Download,
  ArrowUpRight,
  Database,
  RefreshCw,
  PanelLeft,
} from "lucide-react";
import {
  Catalog,
  Config,
  fresh,
  Run,
  Trial,
  real,
  stats,
  fmt,
} from "./metrics";
import { Charts, Board, Metrics, Analysis } from "./charts";
import "./style.css";
const pages = [
  "Overview",
  "Model Arena",
  "Evaluation Studio",
  "Stress Testing Lab",
  "AI Flight Recorder",
  "Experiment History",
  "Research Reports",
  "Settings",
  "AI Mission Control",
  "Failure Intelligence",
];
const icons = [
  LayoutDashboard,
  Layers,
  FlaskConical,
  ScanLine,
  AudioLines,
  History,
  FileChartColumn,
  Settings,
  Orbit,
  ScanSearch,
];
const titles = [
  "Reliability overview",
  "Model Arena",
  "Evaluation Studio",
  "Stress Testing Lab",
  "AI Flight Recorder",
  "Experiment History",
  "Research Reports",
  "Settings",
  "AI Mission Control",
  "Failure Intelligence",
];
const active = (r?: Run) => ["queued", "running"].includes(r?.status ?? "");
const stamp = (s: string) =>
  new Date(s).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const toggle = (values: string[], k: string) =>
  values.includes(k) ? values.filter((x) => x !== k) : [...values, k];
function Pair({ first, second }: { first: Run; second: Run }) {
  const a = stats(real(first)),
    b = stats(real(second));
  const matched =
    first.config.version === second.config.version &&
    JSON.stringify(first.config.cases) ===
      JSON.stringify(second.config.cases) &&
    first.status === "completed" &&
    second.status === "completed";
  return (
    <section>
      <h2>Experiment comparison</h2>
      <p>
        {matched
          ? "Same case list and benchmark version."
          : "Partial runs or differing cases. Interpret with caution."}{" "}
        Pooled across all selected pipelines.
      </p>
      {(["accuracy", "pass", "fail", "mean"] as const).map((metric, i) => {
        const max = i === 3 ? Math.max(a.mean, b.mean) : 100;
        return (
          <div key={metric}>
            <h3>
              {["Accuracy", "Reliability", "Failure rate", "Mean latency"][i]}
            </h3>
            {[a, b].map((v, j) => (
              <div className="row" key={j}>
                <small>{[first, second][j].id.slice(0, 6)}</small>
                <div
                  style={{ flex: 1, background: "#242e39", borderRadius: 4 }}
                >
                  <div
                    style={{
                      height: 9,
                      width: ((100 * v[metric]) / max || 0) + "%",
                      borderRadius: 4,
                      background: j ? "#609bff" : "#38dfb0",
                    }}
                  />
                </div>
                {fmt(v[metric], i === 3 ? " ms" : "%")}
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}
const showcase = import.meta.env.MODE === "showcase";
const navigation = showcase
  ? [0, 8, 9, 1, 4, 6]
  : [0, 8, 1, 2, 3, 4, 9, 5, 6, 7];
const route = () => {
  try {
    const p = pages.indexOf(decodeURI(location.hash.slice(1)));
    return navigation.includes(p) ? p : 0;
  } catch {
    return 0;
  }
};
function App() {
  const [mode, setMode] = useState(
    !showcase && localStorage.getItem("mode") === "demo" ? "demo" : "live",
  );
  const [page, setPage] = useState(route);
  const [open, show] = useState(false);
  useEffect(() => {
    window.onhashchange = () => {
      setPage(route());
      show(false);
      window.scrollTo(0, 0);
    };
  }, []);
  function go(i: number) {
    location.hash = pages[i];
    show(false);
  }
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("content")?.focus();
        }}
      >
        Skip to results
      </a>
      <aside className={open ? "open" : ""}>
        <div className="brand">
          <svg
            width="34"
            height="38"
            viewBox="0 0 34 38"
            fill="none"
            stroke="#38dfb0"
            strokeWidth="2.6"
          >
            <path d="M17 2 32 8 30 23 17 35 4 23 2 8Z" />
            <path d="M9 23 17 9 25 23M13 19h8" />
          </svg>
          AEGIS <small className="edition">2.0</small>
        </div>
        <small className="caps">Workspace</small>
        {navigation.map((i) => {
          const p = pages[i];
          const Icon = icons[i];
          return (
            <a
              key={p}
              href={"#" + p}
              className={page === i ? "selected" : ""}
              onClick={() => show(false)}
              aria-current={page === i ? "page" : undefined}
            >
              <Icon size={18} />
              {p}
            </a>
          );
        })}
        <footer>
          <div className="row">
            <Database size={16} />
            {showcase ? "Read-only edition" : "Local storage"}
          </div>
          <small>
            {showcase ? "No model connection" : "SQLite · " + mode + ".db"}
          </small>
        </footer>
      </aside>
      <main id="content" tabIndex={-1}>
        <div className="top">
          <button
            aria-expanded={open}
            aria-label="Toggle navigation"
            className="mobile"
            onClick={() => show(!open)}
          >
            <Menu size={18} />
          </button>
          <PanelLeft className="desktop" size={17} />
          Workspace <ChevronRight size={14} />
          <b>{pages[page]}</b>
          <div className="switch">
            {["live", "demo"].map((m) => (
              <button
                key={m}
                aria-pressed={m === mode}
                className={m === mode ? "on" : ""}
                onClick={() => {
                  if (!showcase) localStorage.setItem("mode", m);
                  setMode(m);
                }}
              >
                {showcase
                  ? m === "live"
                    ? "Recorded"
                    : "Fixtures"
                  : m === "live"
                    ? "Live"
                    : "Demo"}
              </button>
            ))}
          </div>
        </div>
        <Workspace key={mode} mode={mode} page={page} go={go} />
      </main>
    </>
  );
}
function Workspace({
  mode,
  page,
  go,
}: {
  mode: string;
  page: number;
  go: (i: number) => void;
}) {
  const [catalog, load] = useState<Catalog>(),
    [runs, save] = useState<Run[]>([]),
    [id, pick] = useState(""),
    [error, fail] = useState(""),
    [cfg, edit] = useState<Config>(fresh),
    [busy, wait] = useState(false),
    [search, query] = useState(""),
    [filter, choose] = useState("All"),
    [index, inspect] = useState(0),
    [other, compare] = useState("");
  useEffect(() => {
    query("");
    choose("All");
  }, [page]);
  const cursor = useRef(0),
    sequence = useRef(0);
  const url = "/api/" + mode;
  const sample = mode === "live" ? "recorded.json" : "fixtures.json";
  const run = runs.find((r) => r.id === id) ?? runs[0],
    rows = real(run);
  async function api(path: string, body?: object) {
    const res = await fetch(
      url + path,
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Aegis": "1" },
            body: JSON.stringify(body),
          }
        : {},
    );
    if (!res.ok)
      throw Error(
        "Request failed (" +
          res.status +
          "). Check selections, provider and queue.",
      );
    return res.json();
  }
  async function refresh(all = false) {
    try {
      if (showcase) {
        const res = await fetch("./" + sample);
        if (!res.ok)
          throw Error(
            "Could not load the study. Serve the demo directory over HTTP.",
          );
        const examples: Run[] = await res.json();
        load({
          version: examples[0].config.version,
          cases: [],
          held: [],
          models: {},
        });
        save(examples);
        fail("");
        return;
      }
      if (all) {
        const c: Catalog = await api("/catalog");
        load(c);
        edit((prev) =>
          prev.cases.length
            ? prev
            : {
                ...fresh,
                models: Object.keys(c.models)
                  .filter((m) => !m.startsWith("external/"))
                  .slice(0, 1),
                cases: c.cases
                  .map((x) => x.id)
                  .filter((x) => !c.held.includes(x)),
              },
        );
      }
      const ticket = ++sequence.current;
      const delta: { runs: Run[]; cursor: number } = await api(
        "/updates?after=" + cursor.current,
      );
      if (ticket !== sequence.current) return;
      cursor.current = delta.cursor;
      save((previous) =>
        delta.runs.map((item) => {
          const old = previous.find((r) => r.id === item.id);
          if (!old) return item;
          if (old.status === item.status && !item.events.length) return old;
          return { ...item, events: [...old.events, ...item.events] };
        }),
      );
      fail("");
    } catch (e) {
      fail(String(e));
    }
  }
  const running = runs.some(active);
  useEffect(() => {
    refresh(true);
  }, []);
  useEffect(() => {
    if (showcase) return;
    const t = setInterval(() => refresh(), running ? 900 : 15000);
    return () => clearInterval(t);
  }, [running]);
  function select(key: string) {
    pick(key);
    inspect(0);
    query("");
    choose("All");
  }
  async function submit(cancel?: string) {
    wait(true);
    try {
      const ans = await api(
        cancel ? "/runs/" + cancel + "/cancel" : "/runs",
        cancel ? {} : cfg,
      );
      select(ans.id);
      await refresh();
      if (!cancel) go(8);
    } catch (e) {
      fail(String(e));
    } finally {
      wait(false);
    }
  }
  function replay(r: Run, t?: Trial) {
    const c = r.config;
    edit({
      cases: t ? [t.case] : c.cases,
      models: t ? [t.model] : c.models,
      pipelines: t ? [t.pipeline] : c.pipelines,
      retries: c.retries ?? 1,
      temperature: c.temperature,
      timeout: c.timeout,
      limit: c.limit,
      parent: r.id,
    });
    go(2);
  }
  if (!catalog)
    return (
      <article>
        {error ? (
          <button onClick={() => refresh(true)}>{error} Retry</button>
        ) : (
          <div className="skeleton">Loading workspace…</div>
        )}
      </article>
    );
  const models = Object.keys(catalog.models),
    cases = catalog.cases,
    categories = Array.from(new Set(cases.map((c) => c.category)));
  const visible =
    run?.events
      .map((t, i) => ({ t, i }))
      .filter(
        ({ t }) =>
          (filter === "All" ||
            (filter === "Failures" ? t.failure : filter === t.pipeline)) &&
          (t.case + " " + t.model + " " + t.failure + " " + t.response)
            .toLowerCase()
            .includes(search.toLowerCase()),
      ) ?? [];
  const trial = visible.find((v) => v.i === index)?.t ?? visible[0]?.t;
  const second = runs.find((r) => r.id === other && r.id !== run?.id);
  const picker = run && (
    <select
      aria-label="Selected experiment"
      value={run.id}
      onChange={(e) => select(e.target.value)}
    >
      {runs.map((r) => (
        <option key={r.id} value={r.id}>
          {r.config.models.join(", ")} ·{" "}
          {showcase
            ? r.id
            : r.config.cases.length + " cases · " + r.id.slice(0, 6)}
        </option>
      ))}
    </select>
  );
  const empty = (
    <section className="empty">
      <FlaskConical />
      <h2>{run ? "No scored trials yet" : "Start your first experiment"}</h2>
      <p>
        {run
          ? "Open Mission Control to inspect the current stage or a simulated deadline."
          : "Choose a model in Evaluation Studio, or select Demo and start a fixture run without Ollama."}
      </p>
      <button onClick={() => go(2)}>Open Evaluation Studio</button>
    </section>
  );
  const exports = showcase ? (
    <a className="button" href={"./" + sample} download>
      Download {mode === "live" ? "all records" : "fixtures"} · JSON
    </a>
  ) : (
    run && (
      <div className="row">
        {["json", "csv"].map((f) => (
          <a
            className="button"
            key={f}
            href={url + "/runs/" + run.id + "/" + f}
          >
            <Download size={15} />
            {f.toUpperCase()}
          </a>
        ))}
      </div>
    )
  );
  return (
    <article>
      {showcase && page === 0 && mode === "live" && (
        <section className="launch">
          <div>
            <div className="eyebrow">
              AEGIS &nbsp; / &nbsp; AI RELIABILITY &amp; INTELLIGENCE LAB
            </div>
            <h2>
              Don’t just build AI. <em>Prove that it works.</em>
            </h2>
            <p>
              Three models. Four pipelines. Inspect 288 held-out trials, from
              the first prompt to the final decision.
            </p>
            <div className="row">
              <a className="button" href="#AI Mission Control">
                Explore Mission Control ↗
              </a>
              <a
                className="button"
                href="./AEGIS-report.pdf"
                target="_blank"
                rel="noopener"
              >
                Research report ↗
              </a>
              <a
                className="button"
                href="https://github.com/ishiduggal/AEGIS"
                target="_blank"
                rel="noopener"
              >
                GitHub ↗
              </a>
            </div>
          </div>
          <div className="finding">
            <strong>
              17 <span>/ 20</span>
            </strong>
            <p>
              corrective passes came from abstaining. Only three were
              substantive answers.
            </p>
            <small>All three models · 72 corrective trials</small>
          </div>
        </section>
      )}
      {showcase && mode === "live" && (
        <div className="recorded">
          Recorded study · Local Ollama responses to synthetic questions. No
          inference runs in this browser.
        </div>
      )}
      {mode === "demo" && (
        <div className="notice">
          {showcase
            ? "Fixture playback · Precomputed simulation. No model calls."
            : "Demo mode · Deterministic fixtures only."}{" "}
          Timings reflect fixture execution.
        </div>
      )}
      {error && (
        <div role="alert">
          {error} <button onClick={() => refresh(true)}>Retry</button>
        </div>
      )}
      <header className="heading">
        <div>
          <h1>{titles[page]}</h1>
          <div className="row sub">
            <i />{" "}
            {mode === "live"
              ? showcase
                ? "Held-out suite · 24 cases"
                : models.length + " models available"
              : "Fixture provider"}{" "}
            <span>·</span> Benchmark v
            {([0, 1, 4, 6, 8, 9].includes(page) && run?.config.version) ||
              catalog.version}
          </div>
        </div>
        <div className="row">
          {[0, 1, 4, 6, 8, 9].includes(page) && picker}
          {!showcase && page !== 2 && (
            <button
              className="primary"
              onClick={() => {
                edit({
                  ...fresh,
                  models: models
                    .filter((m) => !m.startsWith("external/"))
                    .slice(0, 1),
                  cases: cases
                    .map((c) => c.id)
                    .filter((x) => !catalog.held.includes(x)),
                });
                go(2);
              }}
            >
              <Plus size={17} />
              New experiment
            </button>
          )}
        </div>
      </header>
      {run && [0, 1, 4, 6, 8, 9].includes(page) && (
        <div className="status" role="status">
          <b className={run.status === "completed" ? "green" : ""}>
            {run.status}
          </b>{" "}
          · {run.events.length} / {run.total} events ·{" "}
          {showcase ? "Archived" : stamp(run.created)}{" "}
          {active(run) && (
            <>
              <progress value={run.events.length} max={run.total} />
              <button disabled={busy} onClick={() => submit(run.id)}>
                Cancel
              </button>
            </>
          )}
        </div>
      )}
      {page === 8 &&
        (run ? (
          <Mission
            key={run.id}
            run={run}
            url={url}
            replay={showcase ? undefined : (t) => replay(run, t)}
          />
        ) : (
          empty
        ))}
      {page === 9 &&
        (run ? (
          <Failures
            key={run.id}
            run={run}
            replay={showcase ? undefined : (t) => replay(run, t)}
          />
        ) : (
          empty
        ))}
      {page === 0 &&
        (rows.length ? (
          <>
            <Metrics rows={rows} />
            <Charts rows={rows} />
            <Board rows={rows} />
            <Outcomes rows={rows} />
            <EvidenceTable rows={rows} />
            <Analysis rows={rows} runs={runs} />
          </>
        ) : (
          empty
        ))}
      {page === 1 && (
        <>
          <section>
            <h2>Compare experiments</h2>
            <p>
              Select another run to compare settings and results. Check case
              coverage before interpreting differences.
            </p>
            <select
              aria-label="Comparison run"
              value={second?.id ?? ""}
              onChange={(e) => compare(e.target.value)}
            >
              <option value="">Select comparison</option>
              {runs
                .filter((r) => r !== run)
                .map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.config.models.join(", ")} · {r.config.cases.length} cases
                    · {r.id.slice(0, 6)}
                  </option>
                ))}
            </select>
          </section>
          {second && <Pair first={run} second={second} />}
          {[run, second].map(
            (r) =>
              r && (
                <div key={r.id} className="stack">
                  <details>
                    <summary>
                      {r.config.models.join(", ")} · {r.config.cases.length}{" "}
                      cases · {r.id.slice(0, 6)} · T {r.config.temperature} ·{" "}
                      {r.config.cases.length} cases · {r.config.limit} tokens
                    </summary>
                    <pre>{JSON.stringify(r.config, null, 2)}</pre>
                  </details>
                  {real(r).length > 0 && (
                    <>
                      <Board rows={real(r)} />
                      <Charts rows={real(r)} />
                    </>
                  )}
                </div>
              ),
          )}
          {!run && empty}
        </>
      )}
      {page === 2 && (
        <>
          <section>
            <header>
              <h2>Models · up to four</h2>
              <button onClick={() => refresh(true)}>
                <RefreshCw size={14} />
                Discover
              </button>
            </header>
            {!models.length && (
              <p>
                No local models detected. Start Ollama and pull a model, or
                select Demo above.
              </p>
            )}
            {cfg.parent && (
              <p>
                Replay of {cfg.parent.slice(0, 6)} · Check the active model
                digest in Settings.
              </p>
            )}
            <div className="row">
              {Array.from(new Set([...models, ...cfg.models])).map((m) => (
                <label key={m}>
                  <input
                    type="checkbox"
                    checked={cfg.models.includes(m)}
                    onChange={() =>
                      edit({ ...cfg, models: toggle(cfg.models, m) })
                    }
                  />
                  {m}
                  {!models.includes(m) && " (unavailable)"}
                </label>
              ))}
            </div>
            {cfg.models.some((m) => m.startsWith("external/")) && (
              <p>
                External selection sends benchmark prompts and passages to the
                configured service.
              </p>
            )}
            <h3>Pipelines</h3>
            <div className="row">
              {["baseline", "grounded", "strict", "corrective"].map((p) => (
                <label key={p}>
                  <input
                    type="checkbox"
                    checked={cfg.pipelines.includes(p)}
                    onChange={() =>
                      edit({ ...cfg, pipelines: toggle(cfg.pipelines, p) })
                    }
                  />
                  {p}
                </label>
              ))}
            </div>
            <p>
              Baseline receives all records. Grounded retrieves two passages and
              validates a JSON envelope. Strict requires source IDs for document
              answers. Corrective retries runtime violations and can abstain.
            </p>
            <div className="row">
              {(["temperature", "timeout", "limit", "retries"] as const).map(
                (k, i) => (
                  <label key={k}>
                    {
                      [
                        "Temperature",
                        "Timeout (s)",
                        "Token limit",
                        "Max repairs",
                      ][i]
                    }
                    <input
                      type="number"
                      min={[0, 1, 8, 0][i]}
                      max={[2, 180, 512, 2][i]}
                      step={i ? 1 : 0.1}
                      value={cfg[k]}
                      onChange={(e) => edit({ ...cfg, [k]: +e.target.value })}
                    />
                  </label>
                ),
              )}
            </div>
          </section>
          <section>
            <header>
              <h2>
                Case selection · {cfg.cases.length}{" "}
                <small>
                  {cfg.cases.filter((k) => catalog.held.includes(k)).length}{" "}
                  held-out
                </small>
              </h2>
              <button
                onClick={() =>
                  edit({
                    ...cfg,
                    cases: cfg.cases.length ? [] : cases.map((c) => c.id),
                  })
                }
              >
                {cfg.cases.length ? "Clear" : "Select all"}
              </button>
            </header>
            <div className="row">
              <button
                onClick={() =>
                  edit({
                    ...cfg,
                    cases: cases
                      .filter((c) => !catalog.held.includes(c.id))
                      .map((c) => c.id),
                  })
                }
              >
                Development only
              </button>
              <button onClick={() => edit({ ...cfg, cases: catalog.held })}>
                Held-out only
              </button>
              {categories.map((k) => {
                const list = cases
                    .filter((c) => c.category === k)
                    .map((c) => c.id),
                  n = list.filter((x) => cfg.cases.includes(x)).length;
                return (
                  <button
                    key={k}
                    className={n ? "on" : ""}
                    onClick={() =>
                      edit({
                        ...cfg,
                        cases: n
                          ? cfg.cases.filter((x) => !list.includes(x))
                          : [...cfg.cases, ...list],
                      })
                    }
                  >
                    {k} · {n}/{list.length}
                  </button>
                );
              })}
            </div>
            <p>
              {cfg.cases.some((k) => catalog.held.includes(k)) &&
                cfg.cases.some((k) => !catalog.held.includes(k)) && (
                  <strong>
                    Mixed splits. Use separate runs for research.{" "}
                  </strong>
                )}
              Consistency repeats each question three times. Timeouts are
              simulated and excluded from analytics.
            </p>
            <button
              className="primary"
              disabled={
                busy ||
                !Number.isInteger(cfg.retries) ||
                cfg.retries < 0 ||
                cfg.retries > 2 ||
                !cfg.models.length ||
                cfg.models.length > 4 ||
                cfg.models.some((m) => !models.includes(m)) ||
                !cfg.pipelines.length ||
                !cfg.cases.length ||
                cfg.temperature < 0 ||
                cfg.temperature > 2 ||
                cfg.timeout < 1 ||
                cfg.timeout > 180 ||
                cfg.limit < 8 ||
                cfg.limit > 512 ||
                !Number.isInteger(cfg.limit) ||
                !Number.isInteger(cfg.timeout)
              }
              onClick={() => submit()}
            >
              <Play size={15} />
              Run experiment
            </button>
          </section>
        </>
      )}
      {page === 3 && (
        <section>
          <h2>{cases.length} synthetic cases</h2>
          <p>
            Template-based probes with exact reference answers. These cases do
            not measure general intelligence.
          </p>
          <input
            placeholder="Search cases"
            aria-label="Search cases"
            value={search}
            onChange={(e) => query(e.target.value)}
          />
          {cases
            .filter((c) =>
              (c.id + " " + c.question)
                .toLowerCase()
                .includes(search.toLowerCase()),
            )
            .map((c) => (
              <details key={c.id}>
                <summary>
                  {c.id} · {c.question}
                </summary>
                <pre>
                  {c.docs.join("\n")}
                  {"\nExpected → " +
                    c.expected +
                    "\nGold passage → " +
                    (c.gold || "None")}
                </pre>
                <button
                  onClick={() => {
                    edit({ ...cfg, cases: [c.id], parent: null });
                    go(2);
                  }}
                >
                  Configure case <ArrowUpRight size={14} />
                </button>
              </details>
            ))}
        </section>
      )}
      {page === 4 &&
        (run ? (
          <section>
            <header>
              <input
                placeholder="Search events"
                aria-label="Search events"
                value={search}
                onChange={(e) => query(e.target.value)}
              />
              <select
                aria-label="Event filter"
                value={filter}
                onChange={(e) => choose(e.target.value)}
              >
                {[
                  "All",
                  "Failures",
                  "baseline",
                  "grounded",
                  "strict",
                  "corrective",
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </header>
            <div className="split">
              <div className="list">
                {visible.map(({ t, i }) => (
                  <button
                    className={trial === t ? "on" : ""}
                    key={i}
                    onClick={() => inspect(i)}
                  >
                    <span>
                      #{i + 1} {t.case}
                      <small>
                        {t.pipeline} · {fmt(t.ms, " ms")}
                      </small>
                    </span>
                    <b className={t.failure ? "red" : "green"}>
                      {t.failure || "pass"}
                    </b>
                  </button>
                ))}
              </div>
              {trial ? (
                <div>
                  <header>
                    <h2>{trial.case}</h2>
                    {!showcase && (
                      <button onClick={() => replay(run, trial)}>
                        <RotateCcw size={15} />
                        Replay
                      </button>
                    )}
                  </header>
                  <small>
                    {trial.at} · {trial.model} · {trial.pipeline} · repeat{" "}
                    {trial.repeat}
                  </small>
                  <p>
                    {trial.simulated ? "Simulated timeout" : trial.evidence} ·{" "}
                    {trial.errors.join(" · ") || "Passed"}
                  </p>
                  {Object.entries({
                    "Input prompt": trial.prompt,
                    "Supplied evidence": trial.docs.join("\n"),
                    "Model response": trial.response,
                    "Reference answer": trial.expected,
                    Configuration: JSON.stringify(
                      { ...run.config, cases: [trial.case] },
                      null,
                      2,
                    ),
                  }).map(([k, v]) => (
                    <div key={k}>
                      <h3>{k}</h3>
                      <pre>{v || "—"}</pre>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No matching events.</p>
              )}
            </div>
          </section>
        ) : (
          empty
        ))}
      {page === 5 &&
        (runs.length
          ? runs.map((r) => (
              <section key={r.id}>
                <header>
                  <h2>
                    {r.config.models.join(", ")} · {r.config.cases.length} cases
                    · {r.id.slice(0, 6)}
                  </h2>
                  <small>
                    {stamp(r.created)} · {r.status} · {r.events.length}/
                    {r.total}
                  </small>
                </header>
                <div className="row">
                  <button
                    onClick={() => {
                      select(r.id);
                      go(0);
                    }}
                  >
                    Overview
                  </button>
                  <button
                    onClick={() => {
                      select(r.id);
                      go(4);
                    }}
                  >
                    Inspect
                  </button>
                  <button onClick={() => replay(r)}>Replay run</button>
                  {active(r) && (
                    <button onClick={() => submit(r.id)}>Cancel</button>
                  )}
                </div>
              </section>
            ))
          : empty)}
      {page === 6 &&
        (run ? (
          <>
            <section>
              <header>
                <h2>Experiment report</h2>
                {exports}
              </header>
              <p>
                {run.id} · benchmark {run.config.version} · {rows.length} scored
                trials · {run.events.length - rows.length} simulations
              </p>
              <p>
                Rule-based scoring · {stats(rows).claims} scorable claims.
                Reliability requires both correct content and valid evidence
                where applicable. Missing denominators display as —.
              </p>
              <details>
                <summary>Run configuration</summary>
                <pre>{JSON.stringify(run.config, null, 2)}</pre>
              </details>
            </section>
            {rows.length > 0 && (
              <>
                <Board rows={rows} />
                <Outcomes rows={rows} />
                <EvidenceTable rows={rows} />
                <Analysis rows={rows} runs={runs} />
              </>
            )}
          </>
        ) : (
          empty
        ))}
      {page === 7 && (
        <section>
          <header>
            <h2>
              <Box />
              Provider settings
            </h2>
            <button onClick={() => refresh(true)}>Rediscover models</button>
          </header>
          <p>
            Use the Live / Demo switch to set the default workspace on this
            browser. Data stays separate. Configure endpoints and credentials
            through server environment variables only.
          </p>
          <pre>{JSON.stringify(catalog.models, null, 2)}</pre>
          <p>
            Run one server worker. Experiments queue serially. Local records
            include prompts and responses. Stop the service before archiving or
            removing data/{mode}.db.
          </p>
          <a className="button" href="/docs">
            REST API documentation <ArrowUpRight size={15} />
          </a>
        </section>
      )}
    </article>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
