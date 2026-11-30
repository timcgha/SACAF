import type { Answers, Score } from "../types";
import { ACTIVE_VERSION } from "./versions";

const LEGACY_STORAGE_KEYS = [
  "sacaf-assessment-v0.6",
  "sacaf-assessment-v0.6.1",
];

function storageKey(version: string = ACTIVE_VERSION): string {
  return `sacaf-assessment-v${version}`;
}

function parseAnswers(raw: string): Answers | null {
  try {
    const parsed = JSON.parse(raw) as Answers;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeScore(value: unknown): Score | null {
  if (value === 0 || value === 1 || value === 2 || value === 3) return value;
  if (value === "na") return "na";
  return null;
}

/** Drop saved drafts from retired Beta versions. */
export function clearLegacyDrafts(): void {
  try {
    for (const key of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore quota / private-mode failures
  }
}

export function loadAnswers(version: string = ACTIVE_VERSION): Answers {
  try {
    clearLegacyDrafts();
    const raw = localStorage.getItem(storageKey(version));
    if (!raw) return {};
    return parseAnswers(raw) ?? {};
  } catch {
    return {};
  }
}

export function saveAnswers(
  answers: Answers,
  version: string = ACTIVE_VERSION,
): void {
  localStorage.setItem(storageKey(version), JSON.stringify(answers));
}

export function clearAnswers(version: string = ACTIVE_VERSION): void {
  localStorage.removeItem(storageKey(version));
}

export function hasSavedAnswers(version: string = ACTIVE_VERSION): boolean {
  const answers = loadAnswers(version);
  return Object.values(answers).some(
    (a) => normalizeScore(a?.score) !== null || Boolean(a?.notes?.trim()),
  );
}

export function normalizeLoadedAnswers(
  loaded: Answers,
  questionIds: number[],
  allowNaIds: Set<number>,
): Answers {
  const next: Answers = {};
  for (const id of questionIds) {
    const existing = loaded[id];
    let score = normalizeScore(existing?.score);
    if (score === "na" && !allowNaIds.has(id)) score = null;
    next[id] = {
      score,
      notes: typeof existing?.notes === "string" ? existing.notes : "",
    };
  }
  return next;
}

export function emptyAnswersFor(questionIds: number[]): Answers {
  const next: Answers = {};
  for (const id of questionIds) {
    next[id] = { score: null, notes: "" };
  }
  return next;
}

export { ACTIVE_VERSION, storageKey };
