// Tout ce qu'il faut savoir d'une journée, calculé à partir des données enregistrées.
import { START, END, addDays, sleepHours } from "../lib/dates";
import { planDay, type DayPlan } from "./plan";
import { dayTargets, dayMeals, dayTotals, base, type Targets, type MealView, type DayTotals } from "./nutrition";
import { scoreDay, type DayScore, X_THRESHOLD } from "./score";
import { currentWeight } from "./progress";
import type { DayDoc, Profile } from "./types";
import type { StoreState } from "../store/store";

export interface DayModel {
  date: string;
  day?: DayDoc;
  plan: DayPlan;
  targets: Targets;
  meals: MealView[];
  totals: DayTotals;
  score: DayScore;
  weight: number;
}

let cacheRev = -1;
const cache = new Map<string, DayModel>();

export function dayModel(s: Pick<StoreState, "profile" | "days" | "rev">, date: string): DayModel | null {
  const p = s.profile;
  if (!p) return null;
  if (s.rev !== cacheRev) {
    cache.clear();
    cacheRev = s.rev;
  }
  const hit = cache.get(date);
  if (hit) return hit;
  const day = s.days[date];
  const plan = planDay(date, p, day);
  const weight = currentWeight(p, s.days, date);
  const targets = dayTargets(p, plan, weight);
  const meals = dayMeals(plan, targets, day);
  const totals = dayTotals(meals, day);
  const score = scoreDay(day, plan, targets, totals);
  const m = { date, day, plan, targets, meals, totals, score, weight };
  cache.set(date, m);
  return m;
}

export function validated(s: Pick<StoreState, "profile" | "days" | "rev">, date: string): boolean {
  const m = dayModel(s, date);
  return !!m && m.score.total >= X_THRESHOLD;
}

/** Déficit prévu un jour donné, au poids de départ (pour la projection). */
export function plannedDeficit(p: Profile, date: string): number {
  const plan = planDay(date, p);
  const t = dayTargets(p, plan, p.startWeightKg);
  return base(p, p.startWeightKg).tdee - t.kcal;
}

export interface WeekStats {
  sleep: number | null;
  steps: number | null;
  protein: number | null;
  kcal: number | null;
  sessionsDone: number;
  sessionsPlanned: number;
  xs: number;
  days: number;
}

/** Moyennes sur les `n` jours qui finissent à `to` (compris). */
export function stats(s: Pick<StoreState, "profile" | "days" | "rev">, to: string, n = 7): WeekStats {
  const sleeps: number[] = [];
  const steps: number[] = [];
  const prot: number[] = [];
  const kcal: number[] = [];
  let done = 0;
  let planned = 0;
  let xs = 0;
  let count = 0;
  for (let i = 0; i < n; i++) {
    const d = addDays(to, -i);
    if (d < START) break;
    const m = dayModel(s, d);
    if (!m) continue;
    count++;
    const h = sleepHours(m.day?.sleep?.bed, m.day?.sleep?.wake);
    if (h !== null) sleeps.push(h);
    if (m.day?.steps) steps.push(m.day.steps);
    if (m.totals.logged) {
      prot.push(m.totals.p);
      kcal.push(m.totals.kcal);
    }
    const k = m.plan.session.kind;
    if (k !== "repos" && k !== "fete" && !m.plan.optional) planned++;
    if (m.day?.session?.done && k !== "repos" && k !== "fete") done++;
    if (m.score.validated) xs++;
  }
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  return { sleep: avg(sleeps), steps: avg(steps), protein: avg(prot), kcal: avg(kcal), sessionsDone: done, sessionsPlanned: planned, xs, days: count };
}

export function campProgress(date: string): { day: number; left: number; total: number } {
  const total = 63;
  const day = Math.min(total, Math.max(0, Math.round((Date.parse(date) - Date.parse(START)) / 86400000) + 1));
  const left = Math.max(0, Math.round((Date.parse(END) - Date.parse(date)) / 86400000));
  return { day, left, total };
}
