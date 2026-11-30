import { START, END, addDays, diffDays } from "../lib/dates";
import { weekStart } from "./plan";
import type { DayDoc, Profile } from "./types";

export interface WeightPoint {
  date: string;
  w: number;
  t: number;
}

/** Poids du matin et tendance lissée (moyenne mobile exponentielle, ~1 semaine). */
export function weightTrend(days: Record<string, DayDoc>): WeightPoint[] {
  const pts = Object.entries(days)
    .filter(([, d]) => typeof d.weight === "number" && d.weight > 30 && d.weight < 300)
    .map(([date, d]) => ({ date, w: d.weight as number }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  const out: WeightPoint[] = [];
  let t = 0;
  let prev = "";
  for (const p of pts) {
    if (!out.length) t = p.w;
    else {
      const gap = Math.max(1, diffDays(prev, p.date));
      const alpha = 1 - Math.pow(1 - 0.22, gap);
      t = t + alpha * (p.w - t);
    }
    prev = p.date;
    out.push({ date: p.date, w: p.w, t });
  }
  return out;
}

export function currentWeight(p: Profile, days: Record<string, DayDoc>, upTo?: string): number {
  const tr = weightTrend(days).filter((x) => !upTo || x.date <= upTo);
  return tr.length ? tr[tr.length - 1].t : p.startWeightKg;
}

export function weekAverage(days: Record<string, DayDoc>, week: number): { avg: number | null; n: number } {
  const start = weekStart(week);
  const ws: number[] = [];
  for (let i = 0; i < 7; i++) {
    const w = days[addDays(start, i)]?.weight;
    if (typeof w === "number") ws.push(w);
  }
  return { avg: ws.length ? ws.reduce((a, b) => a + b, 0) / ws.length : null, n: ws.length };
}

export interface Adjustment {
  delta: number;
  reason: string;
  rate: number | null;
}

/**
 * Ajustement automatique au bilan. On ne touche à rien les deux premières semaines
 * (eau, créatine), pendant les fêtes et la semaine qui suit, ni la dernière semaine.
 */
export function weeklyAdjustment(week: number, days: Record<string, DayDoc>, targetRate: number): Adjustment {
  const cur = weekAverage(days, week);
  const prev = weekAverage(days, week - 1);
  const rate = cur.avg && prev.avg ? ((prev.avg - cur.avg) / prev.avg) * 100 : null;
  if (![3, 7, 8].includes(week)) {
    const why = week <= 2
      ? "Les deux premières semaines, la balance bouge surtout à cause de l'eau et de la créatine : on ne change rien."
      : week <= 6
        ? "Fêtes et retour de fêtes : le poids est faussé par le sel et les glucides, on attend."
        : "Dernière ligne droite : on garde le cap.";
    return { delta: 0, reason: why, rate };
  }
  if (cur.n < 4 || prev.n < 4) {
    return { delta: 0, reason: "Pas assez de pesées cette semaine ou la précédente (4 minimum) pour décider.", rate };
  }
  if (rate === null) return { delta: 0, reason: "Pas de données.", rate };
  if (targetRate > 0) {
    if (rate < targetRate * 0.45) return { delta: -150, reason: `Tu perds ${fmtPct(rate)} par semaine, l'objectif est ${fmtPct(targetRate)} : −150 kcal par jour.`, rate };
    if (rate > targetRate * 1.65) return { delta: 150, reason: `Tu perds ${fmtPct(rate)} par semaine, c'est trop vite pour garder le muscle : +150 kcal par jour.`, rate };
    return { delta: 0, reason: `Tu perds ${fmtPct(rate)} par semaine : pile dans la cible, on ne touche à rien.`, rate };
  }
  const gain = -rate;
  const want = -targetRate;
  if (gain < want * 0.4) return { delta: 150, reason: `Tu prends ${fmtPct(gain)} par semaine, c'est trop lent : +150 kcal.`, rate };
  if (gain > want * 2) return { delta: -150, reason: `Tu prends ${fmtPct(gain)} par semaine, c'est trop vite : −150 kcal.`, rate };
  return { delta: 0, reason: "Rythme correct, on garde.", rate };
}

export function fmtPct(x: number): string {
  return `${x.toFixed(1).replace(".", ",")} %`;
}

export interface Projection {
  fatKg: number;
  low: number;
  high: number;
  waterKg: number;
  endWeight: number;
}

/** Projection au 31 janvier à partir des déficits prévus jour par jour. */
export function projection(p: Profile, dailyDeficit: (date: string) => number): Projection {
  let total = 0;
  for (let d = START; d <= END; d = addDays(d, 1)) total += Math.max(0, dailyDeficit(d));
  const fatKg = total / 7700;
  const waterKg = 1;
  return {
    fatKg,
    low: fatKg * 0.7,
    high: fatKg * 1.15,
    waterKg,
    endWeight: p.startWeightKg - fatKg + waterKg,
  };
}
