// Boissons notées au cl près (option « boissons ») : ce que chacune compte
// pour l'eau, les calories, la caféine et l'alcool.
import { hm } from "../lib/dates";
import type { DayDoc, DrinkKind, DrinkLog } from "./types";

export interface DrinkDef {
  k: DrinkKind;
  name: string;
  /** Quantités proposées en un geste, en cl. */
  sizes: number[];
  /** Comment la boisson est comptée, en une phrase. */
  rule: string;
}

/** Caféine d'un cola, normal ou zéro : environ 9,7 mg pour 10 cl, 32 mg la canette de 33 cl. */
const COLA_MG_PER_CL = 32 / 33;

export const DRINKS: DrinkDef[] = [
  { k: "eau", name: "Eau", sizes: [25, 33, 50, 75, 100], rule: "Compte pour ton objectif d'eau." },
  { k: "cafe", name: "Café", sizes: [3, 6, 12, 25], rule: "Café noir : 65 mg de caféine pour un espresso de 3 cl, plus 2,5 mg par cl au-delà." },
  { k: "soda0", name: "Soda sans sucre", sizes: [25, 33, 50], rule: "0 kcal. Compté comme un cola : environ 1 mg de caféine par cl." },
  { k: "soda", name: "Soda avec sucre", sizes: [25, 33, 50], rule: "Compté comme un cola : 42 kcal et 10,6 g de sucre pour 10 cl, environ 1 mg de caféine par cl." },
  { k: "biere", name: "Bière", sizes: [25, 33, 50], rule: "Compté comme une blonde à 5 % : 42 kcal pour 10 cl, un verre d'alcool pour 25 cl." },
];

/** Au-delà, c'est sans doute une faute de frappe. */
export const MAX_CL = 300;

export function drinkDef(k: DrinkKind): DrinkDef {
  return DRINKS.find((d) => d.k === k) ?? DRINKS[0];
}

export interface DrinkEffect {
  waterMl: number;
  kcal: number;
  p: number;
  c: number;
  /** Sucres, en g. */
  sugar: number;
  /** Verres standard (10 g d'alcool). */
  alcohol: number;
  cafMg: number;
}

const NONE: DrinkEffect = { waterMl: 0, kcal: 0, p: 0, c: 0, sugar: 0, alcohol: 0, cafMg: 0 };

/** Ce que compte une boisson, d'après sa quantité en cl. */
export function drinkEffect(d: { k: DrinkKind; cl: number }): DrinkEffect {
  const cl = Number.isFinite(d.cl) ? Math.max(0, d.cl) : 0;
  if (!cl) return NONE;
  switch (d.k) {
    case "eau":
      return { ...NONE, waterMl: cl * 10 };
    case "cafe":
      return { ...NONE, cafMg: Math.round(65 + Math.max(0, cl - 3) * 2.5) };
    case "soda0":
      return { ...NONE, cafMg: Math.round(cl * COLA_MG_PER_CL) };
    case "soda":
      return { ...NONE, kcal: cl * 4.2, c: cl * 1.06, sugar: cl * 1.06, cafMg: Math.round(cl * COLA_MG_PER_CL) };
    case "biere":
      return { ...NONE, kcal: cl * 4.2, p: cl * 0.04, c: cl * 0.35, alcohol: cl / 25 };
    default:
      return NONE;
  }
}

export function sumDrinks(list: DrinkLog[] | undefined): DrinkEffect {
  const s = { ...NONE };
  for (const d of list ?? []) {
    const e = drinkEffect(d);
    s.waterMl += e.waterMl;
    s.kcal += e.kcal;
    s.p += e.p;
    s.c += e.c;
    s.sugar += e.sugar;
    s.alcohol += e.alcohol;
    s.cafMg += e.cafMg;
  }
  return s;
}

/** Eau du jour en ml : boutons +25 / +50 cl et eau notée au cl près. */
export function waterMl(day: DayDoc | undefined): number {
  return (day?.water ?? 0) + sumDrinks(day?.drinks).waterMl;
}

/** Caféine du jour en mg : la liste « Caféine » de l'Assiette et les boissons notées au cl près. */
export function cafMg(day: DayDoc | undefined): number {
  return (day?.caf ?? []).reduce((a, c) => a + c.mg, 0) + sumDrinks(day?.drinks).cafMg;
}

/** Trop tard pour de la caféine : après l'heure limite, ou en pleine nuit (avant 5 h). */
export function isLateForCaffeine(t: string, cutoff: string): boolean {
  const m = hm(t);
  if (m === null) return false;
  return m > (hm(cutoff) ?? 24 * 60) || m < 5 * 60;
}

/** De la caféine prise trop tard aujourd'hui ? */
export function lateCaffeine(day: DayDoc | undefined, cutoff: string): boolean {
  const times = [
    ...(day?.caf ?? []).map((c) => c.t),
    ...(day?.drinks ?? []).filter((d) => drinkEffect(d).cafMg > 0).map((d) => d.t),
  ];
  return times.some((t) => isLateForCaffeine(t, cutoff));
}

export function hadSugaryDrink(day: DayDoc | undefined): boolean {
  return (day?.drinks ?? []).some((d) => d.k === "soda");
}

/** 33 → « 33 », 2.5 → « 2,5 ». */
export function fmtCl(cl: number): string {
  return String(Math.round(cl * 10) / 10).replace(".", ",");
}
