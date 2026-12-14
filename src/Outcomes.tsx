import { group, Trial, fmt, outcomes } from "./metrics";
import { BookOpen } from "lucide-react";
export function Outcomes({ rows }: { rows: Trial[] }) {
  return (
    <section>
      <header>
        <h2>
          <BookOpen />
          Answer coverage
        </h2>
        <small>Abstentions are scored separately</small>
      </header>
      <div
        className="scroll"
        tabIndex={0}
        aria-label="Answer and abstention outcomes"
      >
        <table>
          <thead>
            <tr>
              {[
                "Model · pipeline",
                "Answered",
                "Coverage",
                "Correct answers",
                "Answer accuracy",
                "Answer passes",
                "Right abstentions",
                "Wrong abstentions",
                "Unparsed / empty",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(group(rows)).map(([k, v]) => {
              const m = outcomes(v);
              return (
                <tr key={k}>
                  <td>{k}</td>
                  <td>
                    {m.answered}/{m.n}
                  </td>
                  <td>{fmt(m.coverage)}</td>
                  <td>{m.exact}</td>
                  <td>{fmt(m.conditional)}</td>
                  <td>{m.passed}</td>
                  <td>{m.appropriate}</td>
                  <td>{m.wrong}</td>
                  <td>{m.invalid}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <details>
        <summary>How to read the metrics</summary>
        <p>
          Coverage counts nonempty parsed answers other than UNKNOWN. Answer
          accuracy counts exact matches among those answers. Answer passes also
          require valid evidence when applicable.
        </p>
        <p>
          Overall accuracy includes appropriate abstentions. Reliability counts
          all full passes, including valid abstentions. Wrong abstentions always
          fail. Missing denominators display as —. Selection coverage uses a
          separate runtime filter.
        </p>
        <p>
          On the 24 held-out questions, always abstaining would pass six.
          Compare substantive answers as well as total passes. Citation checks
          cannot establish factual truth.
        </p>
      </details>
    </section>
  );
}
