import { sleepHours, addDays } from "../lib/dates";
import type { DayDoc } from "./types";
import type { DayPlan } from "./plan";
import type { Targets, DayTotals } from "./nutrition";
import { clamp } from "./nutrition";
import { waterMl } from "./drinks";

export interface ScorePart {
  key: string;
  label: string;
  pts: number;
  max: number;
  ok: boolean;
}

export interface DayScore {
  total: number;
  parts: ScorePart[];
  validated: boolean;
}

export const X_THRESHOLD = 75;

/** Score du jour sur 100. La croix du calendrier tombe à 75. */
export function scoreDay(day: DayDoc | undefined, plan: DayPlan, t: Targets, totals: DayTotals): DayScore {
  const d = day ?? {};
  const parts: ScorePart[] = [];
  const kind = plan.session.kind;
  const restDay = kind === "repos" || kind === "fete";
  const done = !!d.session?.done;
  const optionalSkip = plan.optional && !done;
  if (!optionalSkip) {
    const ok = restDay ? true : done;
    parts.push({ key: "seance", label: restDay ? "Repos respecté" : "Séance", pts: ok ? 25 : 0, max: 25, ok });
  }

  const pr = t.p > 0 ? totals.p / t.p : 0;
  const pPts = clamp((pr - 0.5) / 0.4, 0, 1) * 20;
  parts.push({ key: "proteines", label: "Protéines", pts: pPts, max: 20, ok: pr >= 0.9 });

  let kPts = 0;
  if (totals.logged) {
    const gap = Math.abs(totals.kcal - t.kcal) / t.kcal;
    kPts = clamp((0.35 - gap) / 0.25, 0, 1) * 15;
  }
  parts.push({ key: "calories", label: "Calories", pts: kPts, max: 15, ok: kPts >= 14.9 });

  const sr = d.steps ? d.steps / t.steps : 0;
  parts.push({ key: "pas", label: "Pas", pts: clamp((sr - 0.5) / 0.5, 0, 1) * 15, max: 15, ok: sr >= 1 });

  const h = sleepHours(d.sleep?.bed, d.sleep?.wake);
  const sPts = h === null ? 0 : clamp((h - 5) / (t.tib - 0.5 - 5), 0, 1) * 15;
  parts.push({ key: "sommeil", label: "Sommeil", pts: sPts, max: 15, ok: h !== null && h >= t.tib - 0.5 });

  const wr = waterMl(d) / t.water;
  parts.push({ key: "eau", label: "Eau", pts: clamp((wr - 0.5) / 0.5, 0, 1) * 5, max: 5, ok: wr >= 1 });

  const creat = !!d.supp?.creatine;
  parts.push({ key: "creatine", label: "Créatine", pts: creat ? 5 : 0, max: 5, ok: creat });

  const max = parts.reduce((s, p) => s + p.max, 0);
  const raw = parts.reduce((s, p) => s + p.pts, 0);
  const total = Math.round((raw / max) * 100);
  return { total, parts, validated: total >= X_THRESHOLD };
}

/** Jours validés d'affilée, en comptant aujourd'hui s'il est déjà validé. */
export function streak(today: string, validated: (date: string) => boolean, start: string): number {
  let n = 0;
  let d = validated(today) ? today : addDays(today, -1);
  while (d >= start && validated(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}
