import { START, END, diffDays, weekday, addDays } from "../lib/dates";
import { PHASES, AFTER_PHASE, FEAST_DAYS, CARB_UP_DAYS, JOUR_J, type Phase } from "../data/content";
import { SESSIONS, session, type Session, type Block } from "../data/sessions";
import type { Profile, DayDoc, Period, Equip } from "./types";

export type WeekSlot = "A" | "B" | "club" | "flex" | "rest";
export type DayType = "entrainement" | "repos" | "fete" | "recharge" | "jourj";

export interface DayPlan {
  date: string;
  index: number;
  week: number;
  dow: number;
  phase: Phase;
  period?: Period;
  atHome: boolean;
  equipment: Equip[];
  feast: boolean;
  carbUp: boolean;
  jourJ: boolean;
  after: boolean;
  bloc: 1 | 2;
  slot: WeekSlot;
  plannedId: string;
  sessionId: string;
  session: Session;
  overridden: boolean;
  optional: boolean;
  dayType: DayType;
}

/** 1 = premier jour du camp (30 novembre). */
export function campIndex(date: string): number {
  return diffDays(START, date) + 1;
}

export function weekOf(date: string): number {
  return Math.floor((campIndex(date) - 1) / 7) + 1;
}

export function weekStart(week: number): string {
  return addDays(START, (week - 1) * 7);
}

export function phaseOf(date: string): Phase {
  if (date > END) return AFTER_PHASE;
  return PHASES.find((p) => date >= p.from && date <= p.to) ?? PHASES[0];
}

export function periodFor(date: string, p: Profile): Period | undefined {
  return (p.periods ?? []).find((x) => date >= x.start && date <= x.end);
}

function circ(a: number, b: number): number {
  const d = Math.abs(a - b);
  return Math.min(d, 7 - d);
}

/** Semaine type : jours de club fixés par le club, muscu A et B espacées, séance libre ensuite. */
export function weekSchedule(p: Profile): WeekSlot[] {
  const slots: WeekSlot[] = Array(7).fill("rest");
  const club = [...new Set(p.clubDays ?? [])].filter((d) => d >= 0 && d <= 6);
  for (const d of club) slots[d] = "club";
  const free = [0, 1, 2, 3, 4, 5, 6].filter((d) => !club.includes(d));

  let lift: number[] = [];
  const chosen = (p.liftDays ?? []).filter((d) => free.includes(d));
  if (chosen.length === 2) {
    lift = [...chosen].sort((a, b) => a - b);
  } else if (free.length >= 2) {
    let best = -Infinity;
    for (let i = 0; i < free.length; i++) {
      for (let j = i + 1; j < free.length; j++) {
        const a = free[i];
        const b = free[j];
        let score = circ(a, b) * 10;
        if (a === 0 || b === 0) score += 2;
        if (a === 6 || b === 6) score -= 3;
        if (a === 5 || b === 5) score -= 1;
        if (score > best) {
          best = score;
          lift = [a, b];
        }
      }
    }
  } else {
    lift = free.slice(0, 2);
  }
  if (lift[0] !== undefined) slots[lift[0]] = "A";
  if (lift[1] !== undefined) slots[lift[1]] = "B";

  const rest = free.filter((d) => !lift.includes(d));
  let flex: number | null | undefined = p.flexDay;
  if (flex === undefined) {
    if (club.length >= 3 || rest.length === 0) {
      flex = null;
    } else {
      const busy = [...club, ...lift];
      let best = -Infinity;
      for (const d of rest) {
        const minDist = busy.length ? Math.min(...busy.map((b) => circ(d, b))) : 3;
        const score = minDist * 10 + (d === 5 ? 3 : 0) + (d === 6 ? 1 : 0);
        if (score > best) {
          best = score;
          flex = d;
        }
      }
    }
  }
  if (flex !== null && flex !== undefined && rest.includes(flex)) slots[flex] = "flex";
  return slots;
}

function blocOf(week: number): 1 | 2 {
  return week <= 5 ? 1 : 2;
}

/** Ce que veut dire un identifiant générique (« salleC », « A ») un jour donné. */
export function resolveSession(id: string, plan: Pick<DayPlan, "atHome" | "bloc">): string {
  const home = plan.atHome;
  switch (id) {
    case "A":
      return home ? "maisonA" : `salleA${plan.bloc}`;
    case "B":
      return home ? "maisonB" : `salleB${plan.bloc}`;
    case "salleC":
      return home ? "maisonA" : `salleC${plan.bloc}`;
    case "boxeClub":
      return home ? "shadowCorde" : "boxeClub";
    case "sac":
      return home ? "shadowCorde" : "sac";
    case "cardioMachine":
      return home ? "course" : "cardioMachine";
    case "express":
      return home ? "expressMaison" : "expressSalle";
    default:
      return SESSIONS[id] ? id : "reposActif";
  }
}

export function planDay(date: string, p: Profile, day?: DayDoc): DayPlan {
  const index = campIndex(date);
  const week = Math.max(1, weekOf(date));
  const dow = weekday(date);
  const period = periodFor(date, p);
  const equipment: Equip[] = period ? period.equipment : ["salle", "club", ...(p.homeEquipment ?? [])];
  const atHome = period ? !period.equipment.includes("salle") : false;
  const feast = FEAST_DAYS.includes(date);
  const carbUp = CARB_UP_DAYS.includes(date);
  const jourJ = date === JOUR_J;
  const after = date > END;
  const bloc = blocOf(week);
  const slot = weekSchedule(p)[dow];

  let plannedId: string;
  if (jourJ) plannedId = "jourJ";
  else if (feast) plannedId = "fete";
  else if (slot === "A" || slot === "B") plannedId = resolveSession(slot, { atHome, bloc });
  else if (slot === "club") plannedId = atHome || (period && !period.equipment.includes("club")) ? "shadowCorde" : "boxeClub";
  else if (slot === "flex") plannedId = resolveSession(p.flexDefault || "shadowCorde", { atHome, bloc });
  else plannedId = "reposActif";

  const override = day?.session?.override;
  const sessionId = override ? resolveSession(override, { atHome, bloc }) : plannedId;
  const s = session(sessionId);

  let dayType: DayType;
  if (jourJ) dayType = "jourj";
  else if (feast) dayType = "fete";
  else if (carbUp) dayType = "recharge";
  else if (s.kind === "muscu" || s.kind === "boxe" || (s.kind === "cardio" && s.id !== "marche")) dayType = "entrainement";
  else dayType = "repos";

  return {
    date, index, week, dow, phase: phaseOf(date), period, atHome, equipment, feast, carbUp, jourJ, after,
    bloc, slot, plannedId, sessionId, session: s, overridden: !!override && sessionId !== plannedId,
    optional: slot === "flex" && !override, dayType,
  };
}

const RIR_BY_WEEK = ["2", "3", "2", "1-2", "1-2", "1-2", "2", "1-2", "1", "2"];

export interface Prescription {
  blocks: Block[];
  rir: string;
  note: string;
}

/** Séries et marge d'effort (RIR = reps gardées en réserve) selon la semaine du camp. */
export function prescribe(s: Session, plan: Pick<DayPlan, "week" | "atHome">): Prescription {
  const blocks = (s.blocks ?? []).map((b) => ({ ...b }));
  const w = plan.week;
  if (s.where === "maison" || plan.atHome || s.kind === "jourj") {
    return { blocks, rir: "1-2", note: "Sans charge lourde, chaque série se termine à 1-2 reps de l'échec." };
  }
  if (s.id.startsWith("express")) {
    return { blocks, rir: "1-2", note: "Version courte : peu de séries, mais sérieuses." };
  }
  let note = "";
  if (w <= 1) {
    for (const b of blocks) b.sets = Math.min(b.sets, 2);
    note = "Semaine 1 : deux séries par exercice pour apprendre les gestes. Garde 3 reps en réserve.";
  } else if (w === 6) {
    note = "Retour à la salle : nouveaux exercices, garde 2 reps en réserve pour trouver tes charges.";
  } else if (w === 7 || w === 8 || w > 9) {
    blocks.forEach((b, i) => {
      if (i < 2) b.sets += 1;
    });
    note = w === 8 ? "Semaine la plus dure : une série de plus sur les deux premiers exercices, 1 rep en réserve." : "Une série de plus sur les deux premiers exercices.";
  } else if (w === 9) {
    for (const b of blocks) b.sets = Math.max(2, b.sets - 1);
    note = "Affûtage : une série de moins, même charge. Tu dois sortir frais.";
  } else {
    note = w === 2 ? "Trois séries maintenant. Garde 2 reps en réserve." : "Pousse un peu plus : 1 à 2 reps en réserve.";
  }
  return { blocks, rir: RIR_BY_WEEK[Math.min(w, 9)] ?? "1-2", note };
}

/** Séances prévues sur une semaine (pour l'aperçu du plan). */
export function weekPlans(week: number, p: Profile, days: Record<string, DayDoc>): DayPlan[] {
  const start = weekStart(week);
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    return planDay(d, p, days[d]);
  });
}

export const SLOT_SHORT: Record<WeekSlot, string> = {
  A: "Muscu A",
  B: "Muscu B",
  club: "Boxe",
  flex: "Libre",
  rest: "Repos",
};

export const SLOT_LABEL: Record<WeekSlot, string> = {
  A: "Muscu A",
  B: "Muscu B",
  club: "Boxe club",
  flex: "Séance libre",
  rest: "Repos",
};
