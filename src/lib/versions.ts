import type { SacafData } from "../types";
import sacaf from "../data/sacaf.json";

/** Single published assessment version. */
export const ACTIVE_VERSION = "0.7";

const DATA = sacaf as SacafData;

export function assessmentData(): SacafData {
  return DATA;
}
