// Textes du programme : phases, défis, compléments, conseils.

export interface Phase {
  id: string;
  name: string;
  from: string;
  to: string;
  rir: string;
  text: string;
}

export const PHASES: Phase[] = [
  {
    id: "mise", name: "Mise en place", from: "2026-11-30", to: "2026-12-06", rir: "3",
    text: "On apprend les mouvements et on installe les habitudes. Charges légères : garde 3 reps en réserve à chaque série.",
  },
  {
    id: "charge", name: "Montée en charge", from: "2026-12-07", to: "2026-12-18", rir: "2",
    text: "Une série de plus partout, plus près de l'échec. La sèche démarre vraiment, les pas montent.",
  },
  {
    id: "fetes", name: "Fêtes, version maison", from: "2026-12-19", to: "2027-01-03", rir: "1-2",
    text: "Élastiques, poids du corps, shadow et course. Déficit léger, quatre jours de fête à l'équilibre.",
  },
  {
    id: "accel", name: "Accélération", from: "2027-01-04", to: "2027-01-24", rir: "1-2",
    text: "Nouveaux exercices, volume au maximum, pas en hausse. Le gros du résultat se joue ici.",
  },
  {
    id: "affutage", name: "Affûtage", from: "2027-01-25", to: "2027-01-31", rir: "2",
    text: "Moins de volume, même intensité, recharge en glucides les 29 et 30. Photos le 31.",
  },
];

export const AFTER_PHASE: Phase = {
  id: "apres", name: "Après le camp", from: "2027-02-01", to: "2099-12-31", rir: "1-2",
  text: "Le camp est fini. Garde le rythme : même semaine type, et refais un bilan toutes les deux semaines.",
};

/** Jours de fête : calories à l'équilibre. */
export const FEAST_DAYS = ["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"];
/** Recharge en glucides avant le jour J. */
export const CARB_UP_DAYS = ["2027-01-29", "2027-01-30"];
export const JOUR_J = "2027-01-31";

export interface Challenge {
  week: number;
  title: string;
  detail: string;
  auto?: "steps" | "bed" | "protein" | "x" | "noSugarDrink" | "records";
  goal?: number;
}

export const CHALLENGES: Challenge[] = [
  { week: 1, title: "3 jours au-dessus de ton objectif de pas", detail: "Le plus simple pour démarrer la sèche.", auto: "steps", goal: 3 },
  { week: 2, title: "Zéro boisson sucrée de la semaine", detail: "Sodas, jus, ice tea : tout en version zéro ou de l'eau.", auto: "noSugarDrink", goal: 7 },
  { week: 3, title: "Couché à l'heure 5 soirs", detail: "Ton heure de coucher cible, à 15 minutes près.", auto: "bed", goal: 5 },
  { week: 4, title: "20 rounds de shadow sur la semaine", detail: "Dans le salon, dans le jardin, pendant que le repas cuit.", goal: 20 },
  { week: 5, title: "300 pompes sur la semaine", detail: "Sur les poings ou des poignées, en autant de séries que tu veux.", goal: 300 },
  { week: 6, title: "3 nouveaux records en muscu", detail: "Plus de reps ou plus de charge qu'avant les fêtes.", auto: "records", goal: 3 },
  { week: 7, title: "4 jours au-dessus de ton objectif de pas", detail: "Prends les escaliers, descends un arrêt plus tôt.", auto: "steps", goal: 4 },
  { week: 8, title: "Protéines atteintes 7 jours sur 7", detail: "La semaine où le muscle se protège le plus.", auto: "protein", goal: 7 },
  { week: 9, title: "Une croix chaque jour", detail: "La dernière semaine, on ne lâche rien.", auto: "x", goal: 7 },
];

export interface Supplement {
  id: string;
  name: string;
  dose: string;
  when: string;
  why: string;
  evidence: "Solide" | "Correcte" | "Faible";
  daily: boolean;
}

export const SUPPLEMENTS: Supplement[] = [
  {
    id: "creatine", name: "Créatine monohydrate", dose: "5 g par jour", when: "N'importe quand, avec un repas, tous les jours (repos compris).",
    why: "La plus étudiée de toutes : plus de force, plus de volume musculaire, meilleure récupération entre les rounds. Elle fait monter la balance de 1 à 2 kg d'eau dans les muscles : ce n'est pas du gras.",
    evidence: "Solide", daily: true,
  },
  {
    id: "vitd", name: "Vitamine D3", dose: "1 000 à 2 000 UI (25-50 µg)", when: "Avec un repas qui contient un peu de gras.",
    why: "Aux Pays-Bas, d'octobre à mars, la peau n'en fabrique presque plus. Utile pour l'immunité et les os.",
    evidence: "Correcte", daily: true,
  },
  {
    id: "omega3", name: "Oméga-3 (EPA + DHA)", dose: "1 à 2 g d'EPA + DHA", when: "Avec un repas. Inutile si tu manges du poisson gras deux fois par semaine.",
    why: "Bon pour le cœur et l'inflammation. Pour le muscle lui-même, l'effet est faible.",
    evidence: "Correcte", daily: true,
  },
  {
    id: "whey", name: "Whey (protéine en poudre)", dose: "1 à 2 doses selon ton total", when: "Quand le plan est court en protéines, ou après la séance.",
    why: "C'est de la nourriture pratique, pas un produit miracle. Elle aide juste à atteindre tes protéines.",
    evidence: "Solide", daily: false,
  },
  {
    id: "cafeine", name: "Caféine", dose: "3 mg par kg, 30 à 60 min avant", when: "Seulement avant ton heure limite de caféine.",
    why: "Plus de force et d'endurance. Mais tu dors moins de 6 h : pas de pré-workout pour la boxe du soir.",
    evidence: "Solide", daily: false,
  },
  {
    id: "magnesium", name: "Magnésium (bisglycinate)", dose: "200 à 300 mg", when: "Le soir.",
    why: "Utile si tu en manques (fréquent quand on transpire beaucoup). Effet sur le sommeil modeste.",
    evidence: "Faible", daily: false,
  },
  {
    id: "beta_alanine", name: "Bêta-alanine", dose: "3,2 g par jour en deux prises", when: "N'importe quand. Les picotements sont normaux et sans danger.",
    why: "Aide les efforts de 1 à 4 minutes : exactement la durée d'un round. Effet après environ 4 semaines.",
    evidence: "Correcte", daily: false,
  },
  {
    id: "electrolytes", name: "Électrolytes", dose: "1 dose dans 500 ml", when: "Pendant les cours de boxe longs ou quand tu transpires beaucoup.",
    why: "Remplace le sodium perdu dans la sueur. Moins de crampes, moins de coups de fatigue.",
    evidence: "Correcte", daily: false,
  },
];

export const NOT_WORTH_IT = [
  { name: "BCAA, EAA", why: "Inutiles si tu atteins tes protéines." },
  { name: "Brûleurs de graisse", why: "De la caféine chère, parfois avec des stimulants risqués." },
  { name: "Boosters de testostérone", why: "Aucun effet mesurable chez quelqu'un en bonne santé." },
  { name: "SARMs, prohormones", why: "Du dopage : risques pour le foie, les hormones et le cœur, produits souvent frelatés." },
  { name: "Ashwagandha", why: "Preuves moyennes et des cas d'atteinte du foie signalés." },
];

export const SLEEP_TIPS = [
  "Lumière du jour 10 minutes le matin, même nuageux : ça avance ton heure d'endormissement.",
  "Même heure de lever le week-end, à une heure près. C'est le réglage le plus puissant.",
  "Une heure avant le coucher : écran au minimum de luminosité, ou mieux, posé.",
  "Chambre fraîche (autour de 18 °C) et noire. Un masque si besoin.",
  "Boxe tard ? Douche tiède, collation protéinée, puis ta routine habituelle.",
  "Pas de gros repas dans les deux heures avant de dormir.",
  "Les pensées qui tournent : note-les sur papier avant d'éteindre.",
];

export const SLEEP_WHY =
  "Dans une étude de 2010, des personnes au régime qui dormaient 5 h 30 ont perdu moitié moins de gras et nettement plus de muscle que celles qui dormaient 8 h 30, à calories égales.";

export const DAILY_TIPS = [
  "Pèse-toi le matin, après les toilettes, avant de boire. Seule la moyenne de la semaine compte.",
  "Une grande assiette de légumes au début du repas : même calories, beaucoup plus calé.",
  "Les protéines à chaque repas : c'est ce qui protège tes muscles pendant la sèche.",
  "La faim de 17 h se gère avec la collation, pas avec la volonté.",
  "Pour la carrure, les élévations latérales sont l'exercice le plus rentable du programme.",
  "Rater une séance n'est pas grave. En rater deux d'affilée, si.",
  "Marche 10 minutes après le repas du soir : meilleure digestion, plus de pas.",
  "Les sodas zéro sont OK. Les jus de fruits, non : c'est du sucre liquide.",
  "Créatine tous les jours, même les jours de repos. Elle marche par accumulation.",
  "Un mauvais jour sur la balance, c'est de l'eau. Regarde la courbe lissée.",
];

export const FEAST_RULES = [
  "Calories à l'équilibre : pas de déficit aujourd'hui, pas d'excès non plus.",
  "Petit-déj protéiné, déjeuner léger (protéine et légumes).",
  "Le soir : la viande et les légumes d'abord, une seule assiette de plat, une part de dessert.",
  "Un verre d'eau entre chaque verre d'alcool.",
  "30 à 45 minutes de marche dans la journée.",
  "Demain on reprend normalement, sans jeûner pour compenser.",
];

export const ALCOHOL_RULES = [
  "Mange un vrai repas avec des protéines avant de boire.",
  "Vin sec, bière, ou alcool fort + soda zéro plutôt que cocktails sucrés.",
  "Un verre d'eau entre chaque verre, trois ou quatre verres maximum.",
  "Pas la veille d'une séance de muscu si tu peux éviter.",
  "Note tes verres dans « Écarts » : ils comptent dans tes calories.",
  "Une grosse soirée réduit la fabrication de muscle d'environ un tiers et casse le sommeil profond.",
];

export const PACKING = {
  always: [
    "Élastiques (un set avec poignées et ancre de porte)",
    "Corde à sauter",
    "Baskets de course",
    "Bandes de boxe",
    "Shaker et whey en sachets ou en boîte",
    "Créatine prédosée (5 g par jour du séjour)",
    "Vitamine D",
  ],
  ifRoom: [
    "Barre de traction de porte (séjour d'une semaine et plus)",
    "Poignées de pompes (pour tes poignets)",
    "Sangles de suspension type TRX",
  ],
  onSite: [
    "Repère une salle avec un pass journée (souvent 10-15 €)",
    "Un parcours de course de 30 minutes",
    "Le supermarché le plus proche : skyr, œufs, poulet cuit, fruits",
  ],
};

export const CLUB_DAYS_DEFAULT = [1, 3];
