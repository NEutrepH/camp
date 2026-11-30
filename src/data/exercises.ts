// Bibliothèque d'exercices, choisis pour ménager les articulations :
// prises neutres, machines et poulies, pas de développé militaire ni de barre droite.

export type Load = "kg" | "reps" | "temps" | "assist";

export interface Exercise {
  id: string;
  name: string;
  muscles: string;
  where: "salle" | "maison" | "partout";
  load: Load;
  cues: string[];
  joint?: string;
  alts: string[];
  yt: string;
  unilateral?: boolean;
}

const E: Exercise[] = [
  // Jambes
  {
    id: "presse", name: "Presse à cuisses", muscles: "Quadriceps, fessiers", where: "salle", load: "kg",
    cues: [
      "Pieds largeur d'épaules, au milieu de la plateforme.",
      "Descends jusqu'à ~90° aux genoux, sans que le bas du dos décolle du dossier.",
      "Pousse dans les talons, sans verrouiller les genoux en haut.",
    ],
    alts: ["hack", "goblet", "bulgare"], yt: "presse à cuisses technique",
  },
  {
    id: "hack", name: "Hack squat (machine)", muscles: "Quadriceps, fessiers", where: "salle", load: "kg",
    cues: [
      "Dos plaqué contre le dossier, pieds au milieu de la plateforme.",
      "Descends en 2-3 s, aussi bas que ton dos reste collé.",
      "Remonte sans verrouiller les genoux.",
    ],
    alts: ["presse", "goblet"], yt: "hack squat machine technique",
  },
  {
    id: "goblet", name: "Squat goblet (haltère)", muscles: "Quadriceps, fessiers", where: "salle", load: "kg",
    cues: [
      "Haltère tenu contre la poitrine, coudes vers le bas.",
      "Descends entre tes genoux, buste droit, talons au sol.",
      "Remonte en poussant le sol.",
    ],
    joint: "Si les poignets tirent à tenir l'haltère, passe à la presse.",
    alts: ["presse", "hack"], yt: "goblet squat technique",
  },
  {
    id: "bulgare", name: "Split squat bulgare", muscles: "Quadriceps, fessiers", where: "partout", load: "kg", unilateral: true,
    cues: [
      "Pied arrière posé sur un banc ou une chaise, pied avant assez loin.",
      "Descends droit, le genou arrière vers le sol, en 3 s.",
      "Pousse avec le talon avant. Haltères si c'est trop facile.",
    ],
    alts: ["presse", "squat_tempo"], yt: "split squat bulgare technique",
  },
  {
    id: "leg_curl", name: "Leg curl assis", muscles: "Ischios", where: "salle", load: "kg",
    cues: [
      "Genoux alignés avec l'axe de la machine, cuisses bloquées.",
      "Ramène les talons sous le siège, tiens 1 s.",
      "Remonte en 2-3 s.",
    ],
    alts: ["leg_curl_allonge", "rdl"], yt: "leg curl assis technique",
  },
  {
    id: "leg_curl_allonge", name: "Leg curl allongé", muscles: "Ischios", where: "salle", load: "kg",
    cues: [
      "Bassin collé au banc pendant tout le mouvement.",
      "Ramène les talons vers les fessiers, tiens 1 s.",
      "Redescends lentement jusqu'à jambes presque tendues.",
    ],
    alts: ["leg_curl", "rdl"], yt: "leg curl allongé technique",
  },
  {
    id: "leg_ext", name: "Leg extension", muscles: "Quadriceps", where: "salle", load: "kg",
    cues: [
      "Dossier réglé pour que le genou soit au niveau de l'axe.",
      "Tends les jambes et serre 1 s en haut.",
      "Redescends en 2-3 s.",
    ],
    alts: ["presse", "bulgare"], yt: "leg extension technique",
  },
  {
    id: "hip_thrust", name: "Hip thrust (machine ou barre)", muscles: "Fessiers, ischios", where: "salle", load: "kg",
    cues: [
      "Haut du dos sur le banc, pieds à plat, largeur de hanches.",
      "Pousse le bassin jusqu'à aligner épaules, hanches et genoux.",
      "Serre les fessiers 1 s en haut, menton rentré.",
    ],
    alts: ["back_ext", "rdl", "hip_thrust_1j"], yt: "hip thrust technique",
  },
  {
    id: "rdl", name: "Soulevé de terre roumain (haltères)", muscles: "Ischios, fessiers, dos", where: "salle", load: "kg",
    cues: [
      "Genoux un peu fléchis, dos plat, haltères le long des cuisses.",
      "Recule les hanches jusqu'à sentir l'étirement derrière les cuisses.",
      "Remonte en poussant les hanches vers l'avant.",
    ],
    joint: "Mets des sangles si les poignets ou les avant-bras lâchent avant les cuisses.",
    alts: ["back_ext", "hip_thrust"], yt: "soulevé de terre roumain haltères technique",
  },
  {
    id: "back_ext", name: "Extension lombaire 45° (fessiers)", muscles: "Fessiers, ischios, lombaires", where: "salle", load: "kg",
    cues: [
      "Bord du coussin au niveau du pli de la hanche.",
      "Descends dos légèrement arrondi, remonte en pensant « fessiers ».",
      "Arrête-toi à l'alignement, sans te cambrer.",
    ],
    alts: ["hip_thrust", "rdl"], yt: "extension lombaire 45 degrés fessiers",
  },
  // Poussée
  {
    id: "chest_press", name: "Développé couché machine, prise neutre", muscles: "Pectoraux, triceps", where: "salle", load: "kg",
    cues: [
      "Poignées à hauteur du milieu de la poitrine.",
      "Omoplates serrées et basses, dos plaqué au dossier.",
      "Pousse sans verrouiller, coudes à ~45° du buste.",
    ],
    joint: "Prise neutre (paumes face à face) et coudes à 45° : l'angle le plus doux pour les épaules.",
    alts: ["db_press", "incline_machine", "pompes"], yt: "développé couché machine prise neutre",
  },
  {
    id: "db_press", name: "Développé couché haltères, prise neutre", muscles: "Pectoraux, triceps", where: "salle", load: "kg",
    cues: [
      "Haltères paumes face à face, omoplates serrées.",
      "Descends jusqu'à hauteur de poitrine en 2-3 s.",
      "Pousse en rapprochant légèrement les haltères.",
    ],
    joint: "Si l'épaule pince en bas du mouvement, arrête la descente un peu plus haut.",
    alts: ["chest_press", "incline_db"], yt: "développé couché haltères prise neutre",
  },
  {
    id: "incline_db", name: "Développé incliné haltères, prise neutre", muscles: "Haut des pectoraux, épaules", where: "salle", load: "kg",
    cues: [
      "Banc à 30°, pas plus : au-delà, ce sont les épaules qui travaillent.",
      "Prise neutre, coudes à 45°.",
      "Contrôle la descente, pousse vers le haut et un peu vers l'intérieur.",
    ],
    joint: "Prise neutre et banc bas : c'est la version qui ménage le plus l'avant de l'épaule.",
    alts: ["incline_machine", "db_press", "landmine"], yt: "développé incliné haltères prise neutre",
  },
  {
    id: "incline_machine", name: "Développé incliné machine", muscles: "Haut des pectoraux", where: "salle", load: "kg",
    cues: [
      "Siège réglé pour que les poignées arrivent au haut de la poitrine.",
      "Omoplates serrées, pousse sans verrouiller.",
      "Descends en 2-3 s jusqu'à un léger étirement.",
    ],
    alts: ["incline_db", "chest_press", "landmine"], yt: "développé incliné machine technique",
  },
  {
    id: "pec_deck", name: "Pec deck (butterfly)", muscles: "Pectoraux", where: "salle", load: "kg",
    cues: [
      "Coudes légèrement fléchis et fixes.",
      "Ramène les bras en arc de cercle, serre 1 s.",
      "Ouvre seulement jusqu'à un étirement confortable.",
    ],
    joint: "Ne cherche pas l'étirement maximal : c'est là que l'épaule souffre.",
    alts: ["chest_press", "pompes"], yt: "pec deck technique",
  },
  {
    id: "landmine", name: "Développé landmine un bras", muscles: "Haut des pectoraux, épaules", where: "salle", load: "kg", unilateral: true,
    cues: [
      "Barre calée dans un coin ou un support landmine, debout en fente.",
      "Pousse vers le haut et l'avant : le bras finit tendu en diagonale.",
      "Gaine le ventre, ne te cambre pas.",
    ],
    joint: "Le développé le plus doux pour les épaules : le bras monte en diagonale, pas à la verticale.",
    alts: ["incline_machine", "incline_db"], yt: "landmine press un bras technique",
  },
  // Tirage
  {
    id: "pulldown", name: "Tirage vertical, prise neutre", muscles: "Dos (largeur), biceps", where: "salle", load: "kg",
    cues: [
      "Poignée triangle ou prise parallèle, buste un peu incliné en arrière.",
      "Tire les coudes vers les hanches, la poitrine vers la poignée.",
      "Remonte lentement jusqu'à bras tendus.",
    ],
    joint: "Prise neutre : épaules et coudes restent tranquilles.",
    alts: ["traction_assist", "pulldown_1bras", "band_pulldown"], yt: "tirage vertical prise neutre",
  },
  {
    id: "pulldown_1bras", name: "Tirage vertical un bras, poulie", muscles: "Dos (largeur)", where: "salle", load: "kg", unilateral: true,
    cues: [
      "À genoux ou assis, poignée en prise neutre.",
      "Tire le coude vers la hanche, sans tourner le buste.",
      "Laisse remonter jusqu'à l'étirement du flanc.",
    ],
    alts: ["pulldown", "traction_assist"], yt: "tirage vertical un bras poulie",
  },
  {
    id: "traction_assist", name: "Tractions assistées, prise neutre", muscles: "Dos, biceps", where: "salle", load: "assist",
    cues: [
      "Genoux sur le coussin, prise neutre.",
      "Monte la poitrine vers la barre, coudes vers les hanches.",
      "Le poids affiché est l'aide : moins d'aide = plus fort.",
    ],
    joint: "Si l'épaule ou le coude tire en bas, ne descends pas bras complètement tendus.",
    alts: ["pulldown", "traction"], yt: "tractions assistées machine prise neutre",
  },
  {
    id: "row_seated", name: "Tirage horizontal assis, poignée triangle", muscles: "Dos (épaisseur)", where: "salle", load: "kg",
    cues: [
      "Buste droit, pieds calés, genoux un peu fléchis.",
      "Tire la poignée vers le nombril en serrant les omoplates.",
      "Laisse revenir sans arrondir le dos.",
    ],
    alts: ["row_chest", "row_db", "band_row"], yt: "tirage horizontal poulie poignée triangle",
  },
  {
    id: "row_chest", name: "Rowing poitrine appuyée (machine)", muscles: "Dos", where: "salle", load: "kg",
    cues: [
      "Poitrine collée au coussin, elle ne décolle pas.",
      "Tire les coudes vers l'arrière, serre 1 s.",
      "Bras tendus en bas, laisse les épaules s'avancer un peu.",
    ],
    alts: ["row_seated", "row_db"], yt: "rowing machine poitrine appuyée",
  },
  {
    id: "row_db", name: "Rowing un bras, haltère", muscles: "Dos", where: "salle", load: "kg", unilateral: true,
    cues: [
      "Une main et un genou sur le banc, dos plat.",
      "Tire l'haltère vers la hanche, pas vers l'épaule.",
      "Descends jusqu'à l'étirement.",
    ],
    joint: "Une sangle aide si le poignet fatigue.",
    alts: ["row_chest", "row_seated"], yt: "rowing un bras haltère technique",
  },
  // Épaules
  {
    id: "lat_cable", name: "Élévations latérales à la poulie", muscles: "Épaules (deltoïde moyen)", where: "salle", load: "kg", unilateral: true,
    cues: [
      "Poulie basse, bras un peu devant le corps (dans l'axe de l'omoplate).",
      "Monte jusqu'à l'horizontale, coude légèrement fléchi, pas plus haut.",
      "Redescends en 2-3 s.",
    ],
    joint: "Léger et contrôlé : c'est le muscle qui élargit la carrure, inutile d'aller lourd.",
    alts: ["lat_db", "lat_machine", "band_lat"], yt: "élévations latérales poulie un bras",
  },
  {
    id: "lat_db", name: "Élévations latérales, haltères", muscles: "Épaules (deltoïde moyen)", where: "salle", load: "kg",
    cues: [
      "Haltères légers, bras un peu devant le corps.",
      "Monte jusqu'à l'horizontale, mains à plat (jamais les pouces vers le bas).",
      "Redescends en 2-3 s, sans élan.",
    ],
    joint: "Si l'épaule pince, baisse la charge et arrête un peu sous l'horizontale.",
    alts: ["lat_cable", "lat_machine"], yt: "élévations latérales haltères technique",
  },
  {
    id: "lat_machine", name: "Élévations latérales, machine", muscles: "Épaules (deltoïde moyen)", where: "salle", load: "kg",
    cues: [
      "Axe de la machine au niveau de l'épaule.",
      "Pousse avec les coudes jusqu'à l'horizontale.",
      "Redescends lentement.",
    ],
    alts: ["lat_cable", "lat_db"], yt: "élévations latérales machine",
  },
  {
    id: "rear_delt", name: "Oiseau à la machine (reverse pec deck)", muscles: "Arrière d'épaule, haut du dos", where: "salle", load: "kg",
    cues: [
      "Poignées à hauteur d'épaules, bras presque tendus.",
      "Ouvre les bras vers l'arrière, tiens 1 s.",
      "Reviens lentement.",
    ],
    joint: "Arrière d'épaule solide = épaules plus stables pour la boxe.",
    alts: ["face_pull", "band_pull_apart"], yt: "reverse pec deck technique",
  },
  {
    id: "face_pull", name: "Face pull à la corde", muscles: "Arrière d'épaule, coiffe des rotateurs", where: "salle", load: "kg",
    cues: [
      "Poulie à hauteur du front, corde tenue pouces vers toi.",
      "Tire vers le front, coudes hauts.",
      "Finis en tournant les mains vers l'arrière.",
    ],
    joint: "L'exercice « santé » des épaules par excellence.",
    alts: ["rear_delt", "band_face_pull"], yt: "face pull corde technique",
  },
  // Bras
  {
    id: "pushdown_rope", name: "Extension triceps à la poulie, corde", muscles: "Triceps", where: "salle", load: "kg",
    cues: [
      "Coudes collés au corps : ils ne bougent pas.",
      "Tends les bras et écarte la corde en bas.",
      "Remonte jusqu'à 90°, pas plus.",
    ],
    joint: "La corde laisse les poignets tourner : plus doux pour les coudes qu'une barre droite.",
    alts: ["pushdown_v", "band_pushdown"], yt: "extension triceps poulie corde",
  },
  {
    id: "pushdown_v", name: "Extension triceps à la poulie, barre en V", muscles: "Triceps", where: "salle", load: "kg",
    cues: [
      "Coudes collés au corps.",
      "Pousse la barre jusqu'aux cuisses, bras tendus.",
      "Remonte jusqu'à 90°.",
    ],
    alts: ["pushdown_rope", "band_pushdown"], yt: "extension triceps poulie barre V",
  },
  {
    id: "overhead_rope", name: "Extension triceps au-dessus de la tête, corde", muscles: "Triceps (longue portion)", where: "salle", load: "kg",
    cues: [
      "Dos à la poulie, corde derrière la tête, coudes vers l'avant.",
      "Tends les bras vers l'avant et le haut.",
      "Reviens lentement.",
    ],
    joint: "Si l'épaule ou le coude grince bras levés, reviens à la corde poulie haute.",
    alts: ["pushdown_rope", "pushdown_v"], yt: "extension triceps au dessus de la tête poulie corde",
  },
  {
    id: "curl_hammer", name: "Curl marteau, haltères", muscles: "Biceps, avant-bras", where: "salle", load: "kg",
    cues: [
      "Paumes face à face, coudes fixes le long du corps.",
      "Monte sans balancer le buste.",
      "Descends en 2-3 s.",
    ],
    joint: "Prise neutre : la plus douce pour les poignets et les coudes.",
    alts: ["curl_cable", "curl_ez", "band_curl"], yt: "curl marteau haltères",
  },
  {
    id: "curl_cable", name: "Curl à la poulie basse (corde ou EZ)", muscles: "Biceps", where: "salle", load: "kg",
    cues: [
      "Face à la poulie, coudes fixes.",
      "Monte jusqu'aux épaules, serre 1 s.",
      "Redescends lentement.",
    ],
    alts: ["curl_hammer", "curl_ez"], yt: "curl poulie basse corde",
  },
  {
    id: "curl_ez", name: "Curl barre EZ", muscles: "Biceps", where: "salle", load: "kg",
    cues: [
      "Prise sur les parties inclinées de la barre.",
      "Coudes fixes, monte sans élan.",
      "Descends en 2-3 s.",
    ],
    joint: "La barre EZ (ondulée) ménage les poignets : évite la barre droite.",
    alts: ["curl_hammer", "curl_cable"], yt: "curl barre EZ technique",
  },
  {
    id: "curl_incline", name: "Curl incliné, haltères", muscles: "Biceps", where: "salle", load: "kg",
    cues: [
      "Banc à 45-60°, bras pendants.",
      "Monte en gardant les coudes derrière le buste.",
      "Descends jusqu'à bras tendus.",
    ],
    joint: "Si l'avant de l'épaule tire, redresse le banc.",
    alts: ["curl_hammer", "curl_cable"], yt: "curl incliné haltères",
  },
  // Abdos
  {
    id: "pallof", name: "Pallof press", muscles: "Abdos (anti-rotation)", where: "partout", load: "reps", unilateral: true,
    cues: [
      "De profil à la poulie (ou à l'élastique), poignée contre la poitrine.",
      "Pousse les bras devant toi sans laisser le buste tourner.",
      "Tiens 2 s, ramène.",
    ],
    alts: ["dead_bug", "plank"], yt: "pallof press technique",
  },
  {
    id: "crunch_cable", name: "Crunch à la poulie haute", muscles: "Abdos", where: "salle", load: "kg",
    cues: [
      "À genoux, corde de part et d'autre de la tête.",
      "Enroule la colonne en rapprochant les côtes du bassin.",
      "Ce sont les abdos qui tirent, pas les bras.",
    ],
    alts: ["knee_raise", "dead_bug"], yt: "crunch poulie haute",
  },
  {
    id: "knee_raise", name: "Relevé de genoux, chaise romaine", muscles: "Abdos", where: "salle", load: "reps",
    cues: [
      "Avant-bras sur les appuis, dos contre le dossier.",
      "Monte les genoux vers la poitrine en enroulant le bassin.",
      "Redescends sans balancer.",
    ],
    joint: "Appui sur les avant-bras : rien ne force sur les poignets.",
    alts: ["crunch_cable", "dead_bug"], yt: "relevé de genoux chaise romaine",
  },
  {
    id: "dead_bug", name: "Dead bug", muscles: "Abdos profonds", where: "partout", load: "reps",
    cues: [
      "Sur le dos, bas du dos collé au sol, bras vers le plafond.",
      "Tends un bras et la jambe opposée, lentement.",
      "Reviens et alterne.",
    ],
    alts: ["plank", "hollow"], yt: "dead bug exercice",
  },
  {
    id: "plank", name: "Gainage planche (avant-bras)", muscles: "Gainage", where: "partout", load: "temps",
    cues: ["Coudes sous les épaules, corps aligné.", "Serre fessiers et abdos, respire calmement."],
    joint: "Sur les avant-bras : les poignets ne portent rien.",
    alts: ["dead_bug", "hollow"], yt: "gainage planche technique",
  },
  {
    id: "hollow", name: "Hollow hold", muscles: "Abdos", where: "partout", load: "temps",
    cues: [
      "Sur le dos, bas du dos plaqué au sol.",
      "Bras et jambes tendus, à quelques centimètres du sol.",
      "Plie les genoux si le dos décolle.",
    ],
    alts: ["dead_bug", "plank"], yt: "hollow hold",
  },
  // Maison : poids du corps et élastiques
  {
    id: "pompes", name: "Pompes sur les poings ou sur poignées", muscles: "Pectoraux, triceps", where: "partout", load: "reps",
    cues: [
      "Poignets droits : sur les poings (sur un tapis) ou sur des poignées.",
      "Corps gainé, coudes à 45°.",
      "Poitrine à 2-3 cm du sol, puis pousse fort.",
    ],
    joint: "Les poignets restent droits : aucune flexion forcée.",
    alts: ["pompes_inclinees", "pompes_declinees"], yt: "pompes sur les poings technique",
  },
  {
    id: "pompes_inclinees", name: "Pompes inclinées (mains surélevées)", muscles: "Pectoraux, triceps", where: "partout", load: "reps",
    cues: [
      "Mains sur une table, un canapé ou un banc : c'est plus facile.",
      "Corps gainé, poitrine vers le bord.",
      "Plus c'est bas, plus c'est dur.",
    ],
    alts: ["pompes"], yt: "pompes inclinées",
  },
  {
    id: "pompes_declinees", name: "Pompes déclinées (pieds surélevés)", muscles: "Haut des pectoraux, épaules", where: "partout", load: "reps",
    cues: [
      "Pieds sur une chaise, mains (ou poings) au sol.",
      "Descends la poitrine vers le sol, coudes à 45°.",
      "Garde le bassin aligné.",
    ],
    alts: ["pompes"], yt: "pompes déclinées",
  },
  {
    id: "band_row", name: "Rowing à l'élastique", muscles: "Dos", where: "maison", load: "reps",
    cues: [
      "Élastique accroché à hauteur de poitrine (ancre de porte).",
      "Tire les coudes vers l'arrière, serre les omoplates 1 s.",
      "Reviens lentement : la descente compte autant.",
    ],
    alts: ["inverted_row", "band_pulldown"], yt: "rowing élastique ancre de porte",
  },
  {
    id: "band_pulldown", name: "Tirage vertical à l'élastique", muscles: "Dos (largeur)", where: "maison", load: "reps",
    cues: [
      "Élastique accroché en haut d'une porte.",
      "À genoux, tire les coudes vers les hanches.",
      "Remonte lentement.",
    ],
    alts: ["traction", "band_row"], yt: "tirage vertical élastique porte",
  },
  {
    id: "traction", name: "Tractions prise neutre (ou négatives)", muscles: "Dos, biceps", where: "maison", load: "reps",
    cues: [
      "Prise neutre si ta barre le permet.",
      "Monte la poitrine vers la barre, coudes vers les hanches.",
      "Pas encore 5 propres ? Saute en haut et redescends en 4-5 s.",
    ],
    joint: "Si l'épaule ou le coude tire en bas, ne descends pas bras complètement tendus.",
    alts: ["band_pulldown", "inverted_row"], yt: "tractions prise neutre négatives",
  },
  {
    id: "inverted_row", name: "Rowing inversé sous une table solide", muscles: "Dos", where: "maison", load: "reps",
    cues: [
      "Uniquement sous une table lourde et stable.",
      "Corps gainé, tire la poitrine vers le bord.",
      "Plie les genoux pour faciliter.",
    ],
    alts: ["band_row"], yt: "rowing inversé table",
  },
  {
    id: "band_lat", name: "Élévations latérales à l'élastique", muscles: "Épaules", where: "maison", load: "reps",
    cues: [
      "Pied sur l'élastique, bras un peu devant le corps.",
      "Monte jusqu'à l'horizontale.",
      "Redescends en 3 s : c'est là que ça brûle.",
    ],
    alts: ["lat_cable", "lat_db"], yt: "élévations latérales élastique",
  },
  {
    id: "band_pull_apart", name: "Écartés à l'élastique (pull-apart)", muscles: "Arrière d'épaule, haut du dos", where: "maison", load: "reps",
    cues: [
      "Bras tendus devant toi, à hauteur d'épaules.",
      "Écarte l'élastique jusqu'à la poitrine.",
      "Reviens lentement.",
    ],
    alts: ["band_face_pull", "ytw"], yt: "band pull apart",
  },
  {
    id: "band_face_pull", name: "Face pull à l'élastique", muscles: "Arrière d'épaule, coiffe", where: "maison", load: "reps",
    cues: [
      "Élastique accroché à hauteur du visage.",
      "Tire vers le front, coudes hauts, et tourne les mains vers l'arrière.",
      "Reviens lentement.",
    ],
    alts: ["band_pull_apart", "ytw"], yt: "face pull élastique",
  },
  {
    id: "band_curl", name: "Curl à l'élastique", muscles: "Biceps", where: "maison", load: "reps",
    cues: ["Pieds sur l'élastique, coudes fixes.", "Monte, serre 1 s, redescends en 3 s."],
    alts: ["curl_hammer"], yt: "curl élastique",
  },
  {
    id: "band_pushdown", name: "Extension triceps à l'élastique", muscles: "Triceps", where: "maison", load: "reps",
    cues: ["Élastique accroché en haut d'une porte.", "Coudes collés, tends les bras.", "Remonte jusqu'à 90°."],
    alts: ["pushdown_rope"], yt: "extension triceps élastique",
  },
  {
    id: "squat_tempo", name: "Squat poids du corps, tempo 3-1-1", muscles: "Quadriceps, fessiers", where: "partout", load: "reps",
    cues: ["Descends en 3 s, pause 1 s en bas, remonte en 1 s.", "Talons au sol, genoux dans l'axe des pieds."],
    alts: ["bulgare"], yt: "squat tempo poids du corps",
  },
  {
    id: "hip_thrust_1j", name: "Hip thrust une jambe", muscles: "Fessiers", where: "partout", load: "reps", unilateral: true,
    cues: ["Épaules sur le canapé, un pied au sol.", "Pousse le bassin, serre 1 s en haut."],
    alts: ["hip_thrust"], yt: "hip thrust une jambe canapé",
  },
  {
    id: "rdl_1j", name: "Soulevé de terre roumain une jambe", muscles: "Ischios, fessiers", where: "partout", load: "reps", unilateral: true,
    cues: ["Bascule le buste en levant la jambe arrière, dos plat.", "Une main contre un mur si l'équilibre manque."],
    alts: ["hip_thrust_1j"], yt: "soulevé de terre une jambe poids du corps",
  },
  {
    id: "ytw", name: "Y-T-W au sol", muscles: "Arrière d'épaule, omoplates", where: "partout", load: "reps",
    cues: ["À plat ventre, pouces vers le ciel.", "Lève les bras en Y, puis en T, puis en W, 2 s chacun."],
    alts: ["band_pull_apart"], yt: "exercice Y T W au sol",
  },
];

export const EXERCISES: Record<string, Exercise> = Object.fromEntries(E.map((e) => [e.id, e]));

export function exercise(id: string): Exercise {
  return EXERCISES[id] ?? {
    id, name: id, muscles: "", where: "partout", load: "reps", cues: [], alts: [], yt: id,
  };
}

export function youtubeUrl(ex: Exercise): string {
  return "https://www.youtube.com/results?search_query=" + encodeURIComponent(ex.yt);
}
