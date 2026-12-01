// Dates au format "AAAA-MM-JJ", calculées en UTC pour ignorer les changements d'heure.

export const START = "2026-11-30";
export const END = "2027-01-31";
export const CAMP_DAYS = 63;

const MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];
const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
export const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
export const DAYS_SHORT = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
export const DAYS_LETTER = ["L", "M", "M", "J", "V", "S", "D"];

function toUTC(s: string): number {
  const [y, m, d] = s.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function fromUTC(ms: number): string {
  const d = new Date(ms);
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${d.getUTCFullYear()}-${m}-${day}`;
}

export function addDays(s: string, n: number): string {
  return fromUTC(toUTC(s) + n * 86400000);
}

/** Nombre de jours de `a` à `b` (positif si b est après a). */
export function diffDays(a: string, b: string): number {
  return Math.round((toUTC(b) - toUTC(a)) / 86400000);
}

/** 0 = lundi … 6 = dimanche. */
export function weekday(s: string): number {
  return (new Date(toUTC(s)).getUTCDay() + 6) % 7;
}

export function localISO(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * Journée de l'appli : avant `startHour` (5 → 5 h du matin), on reste sur la veille.
 * Calculé sur l'heure locale, sans soustraire d'heures, pour rester juste aux changements d'heure.
 */
export function appDate(now: Date, startHour: number): string {
  if (startHour > 0 && now.getHours() < startHour) {
    return localISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12));
  }
  return localISO(now);
}

export function fmtLong(s: string): string {
  const d = new Date(toUTC(s));
  return `${DAYS[weekday(s)]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function fmtShort(s: string): string {
  const d = new Date(toUTC(s));
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}

export function fmtDayMonth(s: string): string {
  const d = new Date(toUTC(s));
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function dayOfMonth(s: string): number {
  return new Date(toUTC(s)).getUTCDate();
}

export function inRange(s: string, a: string, b: string): boolean {
  return s >= a && s <= b;
}

/** "07:30" -> minutes depuis minuit. */
export function hm(s: string | undefined): number | null {
  if (!s || !/^\d{1,2}:\d{2}$/.test(s)) return null;
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
}

export function fmtHM(min: number): string {
  const t = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

/** Durée entre le coucher et le lever, en heures (gère le passage de minuit). */
export function sleepHours(bed?: string, wake?: string): number | null {
  const b = hm(bed);
  const w = hm(wake);
  if (b === null || w === null) return null;
  let d = w - b;
  if (d <= 0) d += 1440;
  if (d > 16 * 60) return null;
  return d / 60;
}

export function fmtHours(h: number): string {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  return mm ? `${hh} h ${String(mm).padStart(2, "0")}` : `${hh} h`;
}

/** Les 63 dates du camp. */
export function campDates(): string[] {
  return Array.from({ length: CAMP_DAYS }, (_, i) => addDays(START, i));
}
