import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const plans = JSON.parse(readFileSync("src/data/action-plans.json", "utf8"));
const data = JSON.parse(readFileSync("src/data/sacaf.json", "utf8"));

function buildActionPlan(questionId, score) {
  if (score !== 0 && score !== 1 && score !== 2) return null;
  return plans[String(questionId)]?.[String(score)] ?? null;
}

function allAnswers(questions, fill) {
  const answers = {};
  for (const q of questions) answers[q.id] = { score: fill(q), notes: "" };
  return answers;
}

function selectPriorities(assessment, answers, directRanks) {
  const candidates = [];
  for (const question of assessment.questions) {
    const score = answers[question.id]?.score;
    if (!(score === 0 || score === 1 || score === 2)) continue;
    const plan = buildActionPlan(question.id, score);
    assert.ok(plan, `plan missing for Q${question.id} score ${score}`);
    candidates.push({
      questionId: question.id,
      score,
      directRank: directRanks[question.id] ?? null,
      tier: question.tier,
      plan,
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
    return a.questionId - b.questionId;
  });
  return candidates.slice(0, 3);
}

const ranks = { 1: 1, 2: 2, 5: 3, 3: 4, 12: 5, 15: 6, 21: 7, 10: 8, 23: 9, 26: 10 };

// Four fields for every question/score
for (const q of data.questions) {
  for (const score of [0, 1, 2]) {
    const plan = buildActionPlan(q.id, score);
    assert.ok(plan, `Q${q.id} score ${score}`);
    for (const key of ["nextStep", "suggestedOwner", "targetWindow", "doneWhen"]) {
      assert.ok(String(plan[key]).trim(), `Q${q.id} ${score} ${key}`);
    }
  }
}

// Q2 only gap at 0/1/2
for (const score of [0, 1, 2]) {
  const answers = allAnswers(data.questions, (q) => (q.id === 2 ? score : 3));
  const picks = selectPriorities(data, answers, ranks);
  assert.equal(picks.length, 1);
  assert.equal(picks[0].questionId, 2);
  assert.equal(picks[0].plan.suggestedOwner, "IT lead");
  if (score === 0) {
    assert.match(picks[0].plan.nextStep, /Verify whether an AI inventory exists/i);
    assert.match(picks[0].plan.doneWhen, /dated register|search result/i);
  }
  if (score === 1) {
    assert.match(picks[0].plan.nextStep, /Pilot the register/i);
    assert.match(picks[0].plan.doneWhen, /name, purpose, responsible team, and source/i);
  }
  if (score === 2) {
    assert.match(picks[0].plan.nextStep, /Reconcile the register/i);
    assert.match(picks[0].plan.doneWhen, /reconciliation/i);
  }
}

{
  const answers = allAnswers(data.questions, () => 3);
  assert.equal(selectPriorities(data, answers, ranks).length, 0);
}

assert.match(buildActionPlan(5, 0).nextStep, /confidential/i);
assert.match(buildActionPlan(7, 0).nextStep, /encryption/i);
assert.match(buildActionPlan(8, 0).nextStep, /customer data/i);
assert.doesNotMatch(buildActionPlan(8, 0).nextStep, /encryption/i);

{
  const answers = allAnswers(data.questions, () => 2);
  assert.deepEqual(
    selectPriorities(data, answers, ranks).map((p) => p.questionId),
    [1, 2, 5],
  );
}

{
  const answers = allAnswers(data.questions, (q) => (q.id === 10 ? "na" : q.id === 1 ? 0 : 3));
  assert.deepEqual(
    selectPriorities(data, answers, ranks).map((p) => p.questionId),
    [1],
  );
}

console.log("verify-plans: all checks passed");
