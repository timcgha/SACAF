import type { Answers, NumericScore, Question, SacafData, Tier } from "../types";
import { buildActionPlan, type ActionPlan } from "./actionPlans";
import { isNumericScore } from "./scoring";

export interface PriorityAction {
  questionId: number;
  score: NumericScore;
  tier: Tier;
  category: string;
  title: string;
  reason: string;
  recommendationAnchor: string;
  plan: ActionPlan;
}

interface DirectMatch {
  /** Stable ranking among direct matches (lower = higher priority). */
  rank: number;
  questionId: number;
  title: string;
  /** Build the one-sentence selection reason from the scored answer. */
  reason: (score: NumericScore, question: Question) => string;
}

const TIER_WEIGHT: Record<Tier, number> = {
  Foundational: 0,
  Operational: 1,
  Advanced: 2,
};

function scoreLabel(score: NumericScore): string {
  if (score === 0) return "unimplemented or unknown";
  if (score === 1) return "only planned";
  return "partial or inconsistent";
}

function reasonFor(
  focus: string,
  score: NumericScore,
  question: Question,
): string {
  return `Q${question.id} scored ${score} (${scoreLabel(score)}), so ${focus} belongs in the next 30 days.`;
}

/** Beta 0.6 / 0.6.1 direct matches — wording matches those question texts. */
const DIRECT_MATCHES_0_6: DirectMatch[] = [
  {
    rank: 1,
    questionId: 1,
    title: "Adopt a written AI acceptable-use policy",
    reason: (score, q) =>
      reasonFor("setting clear AI use rules before more tools spread", score, q),
  },
  {
    rank: 2,
    questionId: 2,
    title: "Complete the organization-wide AI tool inventory",
    reason: (score, q) =>
      reasonFor("closing Shadow AI blind spots with a named inventory", score, q),
  },
  {
    rank: 3,
    questionId: 5,
    title: "Record each AI system’s origin",
    reason: (score, q) =>
      reasonFor("identifying SaaS, open-source, or in-house supply-chain risk", score, q),
  },
  {
    rank: 4,
    questionId: 3,
    title: "Designate an AI tool approver",
    reason: (score, q) =>
      reasonFor("stopping unmanaged tool adoption at the gate", score, q),
  },
  {
    rank: 5,
    questionId: 8,
    title: "Keep real customer data out of AI testing and training",
    reason: (score, q) =>
      reasonFor("stopping production customer data from entering test or training sets", score, q),
  },
  {
    rank: 6,
    questionId: 15,
    title: "Harden prompts against injection",
    reason: (score, q) =>
      reasonFor("blocking untrusted text from hijacking model instructions", score, q),
  },
  {
    rank: 7,
    questionId: 21,
    title: "Restrict AI tool permissions",
    reason: (score, q) =>
      reasonFor("limiting what a compromised agent can reach or send", score, q),
  },
  {
    rank: 8,
    questionId: 9,
    title: "Close AI privacy-law gaps",
    reason: (score, q) =>
      reasonFor("aligning AI data use with applicable privacy duties", score, q),
  },
  {
    rank: 9,
    questionId: 12,
    title: "Test models for adversarial abuse",
    reason: (score, q) =>
      reasonFor("catching easy model tricks before they hit production", score, q),
  },
  {
    rank: 10,
    questionId: 25,
    title: "Stand up an AI incident response plan",
    reason: (score, q) =>
      reasonFor("preparing containment when an AI-specific incident hits", score, q),
  },
];

/** Beta 0.7 direct matches — wording matches revised 0.7 prompts. */
const DIRECT_MATCHES_0_7: DirectMatch[] = [
  {
    rank: 1,
    questionId: 1,
    title: "Adopt a written AI acceptable-use policy",
    reason: (score, q) =>
      reasonFor("setting clear AI use rules before more tools spread", score, q),
  },
  {
    rank: 2,
    questionId: 2,
    title: "Complete the AI inventory with owners and sources",
    reason: (score, q) =>
      reasonFor("recording each tool’s name, purpose, team, and source", score, q),
  },
  {
    rank: 3,
    questionId: 5,
    title: "Enforce confidential-data rules for AI tools",
    reason: (score, q) =>
      reasonFor("stopping confidential files from reaching disallowed AI tools", score, q),
  },
  {
    rank: 4,
    questionId: 3,
    title: "Designate an AI tool approver",
    reason: (score, q) =>
      reasonFor("stopping unmanaged tool adoption at the gate", score, q),
  },
  {
    rank: 5,
    questionId: 12,
    title: "Run security checks before AI releases",
    reason: (score, q) =>
      reasonFor("gating major AI changes and SaaS rollouts on a security check", score, q),
  },
  {
    rank: 6,
    questionId: 15,
    title: "Limit what AI can do with untrusted instructions",
    reason: (score, q) =>
      reasonFor("containing disclosure and actions when content tries to override policy", score, q),
  },
  {
    rank: 7,
    questionId: 21,
    title: "Separate AI access from action approval",
    reason: (score, q) =>
      reasonFor("keeping consequential actions behind human approval", score, q),
  },
  {
    rank: 8,
    questionId: 10,
    title: "Verify training-data source and integrity",
    reason: (score, q) =>
      reasonFor("checking provenance before org-specific training or fine-tuning", score, q),
  },
  {
    rank: 9,
    questionId: 23,
    title: "Keep case evidence for contested AI decisions",
    reason: (score, q) =>
      reasonFor("explaining challenged AI-assisted decisions from case records", score, q),
  },
  {
    rank: 10,
    questionId: 26,
    title: "Test highest-risk AI workflows for misuse",
    reason: (score, q) =>
      reasonFor("having specialists abuse-test the workflows that matter most", score, q),
  },
];

function catalogForVersion(version: string): DirectMatch[] {
  if (version === "0.7") return DIRECT_MATCHES_0_7;
  return DIRECT_MATCHES_0_6;
}

function recommendationAnchor(questionId: number): string {
  return `recommendation-q${questionId}`;
}

function fallbackTitle(question: Question): string {
  const cleaned = question.question
    .replace(/\?$/u, "")
    .replace(/^(Do you|Have you|Is there|If your|For models|When someone)\s+/iu, "")
    .trim();
  const short = cleaned.length > 72 ? `${cleaned.slice(0, 69).trimEnd()}…` : cleaned;
  return short.charAt(0).toUpperCase() + short.slice(1);
}

function fallbackReason(score: NumericScore, question: Question): string {
  return reasonFor(
    `improving this ${question.tier.toLowerCase()} control`,
    score,
    question,
  );
}

interface Candidate {
  question: Question;
  score: NumericScore;
  directRank: number | null;
  title: string;
  reason: string;
}

/**
 * Deterministic 30-day priority picker shared by the web report and PDF.
 *
 * 1. Eligible: answered numeric scores 0, 1, or 2 (N/A and 3 are out).
 * 2. Rank direct matches first (version catalog order).
 * 3. Spillover: remaining gaps by score ascending, then Foundational →
 *    Operational → Advanced, then question id.
 * 4. Return up to three distinct actions with version-matched titles.
 */
export function selectPriorities(
  data: SacafData,
  answers: Answers,
  limit = 3,
): PriorityAction[] {
  const catalog = catalogForVersion(data.version);
  const byId = new Map(catalog.map((item) => [item.questionId, item]));

  const candidates: Candidate[] = [];
  for (const question of data.questions) {
    const score = answers[question.id]?.score;
    if (!isNumericScore(score) || score >= 3) continue;
    const match = byId.get(question.id);
    candidates.push({
      question,
      score,
      directRank: match ? match.rank : null,
      title: match ? match.title : fallbackTitle(question),
      reason: match ? match.reason(score, question) : fallbackReason(score, question),
    });
  }

  candidates.sort((a, b) => {
    const aDirect = a.directRank !== null;
    const bDirect = b.directRank !== null;
    if (aDirect !== bDirect) return aDirect ? -1 : 1;
    if (aDirect && bDirect && a.directRank !== b.directRank) {
      return (a.directRank as number) - (b.directRank as number);
    }
    if (a.score !== b.score) return a.score - b.score;
    const tierDiff = TIER_WEIGHT[a.question.tier] - TIER_WEIGHT[b.question.tier];
    if (tierDiff !== 0) return tierDiff;
    return a.question.id - b.question.id;
  });

  return candidates.slice(0, limit).flatMap((item) => {
    const plan = buildActionPlan(data.version, item.question.id, item.score);
    if (!plan) return [];
    return [
      {
        questionId: item.question.id,
        score: item.score,
        tier: item.question.tier,
        category: item.question.category,
        title: item.title,
        reason: item.reason,
        recommendationAnchor: recommendationAnchor(item.question.id),
        plan,
      },
    ];
  });
}

export function priorityRecommendationId(questionId: number): string {
  return recommendationAnchor(questionId);
}
