import type { ReturnState, View } from "../types";
import { ACTIVE_VERSION } from "./versions";

const RETURN_KEY = "sacaf-return-v1";

export function saveReturnState(view: View, index: number): void {
  if (view === "privacy") return;
  const payload: ReturnState = { view, index, version: ACTIVE_VERSION };
  sessionStorage.setItem(RETURN_KEY, JSON.stringify(payload));
}

export function loadReturnState(): ReturnState {
  try {
    const raw = sessionStorage.getItem(RETURN_KEY);
    if (!raw) return { view: "home", index: 0, version: ACTIVE_VERSION };
    const parsed = JSON.parse(raw) as ReturnState;
    if (
      parsed &&
      (parsed.view === "home" ||
        parsed.view === "assessment" ||
        parsed.view === "report") &&
      typeof parsed.index === "number"
    ) {
      return {
        view: parsed.view,
        index: parsed.index,
        version: ACTIVE_VERSION,
      };
    }
  } catch {
    // fall through
  }
  return { view: "home", index: 0, version: ACTIVE_VERSION };
}

export function clearReturnState(): void {
  sessionStorage.removeItem(RETURN_KEY);
}
