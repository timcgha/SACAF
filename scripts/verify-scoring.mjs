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

const data07 = loadJson("src/data/sacaf-0.7.json");
const data06 = loadJson("src/data/sacaf-0.6.json");

// Case 1: all 3, Q10 = N/A
{
  const answers = allAnswers(data07.questions, (q) => (q.id === 10 ? "na" : 3));
  const foundational = tierAverage("Foundational", data07.questions, answers);
  const overall = overallAverage(data07.questions, answers);
  assert.equal(foundational?.toFixed(2), "3.00");
  assert.equal(overall?.toFixed(2), "3.00");
  const scoredFoundational = scoredValues(
    data07.questions.filter((q) => q.tier === "Foundational"),
    answers,
  );
  assert.equal(scoredFoundational.length, 10);
}

// Case 2: all 3, Q10 = 0
{
  const answers = allAnswers(data07.questions, (q) => (q.id === 10 ? 0 : 3));
  const foundational = tierAverage("Foundational", data07.questions, answers);
  const overall = overallAverage(data07.questions, answers);
  assert.equal(foundational?.toFixed(2), "2.73");
  assert.equal(overall?.toFixed(2), "2.91");
}

// Case 3: 0.6 draft still averages with all 2s
{
  const answers = allAnswers(data06.questions, () => 2);
  const overall = overallAverage(data06.questions, answers);
  assert.equal(overall?.toFixed(2), "2.00");
  assert.equal(data06.questions.find((q) => q.id === 5).question.includes("origin"), true);
  assert.equal(data07.questions.find((q) => q.id === 5).question.includes("confidential"), true);
}

// Revised prompts present
for (const [id, needle] of [
  [2, "responsible team, and source"],
  [5, "confidential information"],
  [10, "trained or fine-tuned"],
  [12, "security checks before releasing"],
  [15, "untrusted instructions"],
  [23, "challenges an AI-assisted decision"],
  [26, "highest-risk AI workflows"],
]) {
  const q = data07.questions.find((item) => item.id === id).question;
  assert.ok(q.includes(needle), `Q${id} missing ${needle}`);
}

console.log("verify-scoring: all checks passed");
