import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

// Lightweight reimplementation matching src/lib/scoring.ts for node without tsx

function loadJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function average(values) {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function isNumericScore(score) {
  return score === 0 || score === 1 || score === 2 || score === 3;
}

function scoredValues(questions, answers) {
  return questions.map((q) => answers[q.id]?.score).filter(isNumericScore);
}

function tierAverage(tier, questions, answers) {
  return average(scoredValues(questions.filter((q) => q.tier === tier), answers));
}

function overallAverage(questions, answers) {
  const tiers = ["Foundational", "Operational", "Advanced"].map((tier) =>
    tierAverage(tier, questions, answers),
  );
  if (tiers.some((t) => t === null)) return null;
  return average(tiers);
}

function allAnswers(questions, fill) {
  const answers = {};
  for (const q of questions) answers[q.id] = { score: fill(q), notes: "" };
  return answers;
}

const data = loadJson("src/data/sacaf.json");

assert.equal(data.version, "0.7");

// Case 1: all 3, Q10 = N/A
{
  const answers = allAnswers(data.questions, (q) => (q.id === 10 ? "na" : 3));
  const foundational = tierAverage("Foundational", data.questions, answers);
  const overall = overallAverage(data.questions, answers);
  assert.equal(foundational?.toFixed(2), "3.00");
  assert.equal(overall?.toFixed(2), "3.00");
  const scoredFoundational = scoredValues(
    data.questions.filter((q) => q.tier === "Foundational"),
    answers,
  );
  assert.equal(scoredFoundational.length, 10);
}

// Case 2: all 3, Q10 = 0
{
  const answers = allAnswers(data.questions, (q) => (q.id === 10 ? 0 : 3));
  const foundational = tierAverage("Foundational", data.questions, answers);
  const overall = overallAverage(data.questions, answers);
  assert.equal(foundational?.toFixed(2), "2.73");
  assert.equal(overall?.toFixed(2), "2.91");
}

// Case 3: uniform scores average correctly
{
  const answers = allAnswers(data.questions, () => 2);
  const overall = overallAverage(data.questions, answers);
  assert.equal(overall?.toFixed(2), "2.00");
}

// Current prompts present
for (const [id, needle] of [
  [2, "responsible team, and source"],
  [5, "confidential information"],
  [10, "trained or fine-tuned"],
  [12, "security checks before releasing"],
  [15, "untrusted instructions"],
  [23, "challenges an AI-assisted decision"],
  [26, "highest-risk AI workflows"],
]) {
  const q = data.questions.find((item) => item.id === id).question;
  assert.ok(q.includes(needle), `Q${id} missing ${needle}`);
}

function selectPrioritiesLite(questions, answers, catalog) {
  const byId = new Map(catalog.map((item) => [item.questionId, item]));
  const candidates = [];
  for (const question of questions) {
    const score = answers[question.id]?.score;
    if (!(score === 0 || score === 1 || score === 2)) continue;
    const match = byId.get(question.id);
    candidates.push({
      id: question.id,
      score,
      directRank: match ? match.rank : null,
      title: match ? match.title : "fallback",
      tier: question.tier,
    });
  }
  const tierWeight = { Foundational: 0, Operational: 1, Advanced: 2 };
  candidates.sort((a, b) => {
    const aDirect = a.directRank !== null;
    const bDirect = b.directRank !== null;
    if (aDirect !== bDirect) return aDirect ? -1 : 1;
    if (aDirect && bDirect && a.directRank !== b.directRank) {
      return a.directRank - b.directRank;
    }
    if (a.score !== b.score) return a.score - b.score;
    const tierDiff = tierWeight[a.tier] - tierWeight[b.tier];
    if (tierDiff !== 0) return tierDiff;
    return a.id - b.id;
  });
  return candidates.slice(0, 3);
}

const catalog = [
  { rank: 1, questionId: 1, title: "Adopt a written AI acceptable-use policy" },
  { rank: 2, questionId: 2, title: "Complete the AI inventory with owners and sources" },
  { rank: 3, questionId: 5, title: "Enforce confidential-data rules for AI tools" },
  { rank: 5, questionId: 12, title: "Run security checks before AI releases" },
  { rank: 10, questionId: 26, title: "Test highest-risk AI workflows for misuse" },
];

{
  const answers = allAnswers(data.questions, (q) =>
    q.id === 5 || q.id === 12 || q.id === 26 ? 0 : 3,
  );
  const picks = selectPrioritiesLite(data.questions, answers, catalog);
  assert.deepEqual(
    picks.map((p) => p.id),
    [5, 12, 26],
  );
  assert.match(picks[0].title, /confidential/i);
}

{
  const answers = allAnswers(data.questions, (q) =>
    q.id === 1 || q.id === 2 || q.id === 14 ? 1 : 3,
  );
  const picks = selectPrioritiesLite(data.questions, answers, catalog);
  assert.deepEqual(
    picks.map((p) => p.id),
    [1, 2, 14],
  );
}

console.log("verify-scoring: all checks passed");
