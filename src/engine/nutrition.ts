import { INGREDIENTS, RECIPES, OUTSIDE, SLOTS, type Recipe, type Outside, type Slot, type Ingredient } from "../data/foods";
import { fmtHM, hm, addDays } from "../lib/dates";
import type { Profile, DayDoc } from "./types";
import type { DayPlan } from "./plan";
import { drinkEffect } from "./drinks";

export interface Macros {
  kcal: number;
  p: number;
  c: number;
  f: number;
}

export type GoalMode = "masse" | "seche" | "recompo";

export function goalMode(p: Profile): GoalMode {
  if (p.goal && p.goal !== "auto") return p.goal;
  if (p.bodyStart === "maigre") return "masse";
  if (p.bodyStart === "sec") return "recompo";
  return "seche";
}

/** Rythme de perte visé, en % du poids par semaine. */
export function lossRate(p: Profile): number {
  const m = goalMode(p);
  if (m !== "seche") return m === "masse" ? -0.3 : 0.3;
  return p.bodyStart === "gras" ? 0.8 : 0.6;
}

const BF_GUESS: Record<string, [number, number]> = {
  maigre: [0.12, 0.21],
  sec: [0.15, 0.24],
  ventre: [0.22, 0.31],
  gras: [0.28, 0.37],
};

export function bodyFat(p: Profile, weight: number): number {
  if (p.sex === "h" && p.waistCm && p.neckCm && p.heightCm && p.waistCm > p.neckCm) {
    const bf = 495 / (1.0324 - 0.19077 * Math.log10(p.waistCm - p.neckCm) + 0.15456 * Math.log10(p.heightCm)) - 450;
    if (bf > 5 && bf < 50) return bf / 100;
  }
  void weight;
  const g = BF_GUESS[p.bodyStart] ?? BF_GUESS.ventre;
  return p.sex === "f" ? g[1] : g[0];
}

export function bmr(p: Profile, weight: number): number {
  return 10 * weight + 6.25 * p.heightCm - 5 * p.age + (p.sex === "f" ? -161 : 5);
}

export function activityFactor(p: Profile): number {
  if (p.stepsBaseline >= 9000) return 1.6;
  if (p.stepsBaseline < 4000) return 1.5;
  return 1.55;
}

export interface Base {
  weight: number;
  bmr: number;
  tdee: number;
  deficit: number;
  kcal: number;
  floor: number;
  protein: number;
  lbm: number;
  bf: number;
  mode: GoalMode;
}

export function base(p: Profile, weight: number): Base {
  const b = bmr(p, weight);
  const tdee = b * activityFactor(p);
  const mode = goalMode(p);
  let deficit: number;
  if (mode === "seche") deficit = Math.min((lossRate(p) / 100) * weight * 1100, 0.25 * tdee);
  else if (mode === "recompo") deficit = 0.1 * tdee;
  else deficit = -0.1 * tdee;
  const floor = Math.max(b, p.sex === "f" ? 1200 : 1500);
  const bf = bodyFat(p, weight);
  const lbm = weight * (1 - bf);
  const protein = clamp(round5(2.4 * lbm), 100, 230);
  const kcal = Math.max(floor, tdee - deficit + (p.kcalAdjust || 0));
  return { weight, bmr: b, tdee, deficit, kcal, floor, protein, lbm, bf, mode };
}

export interface Targets extends Macros {
  label: string;
  note: string;
  base: Base;
  water: number;
  steps: number;
  tib: number;
  bed: string;
  wake: string;
  cafCutoff: string;
}

export function stepsTarget(p: Profile, week: number, atHome: boolean): number {
  const start = clamp(round500(p.stepsBaseline + 2000), 7000, 10000);
  let t = start + 1000 * (Math.min(week, 9) - 1);
  t = Math.min(t, week >= 6 && week <= 8 ? 11000 : 10000);
  if (atHome) t = Math.min(t, 10000);
  return Math.max(start, t);
}

/** Temps au lit visé : on remonte doucement depuis moins de 6 h. */
export function timeInBed(week: number): number {
  if (week <= 1) return 7;
  if (week === 2) return 7.5;
  return 8;
}

export function dayTargets(p: Profile, plan: DayPlan, weight: number): Targets {
  const b = base(p, weight);
  let kcal: number;
  let label: string;
  let note = "";
  const adjust = p.kcalAdjust || 0;
  if (plan.dayType === "fete") {
    kcal = b.tdee;
    label = "Jour de fête";
    note = "Calories à l'équilibre : profite, sans excès.";
  } else if (plan.dayType === "jourj") {
    kcal = b.tdee;
    label = "Jour J";
    note = "À l'équilibre, des glucides au repas d'avant les photos.";
  } else if (plan.dayType === "recharge") {
    kcal = b.tdee;
    label = "Recharge en glucides";
    note = "Plus de glucides, moins de gras : les muscles se remplissent pour le 31.";
  } else if (plan.atHome && b.mode === "seche") {
    kcal = b.tdee - 0.6 * b.deficit + adjust + (plan.dayType === "entrainement" ? 50 : -100);
    label = plan.period?.label ? `${plan.period.label} · déficit léger` : "Hors de chez toi · déficit léger";
    note = "Déficit plus doux tant que tu ne gères pas toute ta cuisine.";
  } else if (plan.dayType === "entrainement") {
    kcal = b.kcal + 75;
    label = "Jour d'entraînement";
  } else {
    kcal = b.kcal - 150;
    label = "Jour de repos";
    note = "Un peu moins de glucides qu'un jour d'entraînement.";
  }
  kcal = Math.round(Math.max(b.floor, kcal) / 10) * 10;
  const pTarget = b.protein;
  const minFat = p.sex === "f" ? 45 : 50;
  const f = plan.dayType === "recharge" ? Math.round(0.5 * weight) : Math.round(Math.max(minFat, (0.27 * kcal) / 9));
  const c = Math.max(80, Math.round((kcal - 4 * pTarget - 9 * f) / 4));

  const bonus = plan.session.kind === "boxe" ? 750 : plan.session.kind === "muscu" || plan.session.kind === "cardio" ? 500 : 0;
  const water = Math.min(4500, Math.round((weight * 33 + bonus) / 250) * 250);

  const tib = timeInBed(plan.week);
  const wakeMin = hm(p.wakeTime) ?? 8 * 60;
  const bedMin = wakeMin - tib * 60;
  const cutoffMin = Math.min(bedMin - 8 * 60 + 1440 * (bedMin - 8 * 60 < 0 ? 1 : 0), 17 * 60);

  return {
    kcal, p: pTarget, c, f, label, note, base: b, water,
    steps: stepsTarget(p, plan.week, plan.atHome),
    tib, bed: fmtHM(bedMin), wake: fmtHM(wakeMin), cafCutoff: fmtHM(Math.max(cutoffMin, 12 * 60)),
  };
}

// ---------- Repas ----------

export interface ScaledItem {
  id: string;
  name: string;
  g: number;
  units?: number;
  unitLabel?: string;
  macros: Macros;
}

export interface MealView {
  slot: Slot;
  label: string;
  kind: "recette" | "dehors";
  id: string;
  name: string;
  recipe?: Recipe;
  outside?: Outside;
  items: ScaledItem[];
  macros: Macros;
  target: Macros;
  done: boolean;
  replaced: boolean;
  rotated: boolean;
}

function round5(x: number): number {
  return Math.round(x / 5) * 5;
}

function round500(x: number): number {
  return Math.round(x / 500) * 500;
}

export function clamp(x: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, x));
}

function macrosOf(ing: Ingredient, g: number): Macros {
  const k = g / 100;
  return { kcal: ing.kcal * k, p: ing.p * k, c: ing.c * k, f: ing.f * k };
}

export function addM(a: Macros, b: Macros): Macros {
  return { kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f };
}

export const ZERO: Macros = { kcal: 0, p: 0, c: 0, f: 0 };

function roundGrams(ing: Ingredient, g: number): { g: number; units?: number } {
  if (ing.unit) {
    const step = ing.id === "whey" ? 0.5 : 1;
    const units = Math.max(step, Math.round(g / ing.unit.g / step) * step);
    return { g: units * ing.unit.g, units };
  }
  if (g < 100) return { g: Math.max(5, Math.round(g / 5) * 5) };
  return { g: Math.round(g / 10) * 10 };
}

/** Ajuste les quantités d'une recette à une cible : d'abord les protéines, puis les glucides. */
export function scaleRecipe(r: Recipe, target: Macros): { items: ScaledItem[]; macros: Macros } {
  const rows = r.items.map(([id, g]) => ({ ing: INGREDIENTS[id], g })).filter((x) => x.ing);
  const sum = (role: string | null, key: keyof Macros, mult: Record<string, number> = {}) =>
    rows.reduce((s, x) => (role === null || x.ing.role === role ? s + macrosOf(x.ing, x.g * (mult[x.ing.role] ?? 1))[key] : s), 0);

  const pFromP = sum("P", "p");
  const pOther = sum(null, "p") - pFromP;
  const sP = pFromP > 0 ? clamp((target.p - pOther) / pFromP, 0.6, 1.8) : 1;
  const kFixed = sum("V", "kcal") + sum("X", "kcal") + sum("F", "kcal");
  const kP = sum("P", "kcal") * sP;
  const kC = sum("C", "kcal");
  let sC = 1;
  let sF = 1;
  if (kC > 0) {
    sC = clamp((target.kcal - kP - kFixed) / kC, 0.4, 2.2);
    const left = target.kcal - kP - kFixed - kC * sC;
    const kF = sum("F", "kcal");
    if (kF > 0 && left < -40) sF = clamp(1 + left / kF, 0.5, 1);
  } else {
    const kF = sum("F", "kcal");
    if (kF > 0) sF = clamp((target.kcal - kP - (kFixed - kF)) / kF, 0.5, 1.6);
  }
  const mult: Record<string, number> = { P: sP, C: sC, F: sF, V: 1, X: 1 };
  const items: ScaledItem[] = rows.map(({ ing, g }) => {
    const rg = roundGrams(ing, g * (mult[ing.role] ?? 1));
    return {
      id: ing.id,
      name: ing.name,
      g: rg.g,
      units: rg.units,
      unitLabel: ing.unit ? (rg.units === 1 || (rg.units ?? 0) < 1 ? ing.unit.label : ing.unit.plural) : undefined,
      macros: macrosOf(ing, rg.g),
    };
  });
  const macros = items.reduce((s, x) => addM(s, x.macros), ZERO);
  return { items, macros };
}

export function recipesFor(slot: Slot): Recipe[] {
  return RECIPES.filter((r) => r.slots.includes(slot));
}

export function outsideFor(slot: Slot): Outside[] {
  return OUTSIDE.filter((o) => o.slots.includes(slot));
}

export function slotTarget(t: Macros, slot: Slot): Macros {
  const share = SLOTS.find((s) => s.id === slot)?.share ?? 0.25;
  return { kcal: t.kcal * share, p: t.p * share, c: t.c * share, f: t.f * share };
}

/** Le plan du jour : une recette par repas, qui tourne chaque jour, sauf choix de ta part. */
export function dayMeals(plan: DayPlan, t: Targets, day?: DayDoc): MealView[] {
  const used = new Set<string>();
  return SLOTS.map((s, si) => {
    const target = slotTarget(t, s.id);
    const log = day?.meals?.[s.id] ?? {};
    let id = log.opt;
    let rotated = false;
    if (!id) {
      if (plan.feast && s.id === "soir") id = "famille";
      else {
        const list = recipesFor(s.id).filter((r) => !used.has(r.id));
        const n = list.length || 1;
        id = list[(((plan.index - 1 + si * 2) % n) + n) % n]?.id ?? recipesFor(s.id)[0].id;
        rotated = true;
      }
    }
    used.add(id);
    const recipe = RECIPES.find((r) => r.id === id);
    const outside = recipe ? undefined : OUTSIDE.find((o) => o.id === id);
    const base = { slot: s.id, label: s.label, target, done: !!log.done, replaced: !!log.replaced, rotated };
    if (recipe) {
      const { items, macros } = scaleRecipe(recipe, target);
      return { ...base, kind: "recette" as const, id, name: recipe.name, recipe, items, macros };
    }
    const o = outside ?? OUTSIDE[0];
    return {
      ...base, kind: "dehors" as const, id: o.id, name: o.name, outside: o, items: [],
      macros: { kcal: o.kcal, p: o.p, c: (o.kcal * 0.45) / 4, f: (o.kcal * 0.3) / 9 },
    };
  });
}

export interface DayTotals extends Macros {
  logged: boolean;
  alcohol: number;
  fromPlan: number;
  fromExtras: number;
  /** Bière et soda sucré notés au cl près. */
  fromDrinks: number;
}

export function dayTotals(meals: MealView[], day?: DayDoc): DayTotals {
  let m: Macros = ZERO;
  let fromPlan = 0;
  let logged = false;
  for (const meal of meals) {
    if (meal.done && !meal.replaced) {
      m = addM(m, meal.macros);
      fromPlan += meal.macros.kcal;
      logged = true;
    }
  }
  let fromExtras = 0;
  let alcohol = 0;
  for (const x of day?.extras ?? []) {
    m = addM(m, { kcal: x.kcal, p: x.p, c: x.c ?? 0, f: x.f ?? 0 });
    fromExtras += x.kcal;
    alcohol += x.alcohol ?? 0;
    logged = true;
  }
  let fromDrinks = 0;
  for (const d of day?.drinks ?? []) {
    const e = drinkEffect(d);
    alcohol += e.alcohol;
    if (e.kcal > 0) {
      m = addM(m, { kcal: e.kcal, p: e.p, c: e.c, f: 0 });
      fromDrinks += e.kcal;
      logged = true;
    }
  }
  return { ...m, logged, alcohol, fromPlan, fromExtras, fromDrinks };
}

export interface ShopLine {
  id: string;
  name: string;
  aisle: string;
  g: number;
  units?: number;
  unitLabel?: string;
}

/** Liste de courses : tout ce que les recettes prévues demandent sur `n` jours. */
export function shoppingList(
  from: string,
  n: number,
  get: (date: string) => { plan: DayPlan; targets: Targets; day?: DayDoc },
): { aisle: string; lines: ShopLine[] }[] {
  const acc = new Map<string, ShopLine>();
  for (let i = 0; i < n; i++) {
    const date = addDays(from, i);
    const { plan, targets, day } = get(date);
    for (const meal of dayMeals(plan, targets, day)) {
      if (meal.kind !== "recette") continue;
      for (const it of meal.items) {
        const ing = INGREDIENTS[it.id];
        const prev = acc.get(it.id) ?? { id: it.id, name: ing.name, aisle: ing.aisle, g: 0, units: ing.unit ? 0 : undefined };
        prev.g += it.g;
        if (ing.unit) {
          prev.units = (prev.units ?? 0) + (it.units ?? 0);
          prev.unitLabel = ing.unit.plural;
        }
        acc.set(it.id, prev);
      }
    }
  }
  const order = ["Viandes et poissons", "Frais", "Fruits et légumes", "Surgelés", "Épicerie"];
  return order
    .map((aisle) => ({ aisle, lines: [...acc.values()].filter((l) => l.aisle === aisle).sort((a, b) => b.g - a.g) }))
    .filter((g) => g.lines.length);
}

export function fmtQty(l: { g: number; units?: number; unitLabel?: string }): string {
  if (l.units !== undefined && l.unitLabel) {
    const u = Number.isInteger(l.units) ? String(l.units) : String(l.units).replace(".", ",");
    return `${u} ${l.unitLabel}`;
  }
  if (l.g >= 1000) return `${(l.g / 1000).toFixed(l.g % 1000 === 0 ? 0 : 1).replace(".", ",")} kg`;
  return `${Math.round(l.g)} g`;
}
