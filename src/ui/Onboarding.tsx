import React, { useMemo, useState } from "react";
import { store } from "../store/store";
import { dayStartHour, type Profile, type BodyStart, type Equip } from "../engine/types";
import { weekSchedule, SLOT_SHORT, planDay } from "../engine/plan";
import { dayTargets, base, goalMode } from "../engine/nutrition";
import { projection } from "../engine/progress";
import { plannedDeficit } from "../engine/model";
import { DAYS_SHORT, fmtShort, fmtHours } from "../lib/dates";
import { NumInput, TimeInput, n0, d1, useToday } from "./common";

export const DEFAULT_PROFILE: Profile = {
  v: 1, setupDone: false, sex: "h", age: 20, heightCm: 178, startWeightKg: 85,
  bodyStart: "ventre", goal: "auto", level: "debutant", injuries: [],
  clubDays: [1, 3], clubTime: "soir", flexDefault: "shadowCorde", wakeTime: "08:00", stepsBaseline: 5000,
  homeEquipment: ["elastiques", "barre_traction", "corde"],
  periods: [{ id: "noel", start: "2026-12-19", end: "2027-01-03", label: "Noël en famille", equipment: ["elastiques", "corde"] }],
  creatineLoading: true, kcalAdjust: 0,
};

const LEVELS: { id: Profile["level"]; label: string }[] = [
  { id: "debutant", label: "Débutant" },
  { id: "reprise", label: "Reprise après pause" },
  { id: "inter", label: "Intermédiaire" },
  { id: "avance", label: "Avancé" },
];
const JOINTS = ["épaules", "coudes", "poignets", "dos", "genoux"];
const HOME: { id: Equip; label: string }[] = [
  { id: "elastiques", label: "Élastiques" },
  { id: "barre_traction", label: "Barre de traction" },
  { id: "halteres", label: "Haltères" },
  { id: "corde", label: "Corde à sauter" },
  { id: "sac", label: "Sac de frappe" },
];
type Noel = "sans" | "salle" | "ici";

const BODY: { id: BodyStart; label: string }[] = [
  { id: "maigre", label: "Peu de gras, dur de prendre" },
  { id: "sec", label: "Assez sec, un peu de muscle" },
  { id: "ventre", label: "Un peu de ventre" },
  { id: "gras", label: "Pas mal de gras à perdre" },
];

const GOAL_TEXT = {
  seche: "Sèche : on fait fondre le gras en construisant du muscle. Débutant avec du gras à perdre, c'est ce qui change le plus ton physique en 9 semaines.",
  recompo: "Recomposition : calories proches de l'équilibre, on construit du muscle et on affine.",
  masse: "Prise de masse propre : léger surplus pour construire vite.",
};

export function Onboarding() {
  const s = store.state;
  const today = useToday(dayStartHour(s.profile));
  const [p, setP] = useState<Profile>({ ...DEFAULT_PROFILE, ...(s.profile ?? {}) });
  const [step, setStep] = useState(0);
  const [sexPicked, setSexPicked] = useState(!!s.profile?.setupDone);
  const set = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));
  const noelPeriod = p.periods.find((x) => x.id === "noel");
  const noel: Noel = !noelPeriod ? "ici" : noelPeriod.equipment.includes("salle") ? "salle" : "sans";
  const setNoel = (v: Noel) => {
    const others = p.periods.filter((x) => x.id !== "noel");
    if (v === "ici") set({ periods: others });
    else set({ periods: [...others, { id: "noel", start: "2026-12-19", end: "2027-01-03", label: "Noël en famille", equipment: v === "salle" ? ["salle", "elastiques", "corde"] : ["elastiques", "corde"] }] });
  };
  const valid0 = sexPicked && p.age >= 14 && p.age <= 80 && p.heightCm >= 130 && p.heightCm <= 230 && p.startWeightKg >= 35 && p.startWeightKg <= 250;

  const preview = useMemo(() => {
    if (!valid0) return null;
    const plan = planDay(today, p);
    const t = dayTargets(p, plan, p.startWeightKg);
    const b = base(p, p.startWeightKg);
    const pr = projection(p, (d) => plannedDeficit(p, d));
    return { t, b, pr };
  }, [p, today, valid0]);

  const finish = () => {
    store.setProfile(() => ({ ...p, setupDone: true }));
    store.updateDay(today, (d) => ({ ...d, weight: d.weight ?? p.startWeightKg }));
    location.hash = "jour";
    window.scrollTo(0, 0);
  };

  const sched = weekSchedule(p);

  return (
    <div className="screen">
      <div className="top">
        <span className="label">Du 30 novembre au 31 janvier</span>
        <h1 className="display" style={{ fontSize: "clamp(56px, 18vw, 92px)" }}>Camp<br />d'hiver</h1>
        <p className="muted">Neuf semaines comme un camp d'entraînement de boxeur : séances, assiette, pas, sommeil. Tout est calé sur toi, il te reste trois écrans à remplir.</p>
      </div>

      <div className="row small faint">
        {["Toi", "Ta semaine", "Ton plan"].map((t, i) => (
          <span key={t} className={i === step ? "red" : ""} style={{ fontWeight: i === step ? 700 : 500 }}>
            {i + 1}. {t}
          </span>
        ))}
      </div>

      {step === 0 && (
        <section className="sheet corner-red stack">
          <h2 className="h2">Toi</h2>
          <div className="field">
            <span>Sexe (pour le calcul des calories)</span>
            <div className="chips">
              <button type="button" className="chip" aria-pressed={sexPicked && p.sex === "h"} onClick={() => { set({ sex: "h" }); setSexPicked(true); }}>Homme</button>
              <button type="button" className="chip" aria-pressed={sexPicked && p.sex === "f"} onClick={() => { set({ sex: "f" }); setSexPicked(true); }}>Femme</button>
            </div>
          </div>
          <div className="grid3">
            <label className="field"><span>Âge</span><NumInput id="ob-age" label="Âge" digits={0} value={p.age} onCommit={(v) => v && set({ age: v })} /></label>
            <label className="field"><span>Taille (cm)</span><NumInput id="ob-h" label="Taille" digits={0} value={p.heightCm} onCommit={(v) => v && set({ heightCm: v })} /></label>
            <label className="field"><span>Poids (kg)</span><NumInput id="ob-w" label="Poids" value={p.startWeightKg} onCommit={(v) => v && set({ startWeightKg: v })} /></label>
          </div>
          <p className="tiny faint">Le poids de ce matin, à jeun, si tu peux. La balance de la salle ira aussi pour démarrer.</p>
          <div className="field">
            <span>Aujourd'hui, ton corps ressemble plutôt à</span>
            <div className="chips">
              {BODY.map((b) => (
                <button key={b.id} type="button" className="chip" aria-pressed={p.bodyStart === b.id} onClick={() => set({ bodyStart: b.id })}>{b.label}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <span>Niveau en muscu</span>
            <div className="chips">
              {LEVELS.map((l) => <button key={l.id} type="button" className="chip" aria-pressed={p.level === l.id} onClick={() => set({ level: l.id })}>{l.label}</button>)}
            </div>
          </div>
          <div className="field">
            <span>Articulations à ménager (les exercices en tiennent compte)</span>
            <div className="chips">
              {JOINTS.map((j) => (
                <button key={j} type="button" className="chip" aria-pressed={p.injuries.includes(j)} onClick={() => set({ injuries: p.injuries.includes(j) ? p.injuries.filter((x) => x !== j) : [...p.injuries, j] })}>{j}</button>
              ))}
            </div>
          </div>
          <label className="field">
            <span>Tour de taille au nombril (cm), facultatif</span>
            <NumInput id="ob-waist" label="Tour de taille" value={p.waistCm} placeholder="Avec un mètre ruban (2 €)" onCommit={(v) => set({ waistCm: v ?? undefined })} />
          </label>
          <p className="small muted">{GOAL_TEXT[goalMode(p)]}</p>
          <button className="btn btn-ink btn-block" type="button" disabled={!valid0} onClick={() => setStep(1)}>Continuer</button>
        </section>
      )}

      {step === 1 && (
        <section className="sheet corner-red stack">
          <h2 className="h2">Ta semaine</h2>
          <div className="field">
            <span>Jours de cours de boxe au club</span>
            <div className="chips">
              {DAYS_SHORT.map((d, i) => (
                <button key={d} type="button" className="chip day" aria-pressed={p.clubDays.includes(i)}
                  onClick={() => set({ clubDays: p.clubDays.includes(i) ? p.clubDays.filter((x) => x !== i) : [...p.clubDays, i].sort(), liftDays: undefined, flexDay: undefined })}>
                  {d.slice(0, 2)}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span>Les cours sont plutôt</span>
            <div className="chips">
              {(["matin", "midi", "soir"] as const).map((t) => (
                <button key={t} type="button" className="chip" aria-pressed={p.clubTime === t} onClick={() => set({ clubTime: t })}>{t === "matin" ? "Le matin" : t === "midi" ? "Le midi" : "Le soir"}</button>
              ))}
            </div>
          </div>
          <div>
            <span className="label">Ta semaine type</span>
            <div className="week-grid" style={{ marginTop: 6 }}>
              {sched.map((slot, i) => (
                <div key={i} className={`week-day ${slot === "club" ? "club" : slot === "A" || slot === "B" ? "lift" : slot === "rest" ? "rest" : ""}`}>
                  <b>{DAYS_SHORT[i].toUpperCase()}</b>
                  {SLOT_SHORT[slot]}
                </div>
              ))}
            </div>
            <p className="tiny faint" style={{ marginTop: 6 }}>La boxe reste ton sport principal. La séance libre : boxe en plus, carrure, cardio ou corde, au choix du jour. Tout se change dans Réglages.</p>
          </div>
          <div className="grid2">
            <label className="field"><span>Heure de lever visée</span><TimeInput id="ob-wake" label="Heure de lever" value={p.wakeTime} onCommit={(v) => v && set({ wakeTime: v })} /></label>
            <label className="field"><span>Pas par jour en ce moment</span><NumInput id="ob-steps" label="Pas par jour" digits={0} value={p.stepsBaseline} onCommit={(v) => v && set({ stepsBaseline: v })} /></label>
          </div>
          <p className="tiny faint">Les pas sont dans l'app Santé de l'iPhone (moyenne de la semaine). Le lever, garde le même tous les jours, week-end compris.</p>
          <div className="field">
            <span>Matériel chez toi</span>
            <div className="chips">
              {HOME.map((e) => (
                <button key={e.id} type="button" className="chip" aria-pressed={p.homeEquipment.includes(e.id)} onClick={() => set({ homeEquipment: p.homeEquipment.includes(e.id) ? p.homeEquipment.filter((x) => x !== e.id) : [...p.homeEquipment, e.id] })}>{e.label}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <span>Vacances de Noël (19 décembre → 3 janvier)</span>
            <div className="chips">
              {([["sans", "En famille, sans salle"], ["salle", "Avec une salle"], ["ici", "Je reste ici"]] as [Noel, string][]).map(([id, label]) => (
                <button key={id} type="button" className="chip" aria-pressed={noel === id} onClick={() => setNoel(id)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="grid2">
            <button className="btn" type="button" onClick={() => setStep(0)}>Retour</button>
            <button className="btn btn-ink" type="button" onClick={() => setStep(2)}>Voir mon plan</button>
          </div>
        </section>
      )}

      {step === 2 && preview && (
        <section className="stack">
          <div className="sheet corner-red stack">
            <h2 className="h2">Tes cibles de départ</h2>
            <div className="tiles">
              <div className="tile"><span className="label">Calories</span><span className="tile-val num">{n0(preview.t.kcal)}<small>kcal</small></span><span className="sub">Ta dépense : environ {n0(preview.b.tdee)}</span></div>
              <div className="tile"><span className="label">Protéines</span><span className="tile-val num">{preview.t.p}<small>g</small></span><span className="sub">À chaque repas</span></div>
              <div className="tile"><span className="label">Pas</span><span className="tile-val num">{n0(preview.t.steps)}</span><span className="sub">Puis +1 000 par semaine</span></div>
              <div className="tile"><span className="label">Au lit</span><span className="tile-val num">{fmtHours(preview.t.tib)}</span><span className="sub">{preview.t.bed} → {preview.t.wake}</span></div>
            </div>
            <p className="small muted">Le sommeil monte à 8 h en trois semaines. Les calories s'ajustent seules aux bilans du dimanche, selon ce que fait ta balance.</p>
          </div>
          <div className="sheet corner-blue stack">
            <h2 className="h2">Ce qui est réaliste au 31 janvier</h2>
            <p>
              Environ <b>{d1(preview.pr.low)} à {d1(preview.pr.high)} kg de gras en moins</b>, soit à peu près autant de centimètres de tour de taille. La balance descendra un peu moins vite : la créatine stocke environ 1 kg d'eau dans les muscles, et c'est ce qui les rend plus pleins.
            </p>
            <p className="small muted">
              En débutant, tu vas aussi prendre du muscle pendant la sèche : épaules, bras et dos vont se dessiner. Les abdos complètement visibles, ce sera sans doute pour la suite : la boxe et le camp t'y amènent. Les fêtes ({fmtShort("2026-12-24")}, {fmtShort("2026-12-25")}, {fmtShort("2026-12-31")}, {fmtShort("2027-01-01")}) sont déjà comptées.
            </p>
          </div>
          <div className="grid2">
            <button className="btn" type="button" onClick={() => setStep(1)}>Retour</button>
            <button className="btn btn-red" type="button" onClick={finish}>Commencer le camp</button>
          </div>
        </section>
      )}
    </div>
  );
}
