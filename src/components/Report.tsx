import { useEffect, useState } from "react";
import type { Answers, SacafData, Tier } from "../types";
import {
  TIERS,
  categoriesInOrder,
  categoryAverage,
  formatScore,
  matureItems,
  maturityFor,
  naItems,
  numericAnswerCount,
  overallAverage,
  recommendationsNeedingAttention,
  tierAverage,
  tierDescription,
} from "../lib/scoring";
import {
  priorityRecommendationId,
  selectPriorities,
} from "../lib/priorities";
import { BenchmarkTable } from "./BenchmarkTable";
import { showPeerBenchmarks } from "../lib/benchmarks";

interface ReportProps {
  data: SacafData;
  answers: Answers;
  onEditAnswers: () => void;
  onReset: () => void;
}

export function Report({ data, answers, onEditAnswers, onReset }: ReportProps) {
  const overall = overallAverage(data.questions, answers);
  const maturity = maturityFor(overall, data);
  const foundational = tierAverage("Foundational", data.questions, answers);
  const operational = tierAverage("Operational", data.questions, answers);
  const advanced = tierAverage("Advanced", data.questions, answers);
  const priorities = selectPriorities(data, answers);
  const gaps = recommendationsNeedingAttention(data.questions, answers);
  const mature = matureItems(data.questions, answers);
  const notApplicable = naItems(data.questions, answers);
  const scoredCount = numericAnswerCount(data.questions, answers);
  const categories = categoriesInOrder(data.questions);
  const [busy, setBusy] = useState(false);
  const [prioritiesOpenByDefault, setPrioritiesOpenByDefault] = useState(false);
  const includeBenchmarks = showPeerBenchmarks(data.version);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 720px)");
    const sync = () => setPrioritiesOpenByDefault(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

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
    <div className="report">
      <header className="report-header">
        <p className="pill">SACAF Report · Beta {data.version}</p>
        <h1>Decision summary</h1>
        <p className="decision-prompt">
          What should we focus on in the next 30 days?
        </p>

        <div
          className="decision-scores"
          aria-label="Maturity scores out of 3"
        >
          <div className="decision-score decision-score-overall">
            <span className="decision-score-label">Overall</span>
            <span className="decision-score-value">{formatScore(overall)}</span>
            <span className="decision-score-meta">
              {maturity ? `${maturity.label} · / 3` : "/ 3"}
            </span>
          </div>
          <div className="decision-score">
            <span className="decision-score-label">Foundational</span>
            <span className="decision-score-value">{formatScore(foundational)}</span>
            <span className="decision-score-meta">/ 3</span>
          </div>
          <div className="decision-score">
            <span className="decision-score-label">Operational</span>
            <span className="decision-score-value">{formatScore(operational)}</span>
            <span className="decision-score-meta">/ 3</span>
          </div>
          <div className="decision-score">
            <span className="decision-score-label">Advanced</span>
            <span className="decision-score-value">{formatScore(advanced)}</span>
            <span className="decision-score-meta">/ 3</span>
          </div>
        </div>

        <p className="coverage-line">
          Coverage: {scoredCount} scored
          {notApplicable.length > 0
            ? ` · ${notApplicable.length} marked N/A (excluded from averages)`
            : ""}{" "}
          · Beta {data.version}
        </p>

        <section
          className="priority-block"
          aria-labelledby="priorities-heading"
        >
          <h2 id="priorities-heading">Priorities for the next 30 days</h2>
          {priorities.length === 0 ? (
            <p className="intro">
              No open gaps scored below 3. Keep verifying controls stay
              organization-wide.
            </p>
          ) : (
            <ol className="priority-list">
              {priorities.map((action, index) => (
                <li key={action.questionId} className="priority-item">
                  <details
                    className="priority-details"
                    key={`${action.questionId}-${prioritiesOpenByDefault ? "open" : "closed"}`}
                    {...(prioritiesOpenByDefault ? { open: true } : {})}
                  >
                    <summary>
                      <span className="priority-rank" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span className="priority-summary-copy">
                        <span className="priority-title">{action.title}</span>
                        <span className="priority-meta">
                          Q{action.questionId} · Score {action.score} ·{" "}
                          {action.tier}
                          <span className="priority-hint" aria-hidden="true">
                            {" "}
                            · Why?
                          </span>
                        </span>
                      </span>
                    </summary>
                    <div className="priority-panel">
                      <p className="priority-reason">{action.reason}</p>
                      <a
                        className="priority-link"
                        href={`#${action.recommendationAnchor}`}
                      >
                        See recommendation for Q{action.questionId}
                      </a>
                    </div>
                  </details>
                </li>
              ))}
            </ol>
          )}
        </section>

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
      </header>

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

      <div className="scoreboard">
        <section className="score-card overall" aria-labelledby="overall-score">
          <p className="score-eyebrow" id="overall-score">
            Overall maturity detail
          </p>
          <p className="score-value">{formatScore(overall)}</p>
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
            <article
              key={question.id}
              id={priorityRecommendationId(question.id)}
              className="rec-item"
            >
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
    </div>
  );
}
