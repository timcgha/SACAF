import type { Answers, SacafData } from "../types";
import {
  BENCHMARK_SOURCE,
  PEER_BENCHMARKS,
  deltaLabel,
} from "../lib/benchmarks";
import { formatScore, overallAverage, tierAverage } from "../lib/scoring";

interface BenchmarkTableProps {
  data: SacafData;
  answers: Answers;
}

export function BenchmarkTable({ data, answers }: BenchmarkTableProps) {
  const overall = overallAverage(data.questions, answers);
  const rows = PEER_BENCHMARKS.map((row) => {
    const yours =
      row.measure === "Overall"
        ? overall
        : tierAverage(row.measure, data.questions, answers);
    return {
      ...row,
      yours,
      vsSaudi: deltaLabel(yours, row.saudi),
      vsGlobal: deltaLabel(yours, row.global),
    };
  });

  return (
    <section className="section-block benchmark-block" aria-labelledby="benchmarks">
      <h2 id="benchmarks">Peer benchmarks</h2>
      <p className="intro">{BENCHMARK_SOURCE}</p>

      <div className="benchmark-cards" aria-label="Peer benchmarks by measure">
        {rows.map((row) => (
          <article
            key={row.measure}
            className={`benchmark-card${row.measure === "Overall" ? " is-overall" : ""}`}
          >
            <header className="benchmark-card-head">
              <h3>{row.measure}</h3>
              <p className="benchmark-yours">
                <span className="benchmark-yours-label">Your score</span>
                <span className="benchmark-yours-value">{formatScore(row.yours)}</span>
              </p>
            </header>
            <dl className="benchmark-card-grid">
              <div>
                <dt>Saudi Private Sector</dt>
                <dd className="col-saudi">{row.saudi.toFixed(2)}</dd>
                <p className={deltaClass(row.vsSaudi)}>{row.vsSaudi} vs Saudi</p>
              </div>
              <div>
                <dt>Global Private Sector</dt>
                <dd className="col-global">{row.global.toFixed(2)}</dd>
                <p className={deltaClass(row.vsGlobal)}>{row.vsGlobal} vs Global</p>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <div className="benchmark-scroll" aria-label="Peer benchmarks table">
        <table className="benchmark-table">
          <thead>
            <tr>
              <th scope="col">Measure</th>
              <th scope="col">Your score</th>
              <th scope="col">Saudi Private Sector</th>
              <th scope="col">Global Private Sector</th>
              <th scope="col">vs Saudi</th>
              <th scope="col">vs Global</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.measure}
                className={row.measure === "Overall" ? "is-overall" : undefined}
              >
                <th scope="row">{row.measure}</th>
                <td className="col-yours">{formatScore(row.yours)}</td>
                <td className="col-saudi">{row.saudi.toFixed(2)}</td>
                <td className="col-global">{row.global.toFixed(2)}</td>
                <td className={deltaClass(row.vsSaudi)}>{row.vsSaudi}</td>
                <td className={deltaClass(row.vsGlobal)}>{row.vsGlobal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function deltaClass(label: string): string {
  if (label === "—" || label === "in line") return "col-delta is-flat";
  if (label.startsWith("+")) return "col-delta is-up";
  return "col-delta is-down";
}
