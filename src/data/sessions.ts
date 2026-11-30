// Séances du camp. Muscu : tout le corps deux fois par semaine (A et B), plus une
// séance « Carrure » au choix. Bloc 1 = semaines 1 à 3, bloc 2 = semaines 6 à 9.

export type Kind = "muscu" | "boxe" | "cardio" | "repos" | "fete" | "jourj";

export interface Block {
  ex: string;
  sets: number;
  reps: string;
  rest: number;
  /** Deux exercices avec le même groupe s'enchaînent en superset. */
  group?: string;
  note?: string;
}

export interface Round {
  label: string;
  work: number;
  rest: number;
  repeat?: number;
  cue: string;
}

export interface Session {
  id: string;
  name: string;
  short: string;
  kind: Kind;
  min: number;
  where: "salle" | "maison" | "club" | "partout" | "dehors";
  intro: string;
  blocks?: Block[];
  rounds?: Round[];
  log?: "club" | "cardio" | "mobilite";
  tips?: string[];
}

const S: Session[] = [
  {
    id: "salleA1", name: "Muscu A · tout le corps", short: "Muscu A", kind: "muscu", min: 60, where: "salle",
    intro: "Jambes, poussée, tirage, épaules, bras. Les deux premiers exercices sont les plus importants : fais-les frais.",
    blocks: [
      { ex: "presse", sets: 3, reps: "10-12", rest: 120 },
      { ex: "chest_press", sets: 3, reps: "8-12", rest: 120 },
      { ex: "pulldown", sets: 3, reps: "10-12", rest: 90 },
      { ex: "leg_curl", sets: 3, reps: "10-15", rest: 75 },
      { ex: "lat_cable", sets: 3, reps: "12-20", rest: 60 },
      { ex: "row_seated", sets: 3, reps: "10-12", rest: 90 },
      { ex: "pushdown_rope", sets: 2, reps: "12-15", rest: 30, group: "bras" },
      { ex: "curl_hammer", sets: 2, reps: "10-12", rest: 75, group: "bras" },
      { ex: "pallof", sets: 2, reps: "10 / côté", rest: 45 },
    ],
  },
  {
    id: "salleB1", name: "Muscu B · tout le corps", short: "Muscu B", kind: "muscu", min: 60, where: "salle",
    intro: "Fessiers, haut des pecs, dos, épaules. Même logique que A, avec d'autres angles.",
    blocks: [
      { ex: "hip_thrust", sets: 3, reps: "8-12", rest: 120 },
      { ex: "incline_db", sets: 3, reps: "8-12", rest: 120 },
      { ex: "traction_assist", sets: 3, reps: "8-12", rest: 90 },
      { ex: "leg_ext", sets: 3, reps: "12-15", rest: 75 },
      { ex: "row_chest", sets: 3, reps: "10-12", rest: 90 },
      { ex: "lat_machine", sets: 3, reps: "12-20", rest: 60 },
      { ex: "face_pull", sets: 2, reps: "15-20", rest: 60 },
      { ex: "curl_cable", sets: 2, reps: "12-15", rest: 30, group: "bras" },
      { ex: "pushdown_v", sets: 2, reps: "12-15", rest: 75, group: "bras" },
      { ex: "knee_raise", sets: 2, reps: "10-15", rest: 45 },
    ],
  },
  {
    id: "salleC1", name: "Carrure · épaules, dos, bras", short: "Carrure", kind: "muscu", min: 45, where: "salle",
    intro: "Séance en plus pour la largeur : beaucoup d'épaules et de bras, rien de lourd pour les articulations.",
    blocks: [
      { ex: "incline_machine", sets: 3, reps: "10-12", rest: 90 },
      { ex: "pulldown", sets: 3, reps: "10-12", rest: 90 },
      { ex: "lat_cable", sets: 4, reps: "15-20", rest: 45 },
      { ex: "rear_delt", sets: 3, reps: "15-20", rest: 60 },
      { ex: "pec_deck", sets: 2, reps: "12-15", rest: 60 },
      { ex: "curl_hammer", sets: 3, reps: "10-12", rest: 30, group: "bras" },
      { ex: "pushdown_rope", sets: 3, reps: "12-15", rest: 60, group: "bras" },
      { ex: "crunch_cable", sets: 2, reps: "12-15", rest: 45 },
    ],
  },
  {
    id: "salleA2", name: "Muscu A · tout le corps (bloc 2)", short: "Muscu A", kind: "muscu", min: 60, where: "salle",
    intro: "Nouveaux angles après les fêtes. Les deux premières séances, repars un peu plus léger pour retrouver tes marques.",
    blocks: [
      { ex: "hack", sets: 3, reps: "8-12", rest: 120 },
      { ex: "db_press", sets: 3, reps: "8-12", rest: 120 },
      { ex: "pulldown_1bras", sets: 3, reps: "10-12", rest: 75 },
      { ex: "leg_curl_allonge", sets: 3, reps: "10-15", rest: 75 },
      { ex: "lat_machine", sets: 3, reps: "12-20", rest: 60 },
      { ex: "row_db", sets: 3, reps: "10-12", rest: 75 },
      { ex: "overhead_rope", sets: 2, reps: "12-15", rest: 30, group: "bras" },
      { ex: "curl_incline", sets: 2, reps: "10-12", rest: 75, group: "bras" },
      { ex: "crunch_cable", sets: 2, reps: "12-15", rest: 45 },
    ],
  },
  {
    id: "salleB2", name: "Muscu B · tout le corps (bloc 2)", short: "Muscu B", kind: "muscu", min: 60, where: "salle",
    intro: "Le soulevé roumain remplace le hip thrust : commence léger, la technique d'abord.",
    blocks: [
      { ex: "rdl", sets: 3, reps: "8-10", rest: 120 },
      { ex: "incline_machine", sets: 3, reps: "8-12", rest: 120 },
      { ex: "traction_assist", sets: 3, reps: "6-10", rest: 90 },
      { ex: "bulgare", sets: 2, reps: "10-12 / jambe", rest: 75 },
      { ex: "row_seated", sets: 3, reps: "10-12", rest: 90 },
      { ex: "lat_cable", sets: 3, reps: "12-20", rest: 60 },
      { ex: "rear_delt", sets: 2, reps: "15-20", rest: 60 },
      { ex: "curl_ez", sets: 2, reps: "10-12", rest: 30, group: "bras" },
      { ex: "pushdown_v", sets: 2, reps: "12-15", rest: 75, group: "bras" },
      { ex: "knee_raise", sets: 2, reps: "12-15", rest: 45 },
    ],
  },
  {
    id: "salleC2", name: "Carrure · épaules, dos, bras (bloc 2)", short: "Carrure", kind: "muscu", min: 45, where: "salle",
    intro: "La version bloc 2 de la séance largeur, avec le développé landmine, le plus doux pour les épaules.",
    blocks: [
      { ex: "landmine", sets: 3, reps: "8-12 / bras", rest: 75 },
      { ex: "pulldown", sets: 3, reps: "10-12", rest: 90 },
      { ex: "lat_cable", sets: 4, reps: "15-20", rest: 45 },
      { ex: "face_pull", sets: 3, reps: "15-20", rest: 60 },
      { ex: "pec_deck", sets: 2, reps: "12-15", rest: 60 },
      { ex: "curl_cable", sets: 3, reps: "12-15", rest: 30, group: "bras" },
      { ex: "pushdown_rope", sets: 3, reps: "12-15", rest: 60, group: "bras" },
      { ex: "pallof", sets: 2, reps: "10 / côté", rest: 45 },
    ],
  },
  {
    id: "maisonA", name: "Maison A · élastiques et poids du corps", short: "Maison A", kind: "muscu", min: 40, where: "maison",
    intro: "Sans salle, on compense la charge par le tempo : descente en 3 s, et chaque série jusqu'à 1-2 reps de l'échec.",
    blocks: [
      { ex: "bulgare", sets: 3, reps: "10-15 / jambe", rest: 75 },
      { ex: "pompes", sets: 4, reps: "max -2", rest: 75 },
      { ex: "band_row", sets: 4, reps: "12-20", rest: 60 },
      { ex: "hip_thrust_1j", sets: 3, reps: "10-15 / jambe", rest: 60 },
      { ex: "band_lat", sets: 3, reps: "15-25", rest: 45 },
      { ex: "band_pull_apart", sets: 3, reps: "15-20", rest: 45 },
      { ex: "band_curl", sets: 3, reps: "12-20", rest: 20, group: "bras" },
      { ex: "band_pushdown", sets: 3, reps: "12-20", rest: 60, group: "bras" },
      { ex: "hollow", sets: 3, reps: "20-30 s", rest: 30 },
    ],
  },
  {
    id: "maisonB", name: "Maison B · élastiques et poids du corps", short: "Maison B", kind: "muscu", min: 40, where: "maison",
    intro: "Tractions si tu as la barre, sinon tirage à l'élastique en haut de la porte.",
    blocks: [
      { ex: "squat_tempo", sets: 4, reps: "12-20", rest: 60 },
      { ex: "pompes_declinees", sets: 3, reps: "max -2", rest: 75 },
      { ex: "traction", sets: 4, reps: "max -1", rest: 90, note: "Sans barre : tirage vertical à l'élastique, 12-20 reps." },
      { ex: "rdl_1j", sets: 3, reps: "10-12 / jambe", rest: 60 },
      { ex: "band_face_pull", sets: 3, reps: "15-20", rest: 45 },
      { ex: "band_lat", sets: 3, reps: "15-25", rest: 45 },
      { ex: "band_curl", sets: 3, reps: "12-20", rest: 20, group: "bras" },
      { ex: "band_pushdown", sets: 3, reps: "12-20", rest: 60, group: "bras" },
      { ex: "plank", sets: 3, reps: "40 s", rest: 30 },
    ],
  },
  {
    id: "expressSalle", name: "Express salle · 25 min", short: "Express", kind: "muscu", min: 25, where: "salle",
    intro: "Journée chargée : le minimum qui garde tes muscles. En supersets, repos courts.",
    blocks: [
      { ex: "chest_press", sets: 3, reps: "8-12", rest: 20, group: "1" },
      { ex: "pulldown", sets: 3, reps: "10-12", rest: 60, group: "1" },
      { ex: "presse", sets: 2, reps: "10-12", rest: 20, group: "2" },
      { ex: "lat_cable", sets: 3, reps: "12-20", rest: 45, group: "2" },
    ],
  },
  {
    id: "expressMaison", name: "Express maison · 20 min", short: "Express", kind: "muscu", min: 20, where: "partout",
    intro: "Dans ta chambre, sans matériel ou avec un élastique. Mieux vaut 20 minutes que rien.",
    blocks: [
      { ex: "pompes", sets: 3, reps: "max -2", rest: 20, group: "1" },
      { ex: "band_row", sets: 3, reps: "15-20", rest: 45, group: "1" },
      { ex: "squat_tempo", sets: 3, reps: "15", rest: 20, group: "2" },
      { ex: "band_lat", sets: 2, reps: "20", rest: 45, group: "2" },
    ],
  },
  {
    id: "boxeClub", name: "Boxe · cours au club", short: "Boxe club", kind: "boxe", min: 75, where: "club", log: "club",
    intro: "Ton sport principal. Ici tu notes juste comment ça s'est passé, le coach du club fait le reste.",
    tips: [
      "Bandes de 4,5 m bien serrées au poignet, gants de 14 ou 16 oz pour le sac et l'opposition.",
      "5 min d'épaules avant le cours : rotations externes à l'élastique et pull-aparts.",
      "En shadow, ne tends jamais le bras à fond : le coude encaisse le choc dans le vide.",
      "500 ml d'eau dans l'heure avant, une gourde pendant.",
      "Pas de caféine si le cours finit tard : ton sommeil passe avant.",
    ],
  },
  {
    id: "shadowCorde", name: "Shadow + corde · 40 min", short: "Shadow + corde", kind: "boxe", min: 40, where: "partout",
    intro: "Boxe sans club : six rounds guidés avec un thème chacun, puis finisher à la corde.",
    rounds: [
      { label: "Échauffement corde", work: 180, rest: 30, cue: "Corde tranquille, sur la pointe des pieds." },
      { label: "Épaules", work: 120, rest: 30, cue: "Cercles de bras, rotations externes, pull-aparts si tu as l'élastique." },
      { label: "Round 1 · jab et déplacements", work: 180, rest: 60, cue: "Jab, jab, avance, recule. Reste léger, garde haute." },
      { label: "Round 2 · le 1-2", work: 180, rest: 60, cue: "Jab-direct. Pivote le pied arrière sur le direct, ramène la main au menton." },
      { label: "Round 3 · 1-1-2 et pivots", work: 180, rest: 60, cue: "Jab, jab, direct, puis pivote à gauche. Souffle à chaque coup." },
      { label: "Round 4 · crochets courts", work: 180, rest: 60, cue: "Crochets coude à 90°, la rotation vient des hanches. Bras jamais tendu." },
      { label: "Round 5 · esquives et remises", work: 180, rest: 60, cue: "Esquive à gauche, à droite, passe sous le crochet, puis remise en 2-3." },
      { label: "Round 6 · libre à 100 %", work: 180, rest: 60, cue: "Tout ce que tu as. Les 30 dernières secondes, enchaîne sans t'arrêter." },
      { label: "Finisher corde", work: 60, rest: 30, repeat: 5, cue: "Corde rapide, pieds joints ou en courant." },
      { label: "Gainage", work: 40, rest: 20, repeat: 3, cue: "Planche sur les avant-bras, serre tout." },
    ],
  },
  {
    id: "shadowExpress", name: "Shadow express · 15 min", short: "Shadow express", kind: "boxe", min: 15, where: "partout",
    intro: "Quatre rounds de deux minutes quand le temps manque.",
    rounds: [
      { label: "Échauffement corde ou sautillés", work: 120, rest: 20, cue: "Monte le cardio doucement." },
      { label: "Round 1 · jab et 1-2", work: 120, rest: 30, cue: "Garde haute, menton rentré." },
      { label: "Round 2 · crochets courts", work: 120, rest: 30, cue: "Coudes à 90°, rotation des hanches." },
      { label: "Round 3 · esquives et remises", work: 120, rest: 30, cue: "Esquive, puis enchaîne 3 coups." },
      { label: "Round 4 · à fond", work: 120, rest: 0, cue: "Vitesse maximale, sans tendre les bras." },
    ],
  },
  {
    id: "sac", name: "Sac de frappe · 40 min", short: "Sac", kind: "boxe", min: 40, where: "salle",
    intro: "Rounds au sac avec un thème. Bandes et gants obligatoires : tes poignets t'en remercieront.",
    tips: ["Bandes + gants de 14-16 oz.", "Frappe avec les deux premières phalanges, poignet aligné avec l'avant-bras."],
    rounds: [
      { label: "Échauffement corde", work: 180, rest: 30, cue: "Corde tranquille." },
      { label: "Round 1 · jab au sac", work: 180, rest: 60, cue: "Jabs précis, tourne autour du sac." },
      { label: "Round 2 · 1-2", work: 180, rest: 60, cue: "Jab-direct, poignet droit à l'impact." },
      { label: "Round 3 · 1-2-crochet", work: 180, rest: 60, cue: "1-2 puis crochet du bras avant, coude à 90°." },
      { label: "Round 4 · corps-tête", work: 180, rest: 60, cue: "Deux au corps, un à la tête. Fléchis les jambes." },
      { label: "Round 5 · puissance", work: 180, rest: 60, cue: "Moins de coups, plus de hanches." },
      { label: "Round 6 · volume", work: 180, rest: 60, cue: "Coups rapides et continus, sans t'arrêter." },
      { label: "Gainage", work: 40, rest: 20, repeat: 3, cue: "Planche sur les avant-bras." },
    ],
  },
  {
    id: "corde", name: "Corde à sauter · 25 min", short: "Corde", kind: "cardio", min: 25, where: "partout",
    intro: "Intervalles courts. Le meilleur cardio de boxeur, et ça s'emporte partout.",
    rounds: [
      { label: "Échauffement", work: 180, rest: 30, cue: "Tranquille, sautillé de base." },
      { label: "Intervalle", work: 40, rest: 20, repeat: 12, cue: "Rapide. Rate un saut ? Repars direct." },
      { label: "Retour au calme", work: 120, rest: 0, cue: "Lent, respire." },
    ],
  },
  {
    id: "course", name: "Course facile · 30 min", short: "Course", kind: "cardio", min: 30, where: "dehors", log: "cardio",
    intro: "Allure où tu peux parler en phrases complètes. Ça brûle sans fatiguer tes jambes pour la muscu.",
    tips: ["Si tu dois marcher par moments, marche : c'est prévu.", "Le long de la Meuse ou vers le Sint-Pietersberg, c'est plat puis ça grimpe."],
  },
  {
    id: "fractionne", name: "Fractionné course · 30 min", short: "Fractionné", kind: "cardio", min: 30, where: "dehors",
    intro: "Huit sprints courts. Une fois par semaine maximum, jamais la veille d'une séance jambes.",
    rounds: [
      { label: "Échauffement footing", work: 480, rest: 0, cue: "Footing lent." },
      { label: "Sprint", work: 30, rest: 90, repeat: 8, cue: "Vite, à 85 %. Puis marche pendant la récup." },
      { label: "Retour au calme", work: 300, rest: 0, cue: "Footing très lent ou marche." },
    ],
  },
  {
    id: "cardioMachine", name: "Cardio machine · 40 min", short: "Cardio machine", kind: "cardio", min: 40, where: "salle", log: "cardio",
    intro: "Vélo, rameur ou elliptique, à 5 sur 10 d'effort : tu peux parler. Zéro impact pour les articulations.",
    tips: ["Change de machine toutes les 10-15 min si tu t'ennuies.", "Un podcast ou une série : c'est le moment."],
  },
  {
    id: "marche", name: "Grande marche · 60-75 min", short: "Marche", kind: "cardio", min: 70, where: "dehors", log: "cardio",
    intro: "Une heure de marche rapide, c'est 6 000 à 8 000 pas d'un coup. Ouvre Flâne pour un beau trajet.",
    tips: ["Flâne : neutreph.github.io/flane", "Marche « pressée », comme si tu étais en retard."],
  },
  {
    id: "reposActif", name: "Repos actif", short: "Repos", kind: "repos", min: 12, where: "partout", log: "mobilite",
    intro: "Pas de séance : tes muscles grandissent maintenant. Fais tes pas et 12 minutes pour épaules et poignets.",
  },
  {
    id: "fete", name: "Jour de fête", short: "Fête", kind: "fete", min: 40, where: "dehors", log: "cardio",
    intro: "Pas de séance. Une marche de 30-45 min dans la journée, et profite du repas.",
  },
  {
    id: "jourJ", name: "Jour J · pump et photos", short: "Jour J", kind: "jourj", min: 20, where: "partout",
    intro: "20 minutes de pump juste avant les photos : les muscles gonflent pour une heure environ.",
    blocks: [
      { ex: "pompes", sets: 3, reps: "15", rest: 30 },
      { ex: "band_lat", sets: 3, reps: "20", rest: 30 },
      { ex: "band_row", sets: 2, reps: "20", rest: 30 },
      { ex: "band_curl", sets: 2, reps: "15", rest: 20, group: "bras" },
      { ex: "band_pushdown", sets: 2, reps: "15", rest: 30, group: "bras" },
    ],
    tips: [
      "Même lumière que ta photo de départ, même distance, même heure si possible.",
      "Face, profil, dos. Une détendue, une contractée.",
      "Un repas avec des glucides 1 à 2 h avant.",
    ],
  },
];

export const SESSIONS: Record<string, Session> = Object.fromEntries(S.map((s) => [s.id, s]));

export function session(id: string): Session {
  return SESSIONS[id] ?? SESSIONS.reposActif;
}

/** Ce que l'on peut choisir le jour de la séance libre (ou pour remplacer une séance). */
export const FLEX_CHOICES = [
  "boxeClub", "shadowCorde", "sac", "salleC", "cardioMachine", "corde", "course", "fractionne", "marche",
];

/** Échauffement articulaire, aussi la séance des jours de repos. */
export const MOBILITY = [
  { id: "rot_ext", name: "Rotations externes à l'élastique", dose: "2 × 15", why: "Coiffe des rotateurs : protège l'épaule pour la boxe." },
  { id: "pull_apart", name: "Pull-aparts à l'élastique", dose: "2 × 20", why: "Arrière d'épaule et posture." },
  { id: "wall_slide", name: "Glissés au mur (wall slides)", dose: "2 × 10", why: "Omoplates mobiles, bras qui montent sans pincer." },
  { id: "open_book", name: "Rotation thoracique (open book)", dose: "2 × 8 / côté", why: "Haut du dos mobile, épaules soulagées." },
  { id: "poignets", name: "Cercles et flexions douces des poignets", dose: "1 min", why: "Prépare les poignets aux frappes." },
  { id: "avant_bras", name: "Étirement des avant-bras", dose: "2 × 30 s / côté", why: "Coudes : détend fléchisseurs et extenseurs." },
  { id: "suspension", name: "Suspension passive à une barre", dose: "3 × 20 s", why: "Décompresse les épaules. Saute-la si ça fait mal." },
  { id: "respi", name: "Respiration 90/90 (jambes sur une chaise)", dose: "1 min", why: "Calme le système nerveux, utile le soir." },
];
