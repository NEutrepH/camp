// Fatigue musculaire, sur le principe du modèle « séries dures » d'openGym :
// - une séance coûte à chaque muscle ses séries dures (muscles secondaires : 0,4),
//   plafonnées à 12 par séance ; 8 séries = 1 unité de stimulus ;
// - le stimulus décroît avec une demi-vie propre à chaque muscle (24, 30 ou 48 h) ;
// - un muscle peu entraîné récemment encaisse plus (gain aigu/chronique borné entre 0,5 et 2,
//   avec une base de 4 séries par semaine) : c'est l'effet « première séance » du débutant ;
// - fatigue = 1 − exp(−somme) : moins de 0,25 prêt, jusqu'à 0,5 en récup, au-delà cramé.
import { MUSCLES, EXERCISE_MUSCLES, SESSION_LOAD, type Muscle } from "../data/muscles";
import { session as sessionMeta } from "../data/sessions";
import { addDays } from "../lib/dates";
import type { DayDoc } from "./types";

const H = 3600 * 1000;
const DAY = 24 * H;
const SETS_PER_UNIT = 8;
const MAX_SETS = 12;
const NOVICE_WEEKLY = 4;

export type Sets = Partial<Record<Muscle, number>>;

export interface Stimulus {
  t: number;
  date: string;
  sets: Sets;
  label: string;
}

/** Heure à laquelle une séance a compté : sa fin notée, sinon 18 h ce jour-là. */
export function sessionTime(date: string, day: DayDoc): number {
  const s = day.session;
  if (s?.finishedAt) return s.finishedAt;
  if (s?.startedAt) return s.startedAt;
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d, 18, 0, 0).getTime();
}

/** Séries par muscle de chaque séance faite, sur les `lookback` derniers jours. */
export function stimuli(
  days: Record<string, DayDoc>,
  sessionIdOf: (date: string, day: DayDoc) => string,
  today: string,
  lookback = 35,
): Stimulus[] {
  const from = addDays(today, -lookback);
  const out: Stimulus[] = [];
  for (const [date, day] of Object.entries(days)) {
    if (date < from || date > today) continue;
    const s = day.session;
    if (!s) continue;
    const sets: Sets = {};
    const add = (m: Muscle, n: number) => {
      sets[m] = (sets[m] ?? 0) + n;
    };
    let lifted = false;
    for (const [exId, arr] of Object.entries(s.sets ?? {})) {
      const n = arr.filter((x) => x.done && (x.reps ?? 0) > 0).length;
      const map = EXERCISE_MUSCLES[exId];
      if (!n || !map) continue;
      lifted = true;
      for (const m of map.p) add(m, n);
      for (const m of map.s ?? []) add(m, 0.4 * n);
    }
    const id = sessionIdOf(date, day);
    if (!lifted && s.done && SESSION_LOAD[id]) {
      const meta = sessionMeta(id);
      const minutes = s.min ?? meta.min;
      const scale = Math.min(2, Math.max(0.3, (minutes / meta.min) * (s.rpe ? s.rpe / 7 : 1)));
      for (const [m, v] of Object.entries(SESSION_LOAD[id]!)) add(m as Muscle, (v as number) * scale);
    }
    for (const m of Object.keys(sets) as Muscle[]) sets[m] = Math.min(MAX_SETS, sets[m]!);
    if (Object.keys(sets).length) out.push({ t: sessionTime(date, day), date, sets, label: sessionMeta(id).short });
  }
  return out.sort((a, b) => a.t - b.t);
}

function gainAt(list: Stimulus[], i: number, m: Muscle): number {
  const t = list[i].t;
  let acute = 0;
  let chronic = 0;
  for (let k = 0; k <= i; k++) {
    const x = list[k];
    const v = x.sets[m] ?? 0;
    if (!v) continue;
    if (t - x.t <= 7 * DAY) acute += v;
    if (t - x.t <= 28 * DAY) chronic += v;
  }
  const g = (acute + NOVICE_WEEKLY) / (chronic / 4 + NOVICE_WEEKLY);
  return Math.min(2, Math.max(0.5, g));
}

export type MuscleMap = Record<Muscle, number>;

/** Contributions (stimulus × gain) par séance et par muscle, calculées une fois. */
function contributions(list: Stimulus[]): { t: number; c: Partial<Record<Muscle, number>> }[] {
  return list.map((x, i) => {
    const c: Partial<Record<Muscle, number>> = {};
    for (const [m, v] of Object.entries(x.sets)) {
      if (v) c[m as Muscle] = ((v as number) / SETS_PER_UNIT) * gainAt(list, i, m as Muscle);
    }
    return { t: x.t, c };
  });
}

function fatigueFrom(contrib: ReturnType<typeof contributions>, m: Muscle, hl: number, now: number): number {
  let sum = 0;
  for (const x of contrib) {
    const v = x.c[m];
    if (!v || x.t > now) continue;
    sum += v * 0.5 ** ((now - x.t) / (hl * H));
  }
  return 1 - Math.exp(-sum);
}

export function fatigueAt(list: Stimulus[], now: number): MuscleMap {
  const contrib = contributions(list);
  const out = {} as MuscleMap;
  for (const mu of MUSCLES) out[mu.id] = fatigueFrom(contrib, mu.id, mu.hl, now);
  return out;
}

export type FatigueState = "pret" | "recup" | "crame";

export function stateOf(f: number): FatigueState {
  return f > 0.5 ? "crame" : f >= 0.25 ? "recup" : "pret";
}

export const STATE_LABEL: Record<FatigueState, string> = { pret: "prêt", recup: "en récup", crame: "cramé" };

/** Heures avant qu'un muscle repasse sous 0,25 (au repos complet). */
export function hoursUntilReady(list: Stimulus[], m: Muscle, now: number): number {
  const contrib = contributions(list);
  const hl = MUSCLES.find((x) => x.id === m)?.hl ?? 30;
  for (let h = 0; h <= 168; h += 2) {
    if (fatigueFrom(contrib, m, hl, now + h * H) < 0.25) return h;
  }
  return 168;
}

/** Séries de la semaine en cours (lundi → maintenant), par muscle. */
export function weekSets(list: Stimulus[], weekStartDate: string): MuscleMap {
  const out = Object.fromEntries(MUSCLES.map((m) => [m.id, 0])) as MuscleMap;
  for (const x of list) {
    if (x.date < weekStartDate) continue;
    for (const [m, v] of Object.entries(x.sets)) out[m as Muscle] += v as number;
  }
  return out;
}

/** Jours depuis la dernière vraie séance (au moins une série principale) de chaque muscle. */
export function daysSinceTrained(list: Stimulus[], now: number): Record<Muscle, number | null> {
  const out = {} as Record<Muscle, number | null>;
  for (const mu of MUSCLES) {
    const last = [...list].reverse().find((x) => (x.sets[mu.id] ?? 0) >= 1);
    out[mu.id] = last ? Math.max(0, (now - last.t) / DAY) : null;
  }
  return out;
}

/** Muscles principaux d'une séance de muscu (pour comparer à la fatigue). */
export function sessionMuscles(exIds: string[]): Muscle[] {
  const s = new Set<Muscle>();
  for (const id of exIds) for (const m of EXERCISE_MUSCLES[id]?.p ?? []) s.add(m);
  return [...s];
}
