import type { NumericScore } from "../types";
import plans from "../data/action-plans.json";

export interface ActionPlan {
  nextStep: string;
  suggestedOwner: string;
  targetWindow: string;
  doneWhen: string;
}

type PlansByScore = Record<"0" | "1" | "2", ActionPlan>;
type PlansByQuestion = Record<string, PlansByScore>;

const CATALOG = plans as PlansByQuestion;

/**
 * Browser-local plan builder shared by the web report and PDF.
 * Maps question + score (0/1/2) to a 30-day action plan.
 */
export function buildActionPlan(
  questionId: number,
  score: NumericScore,
): ActionPlan | null {
  if (score !== 0 && score !== 1 && score !== 2) return null;
  const entry = CATALOG[String(questionId)];
  return entry ? entry[String(score) as "0" | "1" | "2"] : null;
}

export function formatPlanOwnerWindow(plan: ActionPlan): string {
  return `Owner: ${plan.suggestedOwner} · Window: ${plan.targetWindow}`;
}
