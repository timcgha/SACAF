import type { Answers, SacafData } from "../types";
import { TIERS, isComplete, isNumericScore, maturityFor, overallAverage, tierAverage } from "./scoring";

export const PRIORITIES_HEADING = "Priorities for the next 30 days";

interface Action {
  title: string;
  verify: string; // Completes "Verify …" for an unconfirmed (0/3) response.
  reason: string;
  helps?: { id: number; reason: string }[];
}

const actions: Record<number, Action> = {
  1: {
    title: "Publish rules for AI use", verify: "which AI use rules are documented",
    reason: "Written rules give staff a common reference for using AI at work.",
  },
  2: {
    title: "Confirm which AI tools are in use", verify: "which AI tools are in use",
    reason: "A confirmed inventory shows which tools each team needs to account for.",
    helps: [
      { id: 14, reason: "The inventory identifies which suppliers need review under Q14." },
      { id: 30, reason: "The inventory identifies which systems need component records under Q30." },
    ],
  },
  3: {
    title: "Name an approver for new AI tools", verify: "who approves new AI tools",
    reason: "A named approver gives teams a clear route for reviewing new tools before adoption.",
  },
  4: {
    title: "Document how AI tools could be misused", verify: "which misuse scenarios have been documented",
    reason: "Documented scenarios give teams a basis for choosing safeguards.",
    helps: [
      { id: 12, reason: "Documented misuse scenarios give the security checks in Q12 concrete cases to cover." },
      { id: 26, reason: "Documented misuse scenarios help specialists scope the testing in Q26." },
    ],
  },
  5: {
    title: "Enforce confidential-data rules for AI tools", verify: "how confidential-data rules are enforced",
    reason: "Checking actual tool restrictions shows where staff can share confidential information.",
  },
  6: {
    title: "Limit the data AI tools collect", verify: "which data AI tools need to collect",
    reason: "Reviewing each requested field helps teams remove unnecessary personal information.",
  },
  7: {
    title: "Check encryption across AI data flows", verify: "where AI data is encrypted",
    reason: "Following the data through storage and transfer identifies where encryption needs attention.",
  },
  8: {
    title: "Keep customer data out of testing and training", verify: "which data testing and training use",
    reason: "Reviewing the data used for these activities helps keep real customer records out of them.",
  },
  9: {
    title: "Review AI privacy gaps", verify: "which AI privacy requirements have been assessed",
    reason: "Comparing current practices with applicable privacy requirements identifies gaps to address.",
  },
  10: {
    title: "Check the origin and integrity of training data", verify: "how training data sources and integrity are checked",
    reason: "Checking provenance and integrity helps teams decide which data to use for training or fine-tuning.",
  },
  11: {
    title: "Limit access to raw data", verify: "who can access raw data",
    reason: "An access review identifies where analysts can work with summaries instead of raw records.",
  },
  12: {
    title: "Run security checks before AI changes go live", verify: "which security checks precede release",
    reason: "A release check gives teams a chance to resolve issues before a new or changed system goes live.",
  },
  13: {
    title: "Apply secure coding checks to AI software", verify: "which secure coding checks are in use",
    reason: "Reviewing input handling helps teams identify software changes needed in AI systems.",
  },
  14: {
    title: "Review third-party models and data sources", verify: "which model and data suppliers have been reviewed",
    reason: "A supplier review helps teams decide which external models and data sources they can trust.",
  },
  15: {
    title: "Limit what untrusted instructions can trigger", verify: "what untrusted instructions can cause the AI to disclose or do",
    reason: "Checking connected data and tools shows what an untrusted instruction could put within reach.",
  },
  16: {
    title: "Review access by role", verify: "which AI permissions each role holds",
    reason: "A role review identifies who can use AI systems or change their settings.",
    helps: [
      { id: 19, reason: "Role definitions identify who should be able to change deployed models and code under Q19." },
      { id: 21, reason: "Role definitions help scope the tool permissions reviewed under Q21." },
    ],
  },
  17: {
    title: "Check authentication for AI integrations", verify: "which AI integrations require authentication",
    reason: "Reviewing integration identities establishes which systems can call each connection.",
  },
  18: {
    title: "Isolate AI environments", verify: "how AI environments are isolated",
    reason: "Checking environment boundaries shows which other systems an incident could reach.",
  },
  19: {
    title: "Protect deployed models and code from unauthorized changes", verify: "how changes to deployed models and code are controlled",
    reason: "Reviewing change approvals helps teams establish who can alter a system after deployment.",
  },
  20: {
    title: "Define and enforce AI safety rules", verify: "which AI safety rules operate in practice",
    reason: "Explicit behavior rules give teams a consistent basis for checking AI responses.",
    helps: [
      { id: 27, reason: "Defined safety rules give the output checks in Q27 a standard to apply." },
      { id: 29, reason: "Defined safety rules give the language tests in Q29 an expected result." },
    ],
  },
  21: {
    title: "Restrict AI tool permissions", verify: "which tools and permissions AI systems have",
    reason: "Reviewing permitted actions identifies where a tool needs narrower access or human approval.",
  },
  22: {
    title: "Monitor AI performance in production", verify: "how changes in live AI behavior are detected",
    reason: "Reviewing live behavior helps teams recognize when a system drifts from its intended use.",
  },
  23: {
    title: "Trace a challenged AI-assisted decision", verify: "which evidence explains an AI-assisted decision",
    reason: "Reviewing a specific case shows whether the team can explain what happened when a decision is challenged.",
  },
  24: {
    title: "Set alerts for suspicious AI activity", verify: "which suspicious events trigger alerts",
    reason: "Reviewing alert coverage identifies which events can reach the response team in time.",
    helps: [
      { id: 25, reason: "Alert coverage identifies the signals that can activate the incident plan in Q25." },
    ],
  },
  25: {
    title: "Document how to respond to AI incidents", verify: "how the incident plan covers AI",
    reason: "A documented response gives teams a common starting point for handling AI incidents.",
  },
  26: {
    title: "Test high-risk AI workflows with security specialists", verify: "which high-risk workflows specialists have tested",
    reason: "Specialist testing gives teams evidence about how complete workflows hold up to realistic misuse.",
  },
  27: {
    title: "Check AI outputs before users see them", verify: "how outputs are checked before delivery",
    reason: "Reviewing the final output check helps teams identify harmful content or unintended disclosures.",
  },
  28: {
    title: "Screen user inputs for harmful content", verify: "how incoming AI requests are screened",
    reason: "Reviewing input moderation shows which requests the application can identify before processing.",
  },
  29: {
    title: "Test safeguards across user languages", verify: "which languages safety tests cover",
    reason: "Checking the languages people use shows whether safeguards operate consistently across them.",
  },
  30: {
    title: "Document AI models and data dependencies", verify: "which AI components are documented",
    reason: "Component records help teams identify the systems affected when a model or dataset changes.",
  },
};

// Both 0.6 releases use the original control meanings.
const legacyActions: Record<number, Action> = {
  ...actions,
  5: {
    title: "Record the origin of each AI system", verify: "which system origins have been recorded",
    reason: "Recording how each system was sourced shows which dependencies the organization manages.",
    helps: [{ id: 14, reason: "Recording each system's origin identifies external dependencies for the supplier review in Q14." }],
  },
  10: {
    title: "Check training data for contamination", verify: "how training data is checked for contamination",
    reason: "Reviewing data preparation helps teams detect contaminated records before training.",
  },
  12: {
    title: "Test AI models for security weaknesses", verify: "which models have received security testing",
    reason: "Model testing shows where existing safeguards need further attention.",
  },
  15: {
    title: "Review safeguards against prompt injection", verify: "which prompt-injection safeguards are in place",
    reason: "Reviewing how user input is handled helps teams assess their prompt-injection controls.",
  },
  21: {
    title: "Restrict AI tool permissions", verify: "which tools and permissions AI systems have",
    reason: "Checking tool permissions helps teams limit the systems and actions an AI can access.",
  },
  23: {
    title: "Trace an unexpected AI decision", verify: "how unexpected AI decisions are investigated",
    reason: "Tracing a surprising result helps the team understand why it happened.",
  },
  26: {
    title: "Arrange specialist security testing for AI", verify: "which AI systems have had specialist security testing",
    reason: "A specialist assessment helps teams evaluate their systems' resistance to misuse.",
  },
};

function selectPriorities(data: SacafData, answers: Answers) {
  const catalog = data.version === "0.6" || data.version === "0.6.1" ? legacyActions : actions;
  const candidates = data.questions.flatMap(({ id }) => {
    const score = answers[id]?.score;
    if (!isNumericScore(score) || score === 3) return [];
    return [{ id, score, action: catalog[id] }];
  });
  const openIds = new Set(candidates.map(({ id }) => id));
  // Supported assessments collect scores and notes, but no structured exposure profile.
  return candidates
    .map(({ id, score, action }) => {
      const supports = action.helps?.filter((gap) => openIds.has(gap.id)) ?? [];
      return {
        id, score,
        title: score === 0 ? `Verify ${action.verify}` : action.title,
        reason: supports[0]?.reason ?? action.reason,
        dependentCount: supports.length,
      };
    })
    .sort((a, b) => b.dependentCount - a.dependentCount || a.score - b.score || a.id - b.id)
    .slice(0, 3);
}

export function reportSummary(data: SacafData, answers: Answers) {
  const overall = overallAverage(data.questions, answers);
  const priorities = selectPriorities(data, answers);
  return {
    scores: [
      { label: "Overall", score: overall },
      ...TIERS.map((tier) => ({ label: tier, score: tierAverage(tier, data.questions, answers) })),
    ],
    maturity: maturityFor(overall, data),
    priorities,
    emptyMessage: isComplete(data.questions, answers)
      ? "No priority gaps identified from your responses."
      : "Complete the assessment to identify priority gaps.",
  };
}
