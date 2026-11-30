import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { calculateModel, evaluate } from "../research/peer-benchmarks/model.mjs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const model = read("../research/peer-benchmarks/beta-0.7.json");
const assessment = read("../src/data/sacaf.json");
assert.equal(model.version, assessment.version);
assert.equal(model.questions.length, 30);
assert.deepEqual(model.questions.map(({ id, question, tier }) => ({ id, question, tier })),
  assessment.questions.map(({ id, question, tier }) => ({ id, question, tier })));
const sources = new Set(model.sources.map((s) => s.id));
assert.equal(sources.size, model.sources.length);
const { snapshot, results } = calculateModel(model);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `Expected ${a} to match ${b}`);
for (const [group, { scenarios }] of Object.entries(model.cohorts)) {
  for (const q of model.questions) {
    const inputs = q[group];
    for (const name of ["packaged", "integrator", "planned", "verified", "radius"]) {
      assert.ok(inputs[name] >= 0 && inputs[name] <= 1, `Q${q.id} ${group} ${name}`);
    }
    assert.ok(inputs.sources.every((id) => sources.has(id)));
  }
  const { base, low, high } = results[group];
  for (const measure of Object.keys(base.means)) {
    assert.ok(0 <= low.means[measure] && low.means[measure] <= base.means[measure]);
    assert.ok(base.means[measure] <= high.means[measure] && high.means[measure] <= 3);
  }
  for (const scenario of Object.values(results[group])) {
    const { Overall, Foundational, Operational, Advanced } = scenario.means;
    close(Overall, (Foundational + Operational + Advanced) / 3);
  }
  for (const applicable of [0, 1]) {
    const run = evaluate(model.questions, group, {
      ...scenarios.base, trainingPackaged: applicable, trainingIntegrator: applicable,
    });
    const q10 = run.scores.find((q) => q.id === 10);
    assert.equal(q10.score === null, applicable === 0);
    const numeric = run.scores.filter((q) => q.tier === "Foundational" && q.score !== null);
    assert.equal(numeric.length, 10 + applicable);
    close(run.means.Foundational, numeric.reduce((sum, q) => sum + q.score, 0) / numeric.length);
  }
  // One profile trains, the other does not. Calculate the two company scores directly.
  const split = evaluate(model.questions, group, {
    ...scenarios.base, trainingPackaged: 0, trainingIntegrator: 1,
  });
  const foundation = split.scores.filter((q) => q.tier === "Foundational");
  const buyer = foundation.reduce((s, q) => s + (q.id === 10 ? 0 : q.packaged), 0) / 10;
  const builder = foundation.reduce((s, q) => s + q.integrator, 0) / 11;
  close(split.means.Foundational, (1 - scenarios.base.integratorShare) * buyer + scenarios.base.integratorShare * builder);
}
const target = new URL("../src/data/peer-benchmarks.json", import.meta.url);
if (process.argv.includes("--write")) writeFileSync(target, JSON.stringify(snapshot, null, 2) + "\n");
assert.deepEqual(JSON.parse(readFileSync(target, "utf8")), snapshot);
console.log("verify-benchmarks: questionnaire, evidence inputs, N/A weighting, scenarios and report data passed");
