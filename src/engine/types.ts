export type Sex = "h" | "f";
export type BodyStart = "maigre" | "sec" | "ventre" | "gras";
export type Goal = "auto" | "masse" | "seche" | "recompo";
export type Level = "debutant" | "reprise" | "inter" | "avance";
export type Equip = "salle" | "elastiques" | "barre_traction" | "halteres" | "corde" | "sac" | "club";

export interface Period {
  id: string;
  start: string;
  end: string;
  label: string;
  /** Matériel disponible pendant la période. Sans « salle », les séances passent en version maison. */
  equipment: Equip[];
}

export interface Profile {
  v: 1;
  setupDone: boolean;
  sex: Sex;
  age: number;
  heightCm: number;
  startWeightKg: number;
  waistCm?: number;
  neckCm?: number;
  bodyStart: BodyStart;
  goal: Goal;
  level: Level;
  injuries: string[];
  /** Jours de cours de boxe au club, 0 = lundi. */
  clubDays: number[];
  clubTime: "matin" | "midi" | "soir";
  /** Jours de muscu choisis (sinon calculés). */
  liftDays?: number[];
  /** Jour de la séance libre (sinon calculé), null = pas de séance libre. */
  flexDay?: number | null;
  flexDefault: string;
  wakeTime: string;
  stepsBaseline: number;
  homeEquipment: Equip[];
  periods: Period[];
  alcoholPauseUntil?: string;
  creatineLoading: boolean;
  /** Ajustement des calories décidé aux bilans (kcal / jour). */
  kcalAdjust: number;
  cooking?: string;
  notes?: string[];
  /** Options en plus de la base de l'appli (toutes actives si rien n'est précisé). */
  modules?: Partial<Record<ModuleKey, boolean>>;
}

export type ModuleKey = "journal" | "recup" | "coachMuscu" | "boissons" | "jour5h";

export function moduleOn(p: Profile | null | undefined, k: ModuleKey): boolean {
  return p?.modules?.[k] !== false;
}

/** Heure où la journée de l'appli change : 5 h avec l'option « jour5h », sinon minuit. */
export function dayStartHour(p: Profile | null | undefined): number {
  return moduleOn(p, "jour5h") ? 5 : 0;
}

export interface SetLog {
  kg?: number | null;
  reps?: number | null;
  done?: boolean;
  /** Record battu sur cette série. */
  pr?: boolean;
}

export interface SessionLog {
  /** Séance choisie à la place de celle du plan. */
  override?: string;
  done?: boolean;
  rpe?: number;
  min?: number;
  note?: string;
  sparring?: boolean;
  pain?: string;
  sets?: Record<string, SetLog[]>;
  swaps?: Record<string, string>;
  rounds?: number;
  mobility?: Record<string, boolean>;
  startedAt?: number;
  finishedAt?: number;
}

export interface FoodItem {
  id: string;
  name: string;
  kcal: number;
  p: number;
  c?: number;
  f?: number;
  src: "liste" | "photo" | "manuel" | "coach" | "dehors" | "ciqual" | "off";
  slot?: string;
  grams?: number;
  per100?: { kcal: number; p: number; c: number; f: number; fib?: number };
  code?: string;
  brand?: string;
  alcohol?: number;
  t?: string;
}

export interface MealLog {
  /** Recette ou option « dehors » choisie à la place de la rotation. */
  opt?: string;
  done?: boolean;
  /** Remplacé par une photo ou un écart : le plan ne compte plus. */
  replaced?: boolean;
}

export interface Note {
  t: number;
  type: string;
  text: string;
  rating?: number;
}

export type DrinkKind = "eau" | "cafe" | "soda0" | "soda" | "biere";

/** Une boisson notée au cl près (option « boissons »). */
export interface DrinkLog {
  id: string;
  k: DrinkKind;
  cl: number;
  /** Heure, HH:MM. */
  t: string;
}

export interface DayDoc {
  weight?: number | null;
  steps?: number | null;
  sleep?: { bed?: string; wake?: string; q?: number };
  /** Eau des boutons +25 / +50 cl, en ml. L'eau notée au cl près est dans `drinks`. */
  water?: number;
  caf?: { k: string; mg: number; t: string }[];
  drinks?: DrinkLog[];
  meals?: Record<string, MealLog>;
  extras?: FoodItem[];
  supp?: Record<string, boolean>;
  session?: SessionLog;
  notes?: Note[];
  challenge?: number;
  busy?: boolean;
  _u?: number;
}

export interface Checkin {
  week: number;
  date: string;
  avgWeight?: number | null;
  prevAvg?: number | null;
  waist?: number | null;
  photos?: { id: string; pose: string; local?: boolean }[];
  ratings?: Record<string, number>;
  summary?: string;
  kcalChange?: number;
  reason?: string;
  _u?: number;
}

export interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  t: number;
  tools?: string[];
}

export interface ChatDoc {
  messages: ChatMsg[];
  _u?: number;
}
