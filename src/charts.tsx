import {
  Activity,
  Crosshair,
  Timer,
  ShieldCheck,
  TriangleAlert,
  ChartNoAxesCombined,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
} from "recharts";
import { Trial, Run, stats, group, fmt, real } from "./metrics";
import { useState } from "react";
const colors = [
  "#38dfb0",
  "#609bff",
  "#bc96ff",
  "#ffbc65",
  "#ed83ab",
  "#a9db68",
  "#74d9ff",
  "#e37767",
  "#a9a9ea",
  "#ddcd81",
  "#78e9f7",
  "#db90a1",
  "#84c78b",
  "#eda579",
  "#8fa6de",
  "#bf53cc",
];
const tip = (
  <Tooltip
    contentStyle={{
      background: "#141b24",
      border: "1px solid #354050",
      borderRadius: 8,
    }}
    cursor={{ stroke: "#465266", fill: "#ffffff06" }}
  />
);
const axis = {
  tickLine: false,
  axisLine: false,
  stroke: "#909caf",
  fontSize: 11,
};
export function Metrics({ rows }: { rows: Trial[] }) {
  const m = stats(rows);
  return (
    <div className="cards">
      {(
        [
          [
            "Accuracy",
            Crosshair,
            "accuracy",
            fmt(m.accuracy),
            rows.filter((e) => e.correct).length + " correct",
          ],
          [
            "Reliability",
            ShieldCheck,
            "pass",
            fmt(m.pass),
            rows.filter((e) => !e.failure).length + " passed",
          ],
          [
            "Avg. latency",
            Timer,
            "mean",
            fmt(m.mean, " ms"),
            "P95 " + fmt(m.p95, " ms"),
          ],
          [
            "Failure rate",
            TriangleAlert,
            "fail",
            fmt(m.fail),
            rows.filter((e) => e.failure).length + " failed",
          ],
        ] as const
      ).map(([label, Icon, key, value, detail], i) => {
        const color = [colors[0], colors[1], colors[2], "#ff827d"][i];
        const data = Array.from(
          { length: Math.min(24, rows.length) },
          (_, j) => ({
            v: stats(
              rows.slice(
                0,
                Math.ceil(((j + 1) * rows.length) / Math.min(24, rows.length)),
              ),
            )[key],
          }),
        );
        return (
          <section className="kpi" key={key}>
            <div className="row">
              <Icon size={17} color={color} />
              {label}
            </div>
            <strong>{value}</strong>
            <small>
              {detail} · {m.n} trials
            </small>
            <div className="spark" title="Cumulative metric">
              <ResponsiveContainer>
                <AreaChart data={data}>
                  <YAxis hide domain={["dataMin", "dataMax"]} />
                  <Area
                    isAnimationActive={false}
                    dataKey="v"
                    stroke={color}
                    strokeWidth={1.7}
                    fill={color}
                    fillOpacity={0.07}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        );
      })}
    </div>
  );
}
export function Charts({ rows }: { rows: Trial[] }) {
  const [metric, set] = useState("Latency");
  const groups = Object.entries(group(rows));
  const series = groups.map(([, v]) => v);
  const data = Array.from(
    { length: Math.max(...series.map((s) => s.length)) },
    (_, i) =>
      Object.assign(
        { x: i + 1 },
        ...series.map((s, j) => ({
          ["s" + j]: s[i]
            ? metric === "Latency"
              ? +s[i].ms.toFixed(2)
              : +stats(s.slice(0, i + 1)).accuracy.toFixed(1)
            : undefined,
        })),
      ),
  );
  const radar = [
    "Accuracy",
    "Reliability",
    "Consistency",
    "Support",
    "Valid JSON",
  ].map((label, i) => ({
    label,
    ...Object.fromEntries(
      series.map((s, j) => {
        const m = stats(s);
        return [
          "s" + j,
          +[
            m.accuracy,
            m.pass,
            m.consistent,
            100 - m.risk,
            stats(s.filter((t) => t.category === "json")).pass,
          ][i].toFixed(1),
        ];
      }),
    ),
  }));
  const missing = radar.some((d) => Object.values(d).some(Number.isNaN));
  const single = new Set(rows.map((t) => t.model)).size === 1;
  return (
    <>
      <div className="charts">
        <section>
          <header>
            <h2>
              <Activity />
              {metric === "Latency"
                ? "Response latency"
                : "Cumulative accuracy"}
            </h2>
            <select
              aria-label="Chart metric"
              value={metric}
              onChange={(e) => set(e.target.value)}
            >
              <option>Latency</option>
              <option>Accuracy</option>
            </select>
          </header>
          <div className="legend">
            {groups.map(([k, v], i) => (
              <span key={k}>
                <i style={{ background: colors[i] }} />
                {single ? v[0].pipeline : k}
              </span>
            ))}
            <small>Trial index · {metric === "Latency" ? "ms" : "%"}</small>
          </div>
          <div className="plot">
            <ResponsiveContainer>
              <AreaChart data={data} margin={{ top: 12, right: 12, left: -12 }}>
                <defs>
                  {groups.map(([k], i) => (
                    <linearGradient
                      id={"g" + i}
                      key={k}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={colors[i]}
                        stopOpacity=".25"
                      />
                      <stop
                        offset="100%"
                        stopColor={colors[i]}
                        stopOpacity="0"
                      />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="#28313d"
                  strokeDasharray="4 4"
                />
                <XAxis {...axis} dataKey="x" minTickGap={24} />
                <YAxis {...axis} />
                {tip}
                {groups.map(([k], i) => (
                  <Area
                    key={k}
                    name={k}
                    type="linear"
                    isAnimationActive={false}
                    dataKey={"s" + i}
                    stroke={colors[i]}
                    dot={data.length === 1}
                    strokeWidth={1.7}
                    fill={"url(#g" + i + ")"}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section>
          <h2>
            <ChartNoAxesCombined />
            Reliability profile
          </h2>
          {missing ? (
            <div className="passbars">
              <small>Full pass rate by pipeline</small>
              {groups.map(([k, v], i) => (
                <div key={k}>
                  <header>
                    <span>{single ? v[0].pipeline : k}</span>
                    <b>{fmt(stats(v).pass)}</b>
                  </header>
                  <div>
                    <div
                      style={{
                        width: stats(v).pass + "%",
                        background: colors[i],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="radar">
              <ResponsiveContainer>
                <RadarChart data={radar} outerRadius="65%">
                  <PolarGrid stroke="#344253" />
                  <PolarAngleAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#b3bed1" }}
                  />
                  <PolarRadiusAxis
                    tick={false}
                    axisLine={false}
                    domain={[0, 100]}
                  />
                  {groups.map(([k], i) => (
                    <Radar
                      key={k}
                      name={k}
                      isAnimationActive={false}
                      dataKey={"s" + i}
                      stroke={colors[i]}
                      fill={colors[i]}
                      fillOpacity={0.15}
                      strokeWidth={2}
                    />
                  ))}
                  {tip}
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
export function Board({ rows }: { rows: Trial[] }) {
  return (
    <section>
      <header>
        <h2>Model leaderboard</h2>
        <small>Ranked by reliability</small>
      </header>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Model / pipeline",
                "Trials",
                "Accuracy",
                "Reliability",
                "Failure",
                "Avg. ms",
                "Tok/s",
                "Consistency",
                "Claim risk",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(group(rows))
              .map(([k, v], i) => ({ k, i, ...stats(v) }))
              .sort((a, b) => b.pass - a.pass)
              .map((m) => (
                <tr key={m.k}>
                  <td>
                    <i style={{ background: colors[m.i] }} />
                    {m.k}
                  </td>
                  <td>{m.n}</td>
                  <td>{fmt(m.accuracy)}</td>
                  <td className="green">{fmt(m.pass)}</td>
                  <td>{fmt(m.fail)}</td>
                  <td>{fmt(m.mean, "")}</td>
                  <td>{fmt(m.speed, "")}</td>
                  <td>{fmt(m.consistent)}</td>
                  <td>{fmt(m.risk)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <small>
        Claim risk estimates unsupported or contradictory claims among scorable
        claims. Rule-based checks cannot verify factuality.
      </small>
    </section>
  );
}
export function Analysis({ rows, runs }: { rows: Trial[]; runs: Run[] }) {
  const buckets = [100, 250, 500, 1000, 2000, Infinity];
  const hist = buckets.map((b, i) => ({
    x: ["≤100", "101–250", "251–500", "501–1k", "1–2k", ">2k"][i],
    Trials: rows.filter((t) => t.ms <= b && t.ms > (buckets[i - 1] ?? -1))
      .length,
  }));
  const trend = runs
    .filter((r) => real(r).length)
    .slice(0, 12)
    .reverse()
    .map((r) => ({
      x: r.id.slice(0, 5),
      Accuracy: +stats(real(r)).accuracy.toFixed(2),
    }));
  return (
    <>
      <div className="halves">
        {[hist, trend].map((data, i) => (
          <section key={i}>
            <h2>{i ? "Run accuracy · %" : "Latency distribution · ms"}</h2>
            <div className="plot">
              <ResponsiveContainer>
                <BarChart data={[...data]}>
                  <XAxis {...axis} dataKey="x" />
                  <YAxis {...axis} />
                  {tip}
                  <Bar
                    dataKey={i ? "Accuracy" : "Trials"}
                    fill={colors[i]}
                    maxBarSize={42}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        ))}
      </div>
      <section>
        <h2>Failure heatmap · counts</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                {["Answer", "Citation", "Schema", "Provider", "Timeout"].map(
                  (f) => (
                    <th key={f}>{f}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {Array.from(new Set(rows.map((t) => t.category)), (cat) => (
                <tr key={cat}>
                  <td>{cat}</td>
                  {["answer", "citation", "schema", "provider", "timeout"].map(
                    (f) => {
                      const s = rows.filter((t) => t.category === cat),
                        n = s.filter((t) => t.failure === f).length;
                      return (
                        <td
                          key={f}
                          style={{
                            background:
                              "rgba(240,95,87," + (n / s.length) * 0.55 + ")",
                          }}
                        >
                          {n}
                        </td>
                      );
                    },
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
