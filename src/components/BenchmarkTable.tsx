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
      <p className="benchmark-scroll-hint" aria-hidden="true">
        Swipe sideways if a column is clipped
      </p>
      <div className="benchmark-scroll" tabIndex={0} aria-label="Peer benchmarks table">
        <table className="benchmark-table">
          <colgroup>
            <col className="col-measure" />
            <col className="col-num" />
            <col className="col-num" />
            <col className="col-num" />
            <col className="col-delta-w" />
            <col className="col-delta-w" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Measure</th>
              <th scope="col">
                <span className="th-short">Yours</span>
                <span className="th-long">Your score</span>
              </th>
              <th scope="col">
                <span className="th-short">Saudi</span>
                <span className="th-long">Saudi Private Sector</span>
              </th>
              <th scope="col">
                <span className="th-short">Global</span>
                <span className="th-long">Global Private Sector</span>
              </th>
              <th scope="col">
                <span className="th-short">vs SA</span>
                <span className="th-long">vs Saudi</span>
              </th>
              <th scope="col">
                <span className="th-short">vs GL</span>
                <span className="th-long">vs Global</span>
              </th>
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
