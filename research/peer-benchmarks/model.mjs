const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const probability = (value) => Math.max(0, Math.min(1, value));

function scoreForProfile(input, profile, scenario) {
  const operating = probability(input[profile] * (1 + scenario.coverageStep * input.radius));
  const planned = probability(input.planned * scenario.planningMultiplier);
  const verified = probability(input.verified * scenario.verificationMultiplier);
  // Expected scores 0, 1, 2, 3. Planning applies only to non-operators.
  return (1 - operating) * planned + operating * (2 + verified);
}

/** Average each company's tier before combining company profiles. */
export function evaluate(questions, cohort, scenario) {
  const mix = scenario.integratorShare;
  const blend = (packaged, integrator) => (1 - mix) * packaged + mix * integrator;
  const trainingShare = blend(scenario.trainingPackaged, scenario.trainingIntegrator);
  const scores = questions.map((q) => {
    const packaged = scoreForProfile(q[cohort], "packaged", scenario);
    const integrator = scoreForProfile(q[cohort], "integrator", scenario);
    let score = blend(packaged, integrator);
    if (q.id === 10) {
      const sum = blend(packaged * scenario.trainingPackaged, integrator * scenario.trainingIntegrator);
      score = trainingShare > 0 ? sum / trainingShare : null;
    }
    return { id: q.id, tier: q.tier, packaged, integrator, score };
  });
  const otherFoundational = scores.filter((q) => q.tier === "Foundational" && q.id !== 10);
  const trainingQuestion = scores.find((q) => q.id === 10);
  function foundational(profile, applicableShare) {
    const allOther = otherFoundational.map((q) => q[profile]);
    const applicableMean = mean([...allOther, trainingQuestion[profile]]);
    return (1 - applicableShare) * mean(allOther) + applicableShare * applicableMean;
  }
  const tierMean = (tier) => mean(scores.filter((q) => q.tier === tier).map((q) => q.score));
  const Foundational = blend(
    foundational("packaged", scenario.trainingPackaged),
    foundational("integrator", scenario.trainingIntegrator),
  );
  const Operational = tierMean("Operational");
  const Advanced = tierMean("Advanced");
  const Overall = mean([Foundational, Operational, Advanced]);
  return { means: { Overall, Foundational, Operational, Advanced }, scores, trainingShare };
}

export function calculateModel(model) {
  const results = {};
  const benchmarks = {};
  for (const [cohort, { scenarios }] of Object.entries(model.cohorts)) {
    results[cohort] = Object.fromEntries(Object.entries(scenarios).map(([name, scenario]) =>
      [name, evaluate(model.questions, cohort, scenario)]));
    const { low, base, high } = results[cohort];
    for (const [measure, score] of Object.entries(base.means)) {
      const questions = model.questions.filter((q) => measure === "Overall" || q.tier === measure);
      const direct = questions.filter((q) => q[cohort].basis.startsWith("Direct ")).length;
      benchmarks[measure] ??= {};
      benchmarks[measure][cohort] = { low: low.means[measure], base: score, high: high.means[measure], direct };
    }
  }
  return { snapshot: { version: model.version, asOf: model.asOf, benchmarks }, results };
}
