import type { Answers } from "../types";

/** Current app content version — 0.6.1 editorial line. */
export const ASSESSMENT_VERSION = "0.6.1";

/** Compatible legacy key so 0.6 drafts reopen after the editorial bump. */
const LEGACY_KEYS = ["sacaf-assessment-v0.6"] as const;

function storageKey(version: string): string {
  return `sacaf-assessment-v${version}`;
}

export function loadAnswers(version: string = ASSESSMENT_VERSION): Answers {
  try {
    const keys = [storageKey(version), ...LEGACY_KEYS];
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Answers;
      if (parsed && typeof parsed === "object") return parsed;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveAnswers(
  answers: Answers,
  version: string = ASSESSMENT_VERSION,
): void {
  localStorage.setItem(storageKey(version), JSON.stringify(answers));
}

export function clearAnswers(version: string = ASSESSMENT_VERSION): void {
  localStorage.removeItem(storageKey(version));
  for (const key of LEGACY_KEYS) {
    localStorage.removeItem(key);
  }
}
