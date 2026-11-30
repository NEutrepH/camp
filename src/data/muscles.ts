// Muscles suivis par la carte de récupération, et ce que chaque exercice ou séance leur coûte.
// Demi-vies inspirées du modèle de fatigue d'openGym (docs/dev/FATIGUE_SETS_MODEL.md) :
// petits muscles 24 h, haut du corps 30 h, bas du corps 48 h.

export type Muscle =
  | "pecs" | "epaules_av" | "epaules_lat" | "epaules_ar" | "trapezes" | "haut_dos" | "dorsaux" | "lombaires"
  | "biceps" | "triceps" | "avant_bras" | "abdos" | "obliques"
  | "fessiers" | "quadriceps" | "ischios" | "adducteurs" | "mollets";

export const MUSCLES: { id: Muscle; label: string; hl: number; view: "face" | "dos" | "les deux" }[] = [
  { id: "pecs", label: "Pectoraux", hl: 30, view: "face" },
  { id: "epaules_av", label: "Épaules (avant)", hl: 24, view: "face" },
  { id: "epaules_lat", label: "Épaules (côtés)", hl: 24, view: "les deux" },
  { id: "epaules_ar", label: "Épaules (arrière)", hl: 24, view: "dos" },
  { id: "trapezes", label: "Trapèzes", hl: 30, view: "les deux" },
  { id: "haut_dos", label: "Haut du dos", hl: 30, view: "dos" },
  { id: "dorsaux", label: "Dorsaux", hl: 30, view: "dos" },
  { id: "lombaires", label: "Lombaires", hl: 48, view: "dos" },
  { id: "biceps", label: "Biceps", hl: 24, view: "face" },
  { id: "triceps", label: "Triceps", hl: 24, view: "dos" },
  { id: "avant_bras", label: "Avant-bras", hl: 24, view: "les deux" },
  { id: "abdos", label: "Abdos", hl: 24, view: "face" },
  { id: "obliques", label: "Obliques", hl: 24, view: "face" },
  { id: "fessiers", label: "Fessiers", hl: 48, view: "dos" },
  { id: "quadriceps", label: "Quadriceps", hl: 48, view: "face" },
  { id: "ischios", label: "Ischios", hl: 48, view: "dos" },
  { id: "adducteurs", label: "Adducteurs", hl: 48, view: "face" },
  { id: "mollets", label: "Mollets", hl: 48, view: "les deux" },
];

export const MUSCLE_LABEL: Record<Muscle, string> = Object.fromEntries(MUSCLES.map((m) => [m.id, m.label])) as Record<Muscle, string>;

/** Muscles principaux (une série compte 1) et secondaires (0,4). */
export const EXERCISE_MUSCLES: Record<string, { p: Muscle[]; s?: Muscle[] }> = {
  presse: { p: ["quadriceps", "fessiers"], s: ["adducteurs", "ischios"] },
  hack: { p: ["quadriceps"], s: ["fessiers", "adducteurs"] },
  goblet: { p: ["quadriceps", "fessiers"], s: ["adducteurs", "abdos"] },
  bulgare: { p: ["quadriceps", "fessiers"], s: ["adducteurs", "ischios"] },
  leg_curl: { p: ["ischios"], s: ["mollets"] },
  leg_curl_allonge: { p: ["ischios"], s: ["mollets"] },
  leg_ext: { p: ["quadriceps"] },
  hip_thrust: { p: ["fessiers"], s: ["ischios", "quadriceps"] },
  rdl: { p: ["ischios", "fessiers"], s: ["lombaires", "avant_bras", "trapezes"] },
  back_ext: { p: ["fessiers", "lombaires"], s: ["ischios"] },
  chest_press: { p: ["pecs"], s: ["triceps", "epaules_av"] },
  db_press: { p: ["pecs"], s: ["triceps", "epaules_av"] },
  incline_db: { p: ["pecs", "epaules_av"], s: ["triceps"] },
  incline_machine: { p: ["pecs", "epaules_av"], s: ["triceps"] },
  pec_deck: { p: ["pecs"], s: ["epaules_av"] },
  landmine: { p: ["epaules_av", "pecs"], s: ["triceps", "abdos"] },
  pulldown: { p: ["dorsaux"], s: ["biceps", "haut_dos", "avant_bras"] },
  pulldown_1bras: { p: ["dorsaux"], s: ["biceps", "obliques"] },
  traction_assist: { p: ["dorsaux"], s: ["biceps", "haut_dos", "avant_bras"] },
  row_seated: { p: ["haut_dos", "dorsaux"], s: ["biceps", "epaules_ar", "trapezes"] },
  row_chest: { p: ["haut_dos", "dorsaux"], s: ["biceps", "epaules_ar", "trapezes"] },
  row_db: { p: ["dorsaux", "haut_dos"], s: ["biceps", "epaules_ar", "avant_bras"] },
  lat_cable: { p: ["epaules_lat"], s: ["trapezes"] },
  lat_db: { p: ["epaules_lat"], s: ["trapezes"] },
  lat_machine: { p: ["epaules_lat"], s: ["trapezes"] },
  rear_delt: { p: ["epaules_ar"], s: ["haut_dos", "trapezes"] },
  face_pull: { p: ["epaules_ar", "haut_dos"], s: ["trapezes"] },
  pushdown_rope: { p: ["triceps"] },
  pushdown_v: { p: ["triceps"] },
  overhead_rope: { p: ["triceps"] },
  curl_hammer: { p: ["biceps", "avant_bras"] },
  curl_cable: { p: ["biceps"], s: ["avant_bras"] },
  curl_ez: { p: ["biceps"], s: ["avant_bras"] },
  curl_incline: { p: ["biceps"] },
  pallof: { p: ["obliques", "abdos"] },
  crunch_cable: { p: ["abdos"], s: ["obliques"] },
  knee_raise: { p: ["abdos"], s: ["obliques"] },
  dead_bug: { p: ["abdos"] },
  plank: { p: ["abdos"], s: ["obliques", "epaules_av"] },
  hollow: { p: ["abdos"] },
  pompes: { p: ["pecs"], s: ["triceps", "epaules_av", "abdos"] },
  pompes_inclinees: { p: ["pecs"], s: ["triceps", "epaules_av"] },
  pompes_declinees: { p: ["pecs", "epaules_av"], s: ["triceps"] },
  band_row: { p: ["haut_dos", "dorsaux"], s: ["biceps", "epaules_ar"] },
  band_pulldown: { p: ["dorsaux"], s: ["biceps"] },
  traction: { p: ["dorsaux"], s: ["biceps", "haut_dos", "avant_bras"] },
  inverted_row: { p: ["haut_dos", "dorsaux"], s: ["biceps", "epaules_ar"] },
  band_lat: { p: ["epaules_lat"], s: ["trapezes"] },
  band_pull_apart: { p: ["epaules_ar", "haut_dos"] },
  band_face_pull: { p: ["epaules_ar", "haut_dos"], s: ["trapezes"] },
  band_curl: { p: ["biceps"] },
  band_pushdown: { p: ["triceps"] },
  squat_tempo: { p: ["quadriceps", "fessiers"], s: ["adducteurs"] },
  hip_thrust_1j: { p: ["fessiers"], s: ["ischios"] },
  rdl_1j: { p: ["ischios", "fessiers"], s: ["lombaires"] },
  ytw: { p: ["epaules_ar", "haut_dos"], s: ["trapezes"] },
};

/**
 * Séances sans séries notées (boxe, cardio) : séries « équivalentes » pour la durée
 * par défaut de la séance, à un effort de 7 sur 10. Une estimation pour la carte,
 * pas une conversion validée.
 */
export const SESSION_LOAD: Record<string, Partial<Record<Muscle, number>>> = {
  boxeClub: { epaules_av: 4, epaules_lat: 4, epaules_ar: 2, triceps: 2, abdos: 2, obliques: 3, mollets: 3, haut_dos: 1, pecs: 1, quadriceps: 1 },
  shadowCorde: { epaules_av: 3, epaules_lat: 3, epaules_ar: 1, obliques: 2, abdos: 2, mollets: 3, triceps: 1 },
  shadowExpress: { epaules_av: 1, epaules_lat: 1, obliques: 1, mollets: 1 },
  sac: { epaules_av: 4, epaules_lat: 3, epaules_ar: 2, triceps: 2, pecs: 2, obliques: 3, abdos: 2, avant_bras: 2, mollets: 2 },
  corde: { mollets: 4, quadriceps: 1, epaules_lat: 1 },
  course: { quadriceps: 2, ischios: 1, mollets: 2, fessiers: 1 },
  fractionne: { quadriceps: 3, ischios: 2, fessiers: 2, mollets: 2 },
  cardioMachine: { quadriceps: 1.5, fessiers: 1, haut_dos: 0.5, mollets: 0.5 },
  marche: { mollets: 0.5 },
};
