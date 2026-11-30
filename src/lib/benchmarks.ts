import type { Tier } from "../types";
import snapshot from "../data/peer-benchmarks.json";
import { TIERS } from "./scoring";

export type BenchmarkMeasure = "Overall" | Tier;

export interface BenchmarkRow {
  measure: BenchmarkMeasure;
  saudi: number;
  global: number;
}

const measures: BenchmarkMeasure[] = ["Overall", ...TIERS];
export const PEER_BENCHMARKS: BenchmarkRow[] = measures.map((measure) => ({
  measure,
  saudi: snapshot.benchmarks[measure].saudi.base,
  global: snapshot.benchmarks[measure].global.base,
}));

const asOf = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
}).format(new Date(snapshot.asOf + "T00:00:00Z"));
export const BENCHMARK_SOURCE =
  `Modeled estimates for private companies using AI · Beta ${snapshot.version} · ${asOf} · Scores out of 3`;

export function showPeerBenchmarks(assessmentVersion: string): boolean {
  return assessmentVersion === snapshot.version;
}

export function deltaLabel(yours: number | null, peer: number): string {
  if (yours === null) return "—";
  // Reconcile the comparison with the two numbers shown in this row.
  const delta = Number(yours.toFixed(2)) - Number(peer.toFixed(2));
  if (delta === 0) return "in line";
  return delta > 0 ? `+${delta.toFixed(2)}` : delta.toFixed(2);
}
