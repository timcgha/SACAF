import type {
  Answers,
  MaturityLevel,
  NumericScore,
  Question,
  SacafData,
  Score,
  Tier,
} from "../types";

export const TIERS: Tier[] = ["Foundational", "Operational", "Advanced"];

export const SCORE_OPTIONS: NumericScore[] = [0, 1, 2, 3];

export function isNumericScore(score: Score | null | undefined): score is NumericScore {
  return score === 0 || score === 1 || score === 2 || score === 3;
}

export function isAnswered(score: Score | null | undefined): boolean {
  return score === "na" || isNumericScore(score);
}

export function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Numeric scores only — N/A is excluded from averages. */
export function scoredValues(questions: Question[], answers: Answers): number[] {
  return questions
    .map((q) => answers[q.id]?.score)
    .filter(isNumericScore);
}

export function categoryAverage(
  category: string,
  questions: Question[],
  answers: Answers,
): number | null {
  return average(
    scoredValues(
      questions.filter((q) => q.category === category),
      answers,
    ),
  );
}

export function tierAverage(
  tier: Tier,
  questions: Question[],
  answers: Answers,
): number | null {
  return average(
    scoredValues(
      questions.filter((q) => q.tier === tier),
      answers,
    ),
  );
}

/** Overall = mean of the three tier averages (N/A excluded inside each tier). */
export function overallAverage(
  questions: Question[],
  answers: Answers,
): number | null {
  const tiers = TIERS.map((tier) => tierAverage(tier, questions, answers));
  if (tiers.some((t) => t === null)) return null;
  return average(tiers as number[]);
}

/** Assign maturity from the raw score before rounding. */
export function maturityKey(
  score: number | null,
): "initial" | "developing" | "optimized" | null {
  if (score === null) return null;
  if (score < 1.5) return "initial";
  if (score < 2.5) return "developing";
  return "optimized";
}

export function maturityFor(
  score: number | null,
  data: SacafData,
): MaturityLevel | null {
  const key = maturityKey(score);
  return key ? data.maturityLevels[key] : null;
}

export function tierDescription(
  tier: Tier,
  score: number | null,
  data: SacafData,
): string | null {
  const key = maturityKey(score);
  return key ? data.tierDescriptions[tier][key] : null;
}

export function formatScore(score: number | null): string {
  if (score === null) return "—";
  return score.toFixed(2);
}

export function formatAnswerScore(score: Score | null | undefined): string {
  if (score === "na") return "N/A";
  if (!isNumericScore(score)) return "—";
  return String(score);
}

export function answeredCount(questions: Question[], answers: Answers): number {
  return questions.filter((q) => isAnswered(answers[q.id]?.score)).length;
}

export function isComplete(questions: Question[], answers: Answers): boolean {
  return answeredCount(questions, answers) === questions.length;
}

export function naCount(questions: Question[], answers: Answers): number {
  return questions.filter((q) => answers[q.id]?.score === "na").length;
}

export function numericAnswerCount(questions: Question[], answers: Answers): number {
  return scoredValues(questions, answers).length;
}

export function categoriesInOrder(questions: Question[]): string[] {
  const seen = new Set<string>();
  const order: string[] = [];
  for (const q of questions) {
    if (!seen.has(q.category)) {
      seen.add(q.category);
      order.push(q.category);
    }
  }
  return order;
}

export interface RecommendationItem {
  question: Question;
  score: NumericScore;
  notes: string;
}

export function recommendationsNeedingAttention(
  questions: Question[],
  answers: Answers,
): RecommendationItem[] {
  return questions
    .map((question) => {
      const answer = answers[question.id];
      const score = answer?.score;
      if (!isNumericScore(score) || score >= 3) return null;
      return {
        question,
        score,
        notes: answer?.notes ?? "",
      };
    })
    .filter((item): item is RecommendationItem => item !== null);
}

export function matureItems(
  questions: Question[],
  answers: Answers,
): Question[] {
  return questions.filter((q) => answers[q.id]?.score === 3);
}

export function naItems(questions: Question[], answers: Answers): Question[] {
  return questions.filter((q) => answers[q.id]?.score === "na");
}
