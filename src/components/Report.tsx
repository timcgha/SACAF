import { useState } from "react";
import type { Answers, SacafData, Tier } from "../types";
import {
  TIERS,
  categoriesInOrder,
  categoryAverage,
  formatScore,
  matureItems,
  naItems,
  numericAnswerCount,
  recommendationsNeedingAttention,
  tierAverage,
  tierDescription,
} from "../lib/scoring";
import { PRIORITIES_HEADING, reportSummary } from "../lib/reportSummary";
import { BenchmarkTable } from "./BenchmarkTable";
import { showPeerBenchmarks } from "../lib/benchmarks";

interface ReportProps {
  data: SacafData;
  answers: Answers;
  onEditAnswers: () => void;
  onReset: () => void;
}

export function Report({ data, answers, onEditAnswers, onReset }: ReportProps) {
  const { scores, maturity, priorities, emptyMessage } = reportSummary(data, answers);
  const gaps = recommendationsNeedingAttention(data.questions, answers);
  const mature = matureItems(data.questions, answers);
  const notApplicable = naItems(data.questions, answers);
  const scoredCount = numericAnswerCount(data.questions, answers);
  const categories = categoriesInOrder(data.questions);
  const [busy, setBusy] = useState(false);
  const [initiallyExpanded] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches,
  );
  const includeBenchmarks = showPeerBenchmarks(data.version);

  async function handleDownload() {
    setBusy(true);
    try {
      const { downloadSacafReport } = await import("../lib/pdfReport");
      downloadSacafReport(data, answers);
    } finally {
      window.setTimeout(() => setBusy(false), 400);
    }
  }

  return (
    <main className="report" aria-labelledby="report-title">
      <header className="report-header">
        <p className="pill">SACAF Report · Beta {data.version}</p>
        <h1 id="report-title">Executive summary</h1>
        <dl className="decision-scores" aria-label="Maturity scores">
          {scores.map(({ label, score }) => (
            <div key={label} className="decision-score">
              <dt>{label}</dt>
              <dd>
                <strong>{formatScore(score)}</strong> <span>/ 3</span>
                {label === "Overall" && maturity && <small>{maturity.label}</small>}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="section-block decision-priorities" aria-labelledby="priorities-heading">
        <h2 id="priorities-heading">{PRIORITIES_HEADING}</h2>
        {priorities.length ? (
          <ol className="priority-list">
            {priorities.map(({ id, title, score, reason }) => (
              <li key={id}>
                <details open={initiallyExpanded}>
                  <summary>
                    <span className="priority-title">{title}</span>{" "}
                    <span className="priority-reference">Q{id} · {score}/3</span>
                  </summary>
                  <p>{reason}</p>
                  <a href={`#recommendation-q${id}`}>View Q{id} recommendation</a>
                </details>
              </li>
            ))}
          </ol>
        ) : <p>{emptyMessage}</p>}
      </section>

      <div className="report-tools">
        <p className="coverage-line">
          Coverage: {scoredCount} scored
          {notApplicable.length > 0 && ` · ${notApplicable.length} marked N/A (excluded from averages)`}
          {" "}· Beta {data.version}
        </p>
        <div className="hero-actions no-print">
          <button
            type="button"
            className="primary-btn"
            onClick={handleDownload}
            disabled={busy}
          >
            {busy ? "Preparing PDF…" : "Download PDF"}
          </button>
          <button type="button" className="secondary-btn" onClick={onEditAnswers}>
            Edit answers
          </button>
          <button type="button" className="ghost-btn" onClick={onReset}>
            Start over
          </button>
        </div>
      </div>

      {includeBenchmarks ? (
        <BenchmarkTable data={data} answers={answers} />
      ) : (
        <section className="section-block" aria-labelledby="benchmarks-pending">
          <h2 id="benchmarks-pending">Peer benchmarks</h2>
          <p className="intro">
            Modeled Saudi and global peer benchmarks remain labeled Beta 0.6.
            A Beta {data.version} comparison is omitted until affected questions
            are re-estimated from supporting evidence with compatible coverage.
          </p>
        </section>
      )}

      <details className="maturity-details">
        <summary>Maturity and tier details</summary>
        <div className="scoreboard">
          <section className="score-card overall" aria-labelledby="overall-score">
            <p className="score-eyebrow" id="overall-score">
              Overall maturity score
            </p>
            <p className="score-value">{formatScore(scores[0].score)} / 3</p>
            {maturity && (
              <>
                <p className="maturity-label">{maturity.label} stage</p>
                <p className="maturity-copy">{maturity.description}</p>
              </>
            )}
          </section>

          <section className="score-card" aria-labelledby="tier-breakdown">
            <h2 id="tier-breakdown" className="card-title">
              Tier breakdown
            </h2>
            <ul className="tier-list">
              {TIERS.map((tier) => {
                const score = tierAverage(tier, data.questions, answers);
                const desc = tierDescription(tier, score, data);
                return (
                  <li key={tier} className="tier-item">
                    <header>
                      <strong>{tier}</strong>
                      <span className="tier-score">{formatScore(score)} / 3</span>
                    </header>
                    <div className="bar" aria-hidden="true">
                      <span style={{ width: `${((score ?? 0) / 3) * 100}%` }} />
                    </div>
                    {desc && <p className="tier-copy">{desc}</p>}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </details>

      <section className="section-block" aria-labelledby="category-scores">
        <h2 id="category-scores">Category averages</h2>
        <p className="intro">Grouped for targeted follow-up inside each tier.</p>
        <ul className="category-list">
          {categories.map((category) => {
            const score = categoryAverage(category, data.questions, answers);
            const tier = data.questions.find((q) => q.category === category)?.tier as Tier;
            return (
              <li key={category} className="category-item">
                <header>
                  <span>
                    <strong>{category}</strong>
                    <span className="muted"> · {tier}</span>
                  </span>
                  <span className="tier-score">{formatScore(score)}</span>
                </header>
                <div className="bar" aria-hidden="true">
                  <span style={{ width: `${((score ?? 0) / 3) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="section-block" aria-labelledby="recommendations">
        <h2 id="recommendations">Detailed recommendations</h2>
        <p className="intro">
          {gaps.length === 0
            ? "Every scored control is at 3 (N/A items are excluded). Nice work — keep verifying these stay org-wide."
            : `The following ${gaps.length} item${gaps.length === 1 ? "" : "s"} scored less than 3 and need attention. N/A items are omitted.`}
        </p>
        <div className="rec-list">
          {gaps.map(({ question, score, notes }) => (
            <article key={question.id} id={`recommendation-q${question.id}`} tabIndex={-1} className="rec-item">
              <h3>
                Q{question.id}. {question.question}
              </h3>
              <div className="rec-meta">
                <span className="pill">{question.tier}</span>
                <span>{question.category}</span>
                <span className="score-badge">Score {score}</span>
              </div>
              <div className="rec-grid">
                <div>
                  <h4>Recommendation</h4>
                  <p className="rec-body">{question.recommendation}</p>
                </div>
                <div>
                  <h4>Impact if not done</h4>
                  <p className="rec-body">{question.impact}</p>
                  {notes.trim() && (
                    <>
                      <h4 className="notes-heading">Your notes</h4>
                      <p className="rec-body">{notes}</p>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {mature.length > 0 && (
        <section className="section-block" aria-labelledby="mature">
          <h2 id="mature">Reported as mature (score 3)</h2>
          <p className="intro">These controls are marked fully implemented and verified org-wide.</p>
          <ul className="mature-list">
            {mature.map((q) => (
              <li key={q.id}>
                Q{q.id}. {q.question}
              </li>
            ))}
          </ul>
        </section>
      )}

      {notApplicable.length > 0 && (
        <section className="section-block" aria-labelledby="na-items">
          <h2 id="na-items">Marked not applicable</h2>
          <p className="intro">
            These count toward completion and report coverage, but are excluded from
            numeric averages and recommendations.
          </p>
          <ul className="mature-list">
            {notApplicable.map((q) => (
              <li key={q.id}>
                Q{q.id}. {q.question}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="disclaimer">
        This tool provides a high-level self-assessment and is not a substitute for
        professional audits, penetration tests, or expert advice. Results depend on
        honest answers and may not catch all risks. Use it as a starting point, not a
        full security guarantee. SACAF is for informational purposes only.
      </p>
    </main>
  );
}
