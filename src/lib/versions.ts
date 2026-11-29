import type { SacafData } from "../types";
import sacaf06 from "../data/sacaf-0.6.json";
import sacaf061 from "../data/sacaf-0.6.1.json";
import sacaf07 from "../data/sacaf-0.7.json";

export const ACTIVE_VERSION = "0.7";

export const KNOWN_VERSIONS = ["0.7", "0.6.1", "0.6"] as const;
export type KnownVersion = (typeof KNOWN_VERSIONS)[number];

const DATA_BY_VERSION: Record<KnownVersion, SacafData> = {
  "0.7": sacaf07 as SacafData,
  "0.6.1": sacaf061 as SacafData,
  "0.6": sacaf06 as SacafData,
};

export function isKnownVersion(version: string): version is KnownVersion {
  return (KNOWN_VERSIONS as readonly string[]).includes(version);
}

export function dataForVersion(version: string): SacafData {
  if (isKnownVersion(version)) return DATA_BY_VERSION[version];
  return DATA_BY_VERSION[ACTIVE_VERSION];
}

export function activeData(): SacafData {
  return DATA_BY_VERSION[ACTIVE_VERSION];
}
