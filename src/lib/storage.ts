import type { Answers, Score } from "../types";
import { ACTIVE_VERSION, isKnownVersion, type KnownVersion } from "./versions";

function storageKey(version: string): string {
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

/** Load answers for one versioned key only — never cross-fill across versions. */
export function loadAnswers(version: string): Answers {
  try {
    const raw = localStorage.getItem(storageKey(version));
    if (!raw) return {};
    return parseAnswers(raw) ?? {};
  } catch {
    return {};
  }
}

export function saveAnswers(answers: Answers, version: string): void {
  localStorage.setItem(storageKey(version), JSON.stringify(answers));
}

export function clearAnswers(version: string): void {
  localStorage.removeItem(storageKey(version));
}

export function hasSavedAnswers(version: string): boolean {
  const answers = loadAnswers(version);
  return Object.values(answers).some(
    (a) => normalizeScore(a?.score) !== null || Boolean(a?.notes?.trim()),
  );
}

/** Prefer an in-progress active draft; otherwise surface the newest legacy draft. */
export function resolveInitialVersion(): KnownVersion {
  if (hasSavedAnswers(ACTIVE_VERSION)) return ACTIVE_VERSION;
  for (const version of ["0.6.1", "0.6"] as const) {
    if (hasSavedAnswers(version)) return version;
  }
  return ACTIVE_VERSION;
}

export function listDraftVersions(): KnownVersion[] {
  return (["0.7", "0.6.1", "0.6"] as const).filter((v) => hasSavedAnswers(v));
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

export { ACTIVE_VERSION, isKnownVersion, storageKey };
