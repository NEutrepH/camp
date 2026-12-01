// Le coach : une conversation avec Claude, qui voit les données de l'appli et peut
// les modifier à travers quelques outils.
import { addDays, fmtLong, fmtShort, fmtHours, sleepHours, DAYS_SHORT, START, END } from "../lib/dates";
import { store, type StoreState } from "../store/store";
import { dayModel, stats } from "../engine/model";
import { weekSchedule, SLOT_LABEL, campIndex, planDay } from "../engine/plan";
import { stimuli, fatigueAt, stateOf, STATE_LABEL } from "../engine/recovery";
import { MUSCLES } from "../data/muscles";
import { exercise } from "../data/exercises";
import { goalMode, lossRate } from "../engine/nutrition";
import { currentWeight } from "../engine/progress";
import { SESSIONS, FLEX_CHOICES } from "../data/sessions";
import { PACKING } from "../data/content";
import type { Equip, Period, DayDoc } from "../engine/types";
import { drinkDef, fmtCl, waterMl, cafMg } from "../engine/drinks";
import { getSample, sampleCaps, type SampleTool } from "./claude";

const EQUIP: Equip[] = ["salle", "elastiques", "barre_traction", "halteres", "corde", "sac", "club"];
const SESSION_IDS = ["A", "B", "express", "reposActif", ...FLEX_CHOICES, "maisonA", "maisonB", "shadowExpress", "expressMaison"];

function n0(x: number): string {
  return Math.round(x).toLocaleString("fr-FR");
}

function kg(x: number): string {
  return x.toFixed(1).replace(".", ",");
}

const LEVEL_FR: Record<string, string> = { debutant: "débutant", reprise: "reprise après une pause", inter: "intermédiaire", avance: "avancé" };
const BODY_FR: Record<string, string> = { maigre: "peu de gras, du mal à prendre", sec: "assez sec", ventre: "un peu de ventre", gras: "pas mal de gras à perdre" };
const GOAL_FR: Record<string, string> = { seche: "sèche", recompo: "recomposition", masse: "prise de masse" };
const EQUIP_FR: Record<string, string> = { salle: "salle", elastiques: "élastiques", barre_traction: "barre de traction", halteres: "haltères", corde: "corde à sauter", sac: "sac de frappe", club: "club de boxe" };

export function describeData(s: StoreState, today: string): string {
  const p = s.profile;
  if (!p) return "Profil pas encore rempli.";
  const m = dayModel(s, today);
  if (!m) return "";
  const sched = weekSchedule(p)
    .map((slot, i) => `${DAYS_SHORT[i].toLowerCase()} ${SLOT_LABEL[slot]}${slot === "club" ? ` (${p.clubTime})` : ""}`)
    .join(", ");
  const w = currentWeight(p, s.days, today);
  const lines: string[] = [];
  lines.push(
    `Profil : ${p.sex === "f" ? "femme" : "homme"}, ${p.age} ans, ${p.heightCm} cm, poids de départ ${kg(p.startWeightKg)} kg, tendance actuelle ${kg(w)} kg. Niveau muscu : ${LEVEL_FR[p.level] ?? p.level}. Point de départ : ${BODY_FR[p.bodyStart] ?? p.bodyStart}. Objectif retenu : ${GOAL_FR[goalMode(p)]} (${lossRate(p) > 0 ? "−" : "+"}${String(Math.abs(lossRate(p))).replace(".", ",")} % du poids par semaine). Articulations fragiles : ${p.injuries?.length ? p.injuries.join(", ") : "aucune"}. Matériel à la maison : ${p.homeEquipment?.map((e) => EQUIP_FR[e] ?? e).join(", ") || "rien"}.`,
  );
  lines.push(`Semaine type : ${sched}. Lever visé ${p.wakeTime}.`);
  if (p.notes?.length) lines.push(`Notes : ${p.notes.join(" ").slice(0, 600)}`);
  const t = m.targets;
  const done = m.day?.session?.done ? "faite" : "pas encore faite";
  lines.push(
    `Aujourd'hui, ${fmtLong(today)} (jour ${campIndex(today)} sur 63, semaine ${m.plan.week}, phase « ${m.plan.phase.name} ») : séance prévue « ${m.plan.session.name} » (${done})${m.plan.period ? `, période « ${m.plan.period.label} »` : ""}. Type de jour : ${t.label}. Cibles : ${n0(t.kcal)} kcal, ${t.p} g de protéines, ${t.c} g de glucides, ${t.f} g de lipides, ${n0(t.steps)} pas, ${n0(t.water)} ml d'eau, coucher ${t.bed} et lever ${t.wake} (${fmtHours(t.tib)} au lit), caféine avant ${t.cafCutoff}.`,
  );
  lines.push(`Déjà mangé aujourd'hui : ${n0(m.totals.kcal)} kcal, ${n0(m.totals.p)} g de protéines. Score du jour : ${m.score.total}/100.`);
  if (p.periods?.length) {
    lines.push(
      "Périodes hors de chez soi : " +
        p.periods.map((x) => `« ${x.label} » [${x.id}] du ${fmtShort(x.start)} au ${fmtShort(x.end)}, matériel : ${x.equipment.map((e) => EQUIP_FR[e] ?? e).join(", ") || "rien"}`).join(" ; ") + ".",
    );
  }
  if (p.alcoholPauseUntil && today <= p.alcoholPauseUntil) lines.push(`Pause alcool prévue jusqu'au ${fmtShort(p.alcoholPauseUntil)}.`);
  if (p.kcalAdjust) lines.push(`Ajustement des calories en cours : ${p.kcalAdjust > 0 ? "+" : ""}${p.kcalAdjust} kcal par jour.`);
  lines.push("Sept derniers jours :");
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i);
    if (d < START) continue;
    lines.push("- " + dayLine(s, d));
  }
  const st = stats(s, today);
  lines.push(
    `Moyennes 7 jours : sommeil ${st.sleep ? fmtHours(st.sleep) : "?"}, pas ${st.steps ? n0(st.steps) : "?"}, protéines ${st.protein ? n0(st.protein) + " g" : "?"}, séances ${st.sessionsDone}/${st.sessionsPlanned}, croix ${st.xs}/${st.days}.`,
  );
  const list = stimuli(s.days, (date, day) => planDay(date, p, day).sessionId, today);
  const f = fatigueAt(list, Date.now());
  const tired = MUSCLES.filter((m) => f[m.id] >= 0.25).sort((a, b) => f[b.id] - f[a.id]);
  lines.push(
    `Fatigue musculaire maintenant (0 = frais, 1 = cramé) : ${tired.length ? tired.map((m) => `${m.label.toLowerCase()} ${f[m.id].toFixed(2).replace(".", ",")} (${STATE_LABEL[stateOf(f[m.id])]})`).join(", ") : "tous les muscles sont prêts"}.`,
  );
  const last = Object.values(s.checkins).sort((a, b) => b.week - a.week)[0];
  if (last) lines.push(`Dernier bilan (semaine ${last.week}) : ${last.summary ?? last.reason ?? ""}`.trim());
  return lines.join("\n");
}

/** « boissons : eau 1,5 L, café 25 cl à 09:10, caféine 120 mg » */
export function drinksLine(day: DayDoc): string {
  const parts: string[] = [];
  const water = waterMl(day);
  if (water) parts.push(`eau ${fmtCl(water / 1000)} L`);
  for (const x of day.drinks ?? []) if (x.k !== "eau") parts.push(`${drinkDef(x.k).name.toLowerCase()} ${fmtCl(x.cl)} cl à ${x.t}`);
  const caf = cafMg(day);
  if (caf) parts.push(`caféine ${caf} mg`);
  return parts.length ? `boissons : ${parts.join(", ")}` : "";
}

function dayLine(s: StoreState, d: string): string {
  const m = dayModel(s, d);
  if (!m) return d;
  const day = m.day ?? {};
  const bits: string[] = [fmtShort(d)];
  if (day.weight) bits.push(`poids ${kg(day.weight)}`);
  if (day.steps) bits.push(`${n0(day.steps)} pas`);
  const h = sleepHours(day.sleep?.bed, day.sleep?.wake);
  if (h !== null) bits.push(`sommeil ${fmtHours(h)}${day.sleep?.q ? ` (qualité ${day.sleep.q}/5)` : ""}`);
  if (m.totals.logged) bits.push(`${n0(m.totals.kcal)} kcal, ${n0(m.totals.p)} g P`);
  const ses = day.session;
  bits.push(`${m.plan.session.short} ${ses?.done ? `faite${ses.rpe ? ` (effort ${ses.rpe}/10)` : ""}` : m.plan.session.kind === "repos" ? "" : "non faite"}`.trim());
  const a = m.totals.alcohol;
  if (a) bits.push(`${fmtCl(a)} verre${a >= 2 ? "s" : ""} d'alcool`);
  const drinks = drinksLine(day);
  if (drinks) bits.push(drinks);
  const notes = (day.notes ?? []).map((n) => `${n.type}: ${n.text}`).concat(ses?.note ? [`séance: ${ses.note}`] : []).concat(ses?.pain && ses.pain !== "aucune" ? [`douleur ${ses.pain}`] : []);
  if (notes.length) bits.push(`notes : « ${notes.join(" ; ").slice(0, 300)} »`);
  bits.push(`score ${m.score.total}`);
  return bits.join(" · ");
}

export const COACH_RULES = `Tu es le coach de « Camp d'hiver », l'appli de préparation physique de la personne qui te parle : 9 semaines, du lundi 30 novembre 2026 au dimanche 31 janvier 2027, pour avoir le meilleur physique possible le 31 janvier. La boxe en club est son sport principal, avec deux séances de muscu par semaine.

Comment répondre :
- En français, en tutoyant, comme un coach de boxe qui connaît la science : direct, chaleureux, concret. Sans formules creuses.
- Court : 2 à 6 phrases, ou une liste de 3 à 5 points. Des chiffres précis (grammes, minutes, séries, heures) plutôt que des généralités.
- Appuie-toi sur ses données ci-dessous. S'il manque une information indispensable, pose une seule question.
- Tu peux modifier l'appli avec tes outils. Utilise-les quand la personne le demande ou quand c'est clairement utile : voyage → definir_periode ; séance à adapter → changer_seance ; ressenti, douleur, fatigue, sommeil, motivation → noter_ressenti ; repas décrit → ajouter_aliment. Dis en une phrase ce que tu as changé. N'annonce jamais un changement si l'outil a renvoyé une erreur.
- Voyage : demande les dates et le matériel sur place s'ils manquent, crée la période, puis donne la liste de ce qu'il faut emporter, adaptée à la durée et au matériel.

Limites :
- Jamais en dessous de son métabolisme de base, pas de jeûne prolongé, pas de déshydratation ni de diurétiques, pas de produits dopants (SARMs, hormones, prohormones).
- Douleur vive, qui dure plus de quelques jours ou qui augmente : on arrête l'exercice qui fait mal et on consulte un médecin ou un kiné. Tu ne poses pas de diagnostic.
- Si des articulations fragiles sont indiquées dans ses données : prises neutres, machines et poulies, pas de développé militaire lourd ni de barre droite.

Liste de voyage de base : ${PACKING.always.join(", ")}. Si la place le permet : ${PACKING.ifRoom.join(", ")}.`;

export const HANDOFF_RULES = `Tu es mon coach pour « Camp d'hiver », mon programme de préparation physique de 9 semaines (du lundi 30 novembre 2026 au dimanche 31 janvier 2027) pour avoir le meilleur physique possible le 31 janvier. La boxe en club est mon sport principal, avec deux séances de muscu par semaine. Mes données sont plus bas.

Comment me répondre :
- En français, en me tutoyant, comme un coach de boxe qui connaît la science : direct, chaleureux, concret.
- Court : 2 à 6 phrases, ou une liste de 3 à 5 points, avec des chiffres précis (grammes, minutes, séries, heures).
- Tu ne peux pas modifier mon appli. Si un changement est utile, dis-moi exactement quoi faire et où : « Séance > Changer de séance », « Réglages > Voyages et vacances », « Réglages > Calories », « Assiette > Autre ».
- Si je pars en voyage : demande-moi les dates et le matériel sur place s'ils manquent, puis donne-moi la liste de ce que j'emporte et comment caler mes séances.

Limites : jamais en dessous de mon métabolisme de base, pas de jeûne prolongé, pas de déshydratation ni de diurétiques, pas de produits dopants (SARMs, hormones, prohormones). Douleur vive, qui dure plus de quelques jours ou qui augmente : on arrête l'exercice qui fait mal et je consulte un médecin ou un kiné, sans diagnostic de ta part. Si j'ai indiqué des articulations fragiles dans mes données : prises neutres, machines et poulies.`;

/** Le détail des dernières séances de muscu : exercices, charges et reps. */
export function trainingDetail(s: StoreState, today: string, n = 4): string {
  const out: string[] = [];
  for (let i = 0; i <= 28 && out.length < n; i++) {
    const d = addDays(today, -i);
    const sets = s.days[d]?.session?.sets;
    if (!sets || !Object.keys(sets).length) continue;
    const m = dayModel(s, d);
    const parts = Object.entries(sets)
      .map(([id, arr]) => {
        const done = arr.filter((x) => x.done && x.reps);
        if (!done.length) return "";
        return `${exercise(id).name} : ${done.map((x) => (x.kg ? `${String(x.kg).replace(".", ",")} kg × ${x.reps}` : `${x.reps} reps`)).join(", ")}`;
      })
      .filter(Boolean);
    if (parts.length) out.push(`- ${fmtShort(d)}, ${m?.plan.session.short ?? "séance"}${s.days[d]?.session?.rpe ? ` (effort ${s.days[d]!.session!.rpe}/10)` : ""} : ${parts.join(" ; ")}`);
  }
  return out.length ? `Mes dernières séances de muscu :\n${out.join("\n")}` : "Pas encore de séance de muscu notée.";
}

/** Le message complet à coller dans Claude : règles, données de l'appli, puis la question. */
export function handoffMessage(question: string, today: string, extra?: string): string {
  return `${HANDOFF_RULES}\n\nMes données au ${fmtLong(today)} :\n${describeData(store.state, today)}${extra ? `\n\n${extra}` : ""}\n\nMa question : ${question.trim()}`;
}

export const MEAL_PROMPT = `Estime les calories du repas sur ma photo (je suis en sèche et je suis mes calories). Repère chaque aliment et son poids probable (assiette d'environ 26 cm, couverts, main), compte l'huile et les sauces probables.
Réponds d'abord sur une seule ligne, exactement sous cette forme :
Total : 650 kcal, 45 g de protéines, 70 g de glucides, 20 g de lipides
Puis le détail aliment par aliment en quelques lignes, et une phrase sur ce qui fait le plus varier l'estimation.`;

export const MEAL_TEXT_PROMPT = `Estime les calories de ce que j'ai mangé (je suis en sèche et je suis mes calories). Prends des portions réalistes quand je ne donne pas la quantité, et compte l'huile et les sauces probables.
Réponds d'abord sur une seule ligne, exactement sous cette forme :
Total : 650 kcal, 45 g de protéines, 70 g de glucides, 20 g de lipides
Puis le détail en quelques lignes.
Ce que j'ai mangé : `;

/** Relit la ligne « Total » d'une réponse de Claude collée dans l'appli. */
export function parseTotals(text: string): { kcal?: number; p?: number; c?: number; f?: number } {
  const line = text.split(/\n/).find((l) => /kcal/i.test(l)) ?? text;
  const num = (re: RegExp) => {
    const m = line.match(re);
    return m ? Math.round(Number(m[1].replace(/\s/g, "").replace(",", "."))) : undefined;
  };
  return {
    kcal: num(/(\d[\d\s]*(?:[.,]\d+)?)\s*kcal/i),
    p: num(/(\d+(?:[.,]\d+)?)\s*g\s*(?:de\s*)?prot/i),
    c: num(/(\d+(?:[.,]\d+)?)\s*g\s*(?:de\s*)?gluc/i),
    f: num(/(\d+(?:[.,]\d+)?)\s*g\s*(?:de\s*)?lip/i),
  };
}

function str(x: unknown): string {
  return typeof x === "string" ? x.trim() : x === undefined || x === null ? "" : String(x);
}

function isoOk(d: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= "2026-11-01" && d <= "2027-12-31";
}

export function coachTools(today: string, onAction: (text: string) => void): SampleTool[] {
  return [
    {
      name: "noter_ressenti",
      description: "Enregistre un ressenti dans le journal du jour (séance, sommeil, énergie, douleur, faim, moral). Renvoie une confirmation.",
      inputSchema: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["seance", "sommeil", "energie", "douleur", "faim", "moral", "autre"] },
          texte: { type: "string", description: "Le ressenti en une phrase, avec ses mots." },
          note: { type: "number", description: "Note de 1 (très mal) à 5 (très bien), facultative." },
          date: { type: "string", description: "AAAA-MM-JJ, aujourd'hui par défaut." },
        },
        required: ["type", "texte"],
      },
      execute(input) {
        const date = isoOk(str(input.date)) ? str(input.date) : today;
        const text = str(input.texte).slice(0, 400);
        if (!text) throw new Error("texte vide");
        const rating = Number(input.note);
        store.updateDay(date, (d) => ({
          ...d,
          notes: [...(d.notes ?? []), { t: Date.now(), type: str(input.type) || "autre", text, rating: rating >= 1 && rating <= 5 ? rating : undefined }],
        }));
        onAction(`Ressenti noté (${fmtShort(date)})`);
        return `Noté au ${date}.`;
      },
    },
    {
      name: "definir_periode",
      description: "Crée ou remplace une période hors de chez soi (voyage, vacances). Sans « salle » dans le matériel, les séances de muscu passent en version maison et la boxe en shadow. Renvoie les séances prévues sur la période.",
      inputSchema: {
        type: "object",
        properties: {
          debut: { type: "string", description: "AAAA-MM-JJ" },
          fin: { type: "string", description: "AAAA-MM-JJ" },
          lieu: { type: "string", description: "Nom court, par exemple « Barcelone »." },
          materiel: { type: "array", items: { type: "string", enum: EQUIP }, description: "Ce qui sera disponible sur place." },
          id: { type: "string", description: "Identifiant d'une période existante à remplacer, facultatif." },
        },
        required: ["debut", "fin", "lieu", "materiel"],
      },
      execute(input) {
        const start = str(input.debut);
        const end = str(input.fin);
        if (!isoOk(start) || !isoOk(end) || end < start) throw new Error("dates invalides (format AAAA-MM-JJ, fin après début)");
        const equipment = (Array.isArray(input.materiel) ? input.materiel : []).map(str).filter((e): e is Equip => EQUIP.includes(e as Equip));
        const label = str(input.lieu).slice(0, 40) || "Voyage";
        const id = str(input.id) || `p${Date.now().toString(36)}`;
        const period: Period = { id, start, end, label, equipment };
        store.setProfile((p) => ({ ...p!, periods: [...(p!.periods ?? []).filter((x) => x.id !== id), period].sort((a, b) => (a.start < b.start ? -1 : 1)) }));
        onAction(`Période « ${label} » du ${fmtShort(start)} au ${fmtShort(end)}`);
        const s = store.state;
        const out: string[] = [];
        for (let d = start; d <= end && out.length < 21; d = addDays(d, 1)) {
          const m = dayModel(s, d);
          if (m) out.push(`${d} : ${m.plan.session.name}`);
        }
        return out.join("\n");
      },
    },
    {
      name: "supprimer_periode",
      description: "Supprime une période hors de chez soi par son identifiant (entre crochets dans les données).",
      inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
      execute(input) {
        const id = str(input.id);
        const p = store.state.profile;
        const found = p?.periods?.find((x) => x.id === id);
        if (!found) throw new Error("période introuvable");
        store.setProfile((q) => ({ ...q!, periods: (q!.periods ?? []).filter((x) => x.id !== id) }));
        onAction(`Période « ${found.label} » supprimée`);
        return "Supprimée.";
      },
    },
    {
      name: "changer_seance",
      description: `Remplace la séance d'un jour. Valeurs possibles : ${SESSION_IDS.map((id) => (SESSIONS[id] ? `${id} (${SESSIONS[id].name})` : id)).join(", ")}. « A » et « B » = muscu du plan, « express » = muscu courte, « plan » = revenir au plan.`,
      inputSchema: {
        type: "object",
        properties: { date: { type: "string", description: "AAAA-MM-JJ" }, seance: { type: "string" } },
        required: ["date", "seance"],
      },
      execute(input) {
        const date = isoOk(str(input.date)) ? str(input.date) : today;
        const id = str(input.seance);
        if (id !== "plan" && !SESSION_IDS.includes(id) && !SESSIONS[id]) throw new Error("séance inconnue");
        store.updateDay(date, (d) => ({ ...d, session: { ...(d.session ?? {}), override: id === "plan" ? undefined : id } }));
        const m = dayModel(store.state, date);
        onAction(`Séance du ${fmtShort(date)} : ${m?.plan.session.name ?? id}`);
        return `Séance du ${date} : ${m?.plan.session.name ?? id}.`;
      },
    },
    {
      name: "ajouter_aliment",
      description: "Ajoute un aliment ou un repas estimé au journal du jour (compte dans les calories). Renvoie le total du jour.",
      inputSchema: {
        type: "object",
        properties: {
          nom: { type: "string" },
          kcal: { type: "number" },
          proteines: { type: "number" },
          glucides: { type: "number" },
          lipides: { type: "number" },
          date: { type: "string", description: "AAAA-MM-JJ, aujourd'hui par défaut." },
        },
        required: ["nom", "kcal", "proteines"],
      },
      execute(input) {
        const date = isoOk(str(input.date)) ? str(input.date) : today;
        const kcal = Number(input.kcal);
        const p = Number(input.proteines);
        if (!(kcal > 0 && kcal < 5000) || !(p >= 0 && p < 300)) throw new Error("valeurs hors limites");
        const name = str(input.nom).slice(0, 80) || "Repas";
        store.updateDay(date, (d) => ({
          ...d,
          extras: [...(d.extras ?? []), {
            id: `c${Date.now().toString(36)}`, name, kcal: Math.round(kcal), p: Math.round(p),
            c: Number(input.glucides) || undefined, f: Number(input.lipides) || undefined, src: "coach",
          }],
        }));
        const m = dayModel(store.state, date);
        onAction(`Ajouté : ${name} (${Math.round(kcal)} kcal)`);
        return `Total du ${date} : ${Math.round(m?.totals.kcal ?? 0)} kcal sur ${m?.targets.kcal}, ${Math.round(m?.totals.p ?? 0)} g de protéines sur ${m?.targets.p}.`;
      },
    },
    {
      name: "ajuster_calories",
      description: "Change l'ajustement quotidien des calories, entre −300 et +300 kcal par appel (total borné à ±500). À utiliser seulement si les données le justifient ou si la personne le demande.",
      inputSchema: {
        type: "object",
        properties: { delta: { type: "number" }, raison: { type: "string" } },
        required: ["delta", "raison"],
      },
      execute(input) {
        const delta = Math.max(-300, Math.min(300, Math.round(Number(input.delta) / 10) * 10));
        if (!delta) throw new Error("delta nul");
        let total = 0;
        store.setProfile((p) => {
          total = Math.max(-500, Math.min(500, (p!.kcalAdjust || 0) + delta));
          return { ...p!, kcalAdjust: total };
        });
        onAction(`Calories : ${delta > 0 ? "+" : ""}${delta} kcal par jour`);
        return `Ajustement total : ${total} kcal par jour.`;
      },
    },
    {
      name: "voir_historique",
      description: "Renvoie le résumé des jours passés du camp (une ligne par jour), quand les sept derniers jours ne suffisent pas.",
      inputSchema: { type: "object", properties: { jours: { type: "number", description: "Nombre de jours, 63 au maximum." } } },
      execute(input) {
        const n = Math.max(1, Math.min(63, Number(input.jours) || 14));
        const s = store.state;
        const out: string[] = [];
        for (let i = n - 1; i >= 0; i--) {
          const d = addDays(today, -i);
          if (d < START || d > END) continue;
          out.push(dayLine(s, d));
        }
        return out.join("\n") || "Aucun jour.";
      },
    },
  ];
}

export interface CoachReply {
  text: string;
  actions: string[];
}

export async function askCoach(
  history: { role: "user" | "assistant"; content: string }[],
  today: string,
  opts: { onText?: (t: string) => void; signal?: AbortSignal },
): Promise<CoachReply> {
  const sample = await getSample();
  if (!sample) throw { code: "sampling_disabled" };
  const caps = await sampleCaps();
  const actions: string[] = [];
  const context = `${COACH_RULES}\n\nDonnées de l'appli au ${fmtLong(today)} :\n${describeData(store.state, today)}`;
  const turns = history.slice(-16);
  while (turns.length && turns[0].role !== "user") turns.shift();
  const input = [{ role: "user" as const, content: context }, ...turns];
  const res = await sample(input, {
    modelTier: "default",
    effort: "low",
    cache: false,
    signal: opts.signal,
    onText: ({ text }) => opts.onText?.(text),
    tools: caps.tools ? coachTools(today, (a) => actions.push(a)) : undefined,
  });
  return { text: res.text, actions };
}

export async function weekSummary(today: string, week: number, extra: string): Promise<string> {
  const sample = await getSample();
  if (!sample) return "";
  const prompt = `${COACH_RULES}\n\nFais le bilan de la semaine ${week} du camp en trois points courts : ce qui a marché, ce qui coince, la priorité de la semaine prochaine. 70 mots au total au maximum, pas de titre, pas de formule d'introduction.\n\nDonnées :\n${describeData(store.state, today)}\n${extra}`;
  const res = await sample(prompt, { modelTier: "default", effort: "low", cache: false });
  return res.text.trim();
}
