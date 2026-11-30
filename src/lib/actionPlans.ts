import type { NumericScore } from "../types";
import plans06 from "../data/action-plans-0.6.json";
import plans07 from "../data/action-plans-0.7.json";

export interface ActionPlan {
  nextStep: string;
  suggestedOwner: string;
  targetWindow: string;
  doneWhen: string;
}

type PlansByScore = Record<"0" | "1" | "2", ActionPlan>;
type PlansByQuestion = Record<string, PlansByScore>;

function catalogForVersion(version: string): PlansByQuestion {
  return version === "0.7"
    ? (plans07 as PlansByQuestion)
    : (plans06 as PlansByQuestion);
}

/**
 * Browser-local plan builder shared by the web report and PDF.
 * Does not change priority selection — only maps version + question + score.
 */
export function buildActionPlan(
  version: string,
  questionId: number,
  score: NumericScore,
): ActionPlan | null {
  if (score !== 0 && score !== 1 && score !== 2) return null;
  const entry = catalogForVersion(version)[String(questionId)];
  return entry ? entry[String(score) as "0" | "1" | "2"] : null;
}

export function formatPlanOwnerWindow(plan: ActionPlan): string {
  return `Owner: ${plan.suggestedOwner} · Window: ${plan.targetWindow}`;
}
