// Raccourci iPhone « Camp matin » : Camp lui envoie, pour chaque jour, le texte à afficher
// au réveil. Le raccourci y ajoute l'agenda du jour (cours, boxe) lu dans le Calendrier.
import { session } from "../data/sessions";
import { resolveSession, type DayPlan } from "./plan";
import type { Targets } from "./nutrition";
import type { Profile } from "./types";

/**
 * Nom exact du raccourci : Camp l'appelle par ce nom. Sans accent : un « é » peut être
 * codé de deux façons (nom de fichier contre lien), et Raccourcis ne le retrouve plus.
 */
export const REVEIL_SHORTCUT = "Camp matin";

export interface ReveilJour {
  /** Titre de la notification. */
  titre: string;
  /** Séance et objectif du jour. */
  texte: string;
  /** Présent les jours de boxe au club : le raccourci vérifie l'agenda. */
  boxe?: 1;
  /** Texte à la place de `texte` si l'agenda ne contient aucune boxe ce jour-là. */
  sansBoxe?: string;
}

const MOMENT: Record<Profile["clubTime"], string> = { matin: "le matin", midi: "le midi", soir: "le soir" };

function pas(t: Pick<Targets, "steps">): string {
  return `Objectif : ${Math.round(t.steps).toLocaleString("fr-FR")} pas.`;
}

/** « Muscu A · tout le corps, 60 min à la salle. » — la durée n'est pas répétée si le nom la donne déjà. */
function seanceTexte(id: string): string {
  const s = session(id);
  const min = /\bmin\b/.test(s.name) ? "" : `, ${s.min} min`;
  const lieu = s.where === "salle" ? " à la salle" : s.where === "dehors" ? ", dehors" : s.where === "partout" ? ", où tu veux" : "";
  return `${s.name}${min}${lieu}.`;
}

/** Ce que le raccourci affiche au réveil, pour un jour du programme. */
export function reveilJour(plan: Pick<DayPlan, "session" | "optional" | "jourJ" | "bloc">, t: Pick<Targets, "steps">, p: Pick<Profile, "clubTime">): ReveilJour {
  const s = plan.session;
  if (plan.jourJ || s.kind === "jourj") return { titre: "Jour J", texte: `${s.name}, ${s.min} min. Profite.` };
  if (s.kind === "fete") return { titre: "Jour de fête", texte: "Profite. Une marche de 40 min si tu peux." };
  if (s.kind === "repos") return { titre: "Repos", texte: `Repos actif : ${s.min} min de mobilité. ${pas(t)}` };
  if (plan.optional) {
    return { titre: "Séance libre", texte: `Au choix : ${s.short} (prévu), boxe au club, carrure à la salle ou cardio. ${pas(t)}` };
  }
  if (s.id === "boxeClub") {
    const alt = resolveSession("boxeClub", { atHome: true, bloc: plan.bloc });
    return {
      titre: "Boxe au club",
      texte: `${s.name}, ${s.min} min, ${MOMENT[p.clubTime] ?? "le soir"}. ${pas(t)}`,
      boxe: 1,
      sansBoxe: `Pas de boxe trouvée dans ton agenda. Si le cours n'a pas lieu : ${seanceTexte(alt)} ${pas(t)}`,
    };
  }
  const cat = s.kind === "muscu" ? (s.where === "salle" ? "Salle" : "Maison") : s.kind === "boxe" ? "Boxe" : "Cardio";
  return { titre: `${cat} : ${s.short}`, texte: `${seanceTexte(s.id)} ${pas(t)}` };
}

/** Le texte envoyé au raccourci : un objet JSON avec un jour par clé « AAAA-MM-JJ ». */
export function reveilPayload(jours: Record<string, ReveilJour>, envoye: string): string {
  return JSON.stringify({ camp: 1, envoye, ...jours });
}

/** Lien qui lance le raccourci avec le programme en entrée. */
export function reveilURL(payload: string): string {
  return `shortcuts://run-shortcut?name=${encodeURIComponent(REVEIL_SHORTCUT)}&input=text&text=${encodeURIComponent(payload)}`;
}
