import type { Exercise } from "../data/exercises";
import type { Block } from "../data/sessions";
import type { DayDoc, SetLog } from "./types";

export function parseRange(reps: string): [number, number] | null {
  const m = reps.match(/^(\d+)\s*(?:-\s*(\d+))?/);
  if (!m || /s\b/.test(reps.replace(/\/.*/, ""))) return null;
  const lo = Number(m[1]);
  const hi = m[2] ? Number(m[2]) : lo;
  return [lo, hi];
}

export interface LastPerf {
  date: string;
  sets: SetLog[];
}

export function lastPerformance(exId: string, before: string, days: Record<string, DayDoc>): LastPerf | null {
  const dates = Object.keys(days).filter((d) => d < before).sort().reverse();
  for (const d of dates) {
    const sets = days[d]?.session?.sets?.[exId]?.filter((s) => s.done && (s.reps ?? 0) > 0);
    if (sets && sets.length) return { date: d, sets };
  }
  return null;
}

const LOWER = /Quadriceps|Fessiers|Ischios/;

export function increment(ex: Exercise, kg: number): number {
  if (kg < 10) return 1;
  if (LOWER.test(ex.muscles) && kg >= 40) return 5;
  return 2.5;
}

export interface Suggestion {
  kg?: number;
  text: string;
  up?: boolean;
}

/** Double progression : on monte la charge quand toutes les séries atteignent le haut de la fourchette. */
export function suggest(ex: Exercise, block: Block, last: LastPerf | null): Suggestion {
  const range = parseRange(block.reps);
  if (!last) {
    if (ex.load === "kg") return { text: "Première fois : trouve une charge où la dernière rep est dure mais propre." };
    if (ex.load === "assist") return { text: "Première fois : choisis l'aide qui te laisse faire le bas de la fourchette." };
    return { text: "Note tes reps : la prochaine fois, tu essaieras d'en faire une de plus." };
  }
  const kgs = last.sets.map((s) => s.kg ?? 0);
  const kg = kgs.length ? Math.max(...kgs) : 0;
  const reps = last.sets.map((s) => s.reps ?? 0);
  if (!range || ex.load === "reps" || ex.load === "temps") {
    const best = Math.max(...reps);
    return { text: `Dernière fois : ${best} au mieux. Vise ${best + 1}.` };
  }
  const [lo, hi] = range;
  const allTop = reps.every((r) => r >= hi) && reps.length >= Math.min(2, block.sets);
  const anyLow = reps.some((r) => r < lo);
  if (ex.load === "assist") {
    if (allTop) return { kg: Math.max(0, kg - 5), text: `Toutes tes séries au max : 5 kg d'aide en moins (${fmtKg(Math.max(0, kg - 5))}).`, up: true };
    return { kg, text: anyLow ? "Garde la même aide, vise le bas de la fourchette." : "Même aide, une rep de plus." };
  }
  if (allTop && kg > 0) {
    const next = kg + increment(ex, kg);
    return { kg: next, text: `Tu as fait ${hi} partout : monte à ${fmtKg(next)}.`, up: true };
  }
  if (anyLow && reps.filter((r) => r < lo - 2).length >= 2 && kg > 0) {
    const back = Math.max(0, kg - increment(ex, kg));
    return { kg: back, text: `Trop lourd la dernière fois : redescends à ${fmtKg(back)} et soigne le geste.` };
  }
  return { kg, text: `Même charge (${fmtKg(kg)}), une rep de plus sur au moins une série.` };
}

export function fmtKg(kg: number): string {
  return `${String(Math.round(kg * 10) / 10).replace(".", ",")} kg`;
}

export function e1rm(kg: number, reps: number): number {
  return kg * (1 + reps / 30);
}

export interface Best {
  exId: string;
  kg: number;
  reps: number;
  date: string;
  score: number;
}

/** Meilleure série par exercice (charge × reps, estimée en 1RM). */
export function bests(days: Record<string, DayDoc>, until?: string, from?: string): Record<string, Best> {
  const out: Record<string, Best> = {};
  for (const [date, d] of Object.entries(days)) {
    if (until && date > until) continue;
    if (from && date < from) continue;
    for (const [exId, sets] of Object.entries(d.session?.sets ?? {})) {
      for (const s of sets) {
        if (!s.done || !s.reps) continue;
        const kg = s.kg ?? 0;
        const score = kg > 0 ? e1rm(kg, s.reps) : s.reps;
        if (!out[exId] || score > out[exId].score) out[exId] = { exId, kg, reps: s.reps, date, score };
      }
    }
  }
  return out;
}

/** Nombre d'exercices battus entre `from` et `to` par rapport à tout ce qui précède. */
export function recordsBetween(days: Record<string, DayDoc>, from: string, to: string): number {
  const prior: Record<string, Best> = {};
  const recent: Record<string, Best> = {};
  for (const [date, d] of Object.entries(days)) {
    const target = date < from ? prior : date <= to ? recent : null;
    if (!target) continue;
    for (const [exId, sets] of Object.entries(d.session?.sets ?? {})) {
      for (const s of sets) {
        if (!s.done || !s.reps) continue;
        const kg = s.kg ?? 0;
        const score = kg > 0 ? e1rm(kg, s.reps) : s.reps;
        if (!target[exId] || score > target[exId].score) target[exId] = { exId, kg, reps: s.reps, date, score };
      }
    }
  }
  return Object.values(recent).filter((r) => prior[r.exId] && r.score > prior[r.exId].score + 0.01).length;
}
