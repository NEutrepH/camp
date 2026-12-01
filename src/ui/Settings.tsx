import React, { useMemo, useState } from "react";
import { store, type StoreState } from "../store/store";
import { moduleOn, dayStartHour, type Profile, type Equip, type Goal, type BodyStart, type Period, type ModuleKey } from "../engine/types";
import { weekSchedule } from "../engine/plan";
import { base } from "../engine/nutrition";
import { dayModel } from "../engine/model";
import { reveilJour, reveilPayload, reveilURL, REVEIL_SHORTCUT, type ReveilJour } from "../engine/reveil";
import { FLEX_CHOICES, SESSIONS } from "../data/sessions";
import { DAYS_SHORT, fmtShort, START, END, addDays, appDate } from "../lib/dates";
import { Confirm, Icon, NumInput, TimeInput, copyText, go, n0, toast } from "./common";

const OPTIONS: { id: ModuleKey; label: string; desc: string }[] = [
  { id: "journal", label: "Journal d'aliments", desc: "Chercher un aliment (Ciqual, Open Food Facts) ou scanner un code-barres, en plus du plan à cocher." },
  { id: "recup", label: "Carte des muscles", desc: "Les muscles encore cramés, sur l'écran Séance et dans Progrès." },
  { id: "coachMuscu", label: "Coach muscu", desc: "Un message pour Claude avec tes dernières séances et ta fatigue, en bas de l'écran Séance." },
  { id: "boissons", label: "Boissons au cl près", desc: "Eau, café, soda sans ou avec sucre, bière : la quantité exacte, en plus des boutons +25 et +50 cl. Calories, caféine et alcool comptés." },
  { id: "jour5h", label: "Journée jusqu'à 5 h du matin", desc: "Entre minuit et 5 h, l'appli reste sur la veille : ce que tu notes compte pour la journée qui se termine. Coupée, la journée change à minuit." },
];

const EQUIP: { id: Equip; label: string }[] = [
  { id: "salle", label: "Salle" },
  { id: "club", label: "Club de boxe" },
  { id: "elastiques", label: "Élastiques" },
  { id: "barre_traction", label: "Barre de traction" },
  { id: "halteres", label: "Haltères" },
  { id: "corde", label: "Corde" },
  { id: "sac", label: "Sac de frappe" },
];



export function Settings({ s }: { s: StoreState }) {
  const p = s.profile!;
  const set = (patch: Partial<Profile>) => store.setProfile((q) => ({ ...q!, ...patch }));
  const [reset, setReset] = useState(false);
  const [adding, setAdding] = useState(false);
  const sched = weekSchedule(p);
  const lift = sched.map((x, i) => (x === "A" || x === "B" ? i : -1)).filter((i) => i >= 0);
  const flexDay = sched.indexOf("flex");
  const b = base(p, p.startWeightKg);

  return (
    <div className="screen">
      <header className="top">
        <button className="btn btn-s btn-ghost" type="button" style={{ alignSelf: "flex-start", paddingLeft: 0 }} onClick={() => go("jour")}><Icon name="back" size={16} /> Retour</button>
        <h1 className="h1">Réglages</h1>
      </header>

      <section className="sheet stack">
        <h2 className="h2">Toi</h2>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={p.sex === "h"} onClick={() => set({ sex: "h" })}>Homme</button>
          <button type="button" className="chip" aria-pressed={p.sex === "f"} onClick={() => set({ sex: "f" })}>Femme</button>
        </div>
        <div className="grid3">
          <label className="field"><span>Âge</span><NumInput id="st-age" label="Âge" digits={0} value={p.age} onCommit={(v) => v && set({ age: v })} /></label>
          <label className="field"><span>Taille (cm)</span><NumInput id="st-h" label="Taille" digits={0} value={p.heightCm} onCommit={(v) => v && set({ heightCm: v })} /></label>
          <label className="field"><span>Poids départ</span><NumInput id="st-w" label="Poids de départ" value={p.startWeightKg} onCommit={(v) => v && set({ startWeightKg: v })} /></label>
        </div>
        <div className="grid2">
          <label className="field"><span>Tour de taille départ (cm)</span><NumInput id="st-waist" label="Tour de taille" value={p.waistCm} onCommit={(v) => set({ waistCm: v ?? undefined })} /></label>
          <label className="field"><span>Tour de cou (cm)</span><NumInput id="st-neck" label="Tour de cou" value={p.neckCm} onCommit={(v) => set({ neckCm: v ?? undefined })} /></label>
        </div>
        <p className="tiny faint">Avec la taille et le cou, l'appli estime ton taux de gras (méthode de la marine américaine) et cale tes protéines dessus. Sinon, elle part de ta description.</p>
        <div className="field"><span>Point de départ</span>
          <div className="chips">
            {([["maigre", "Peu de gras"], ["sec", "Assez sec"], ["ventre", "Un peu de ventre"], ["gras", "Pas mal de gras"]] as [BodyStart, string][]).map(([id, l]) => (
              <button key={id} type="button" className="chip" aria-pressed={p.bodyStart === id} onClick={() => set({ bodyStart: id })}>{l}</button>
            ))}
          </div>
        </div>
        <div className="field"><span>Objectif</span>
          <div className="chips">
            {([["auto", "Selon mon départ"], ["seche", "Sèche"], ["recompo", "Recompo"], ["masse", "Masse"]] as [Goal, string][]).map(([id, l]) => (
              <button key={id} type="button" className="chip" aria-pressed={p.goal === id} onClick={() => set({ goal: id })}>{l}</button>
            ))}
          </div>
        </div>
      </section>

      <section className="sheet stack">
        <h2 className="h2">Ta semaine</h2>
        <div className="field"><span>Cours de boxe au club</span>
          <div className="chips">
            {DAYS_SHORT.map((d, i) => (
              <button key={d} type="button" className="chip day" aria-pressed={p.clubDays.includes(i)}
                onClick={() => set({ clubDays: p.clubDays.includes(i) ? p.clubDays.filter((x) => x !== i) : [...p.clubDays, i].sort(), liftDays: undefined, flexDay: undefined })}>
                {d.slice(0, 2)}
              </button>
            ))}
          </div>
        </div>
        <div className="field"><span>Heure des cours</span>
          <div className="chips">
            {(["matin", "midi", "soir"] as const).map((t) => <button key={t} type="button" className="chip" aria-pressed={p.clubTime === t} onClick={() => set({ clubTime: t })}>{t}</button>)}
          </div>
        </div>
        <div className="field"><span>Jours de muscu (deux)</span>
          <div className="chips">
            {DAYS_SHORT.map((d, i) => (
              <button key={d} type="button" className="chip day" disabled={p.clubDays.includes(i)} aria-pressed={lift.includes(i)} onClick={() => {
                const cur = lift.includes(i) ? lift.filter((x) => x !== i) : [...lift, i].slice(-2);
                set({ liftDays: cur.length === 2 ? cur.sort() : cur, flexDay: undefined });
              }}>{d.slice(0, 2)}</button>
            ))}
          </div>
        </div>
        <div className="field"><span>Séance libre</span>
          <div className="chips">
            {DAYS_SHORT.map((d, i) => (
              <button key={d} type="button" className="chip day" disabled={p.clubDays.includes(i) || lift.includes(i)} aria-pressed={flexDay === i} onClick={() => set({ flexDay: i })}>{d.slice(0, 2)}</button>
            ))}
            <button type="button" className="chip" aria-pressed={flexDay === -1} onClick={() => set({ flexDay: null })}>Aucune</button>
          </div>
        </div>
        <div className="field"><span>Séance libre par défaut</span>
          <div className="chips">
            {FLEX_CHOICES.filter((id) => SESSIONS[id] || id === "salleC").map((id) => (
              <button key={id} type="button" className="chip" aria-pressed={p.flexDefault === id} onClick={() => set({ flexDefault: id })}>{id === "salleC" ? "Carrure" : SESSIONS[id].short}</button>
            ))}
          </div>
        </div>
        <div className="grid2">
          <label className="field"><span>Heure de lever</span><TimeInput id="st-wake" label="Heure de lever" value={p.wakeTime} onCommit={(v) => v && set({ wakeTime: v })} /></label>
          <label className="field"><span>Pas de base</span><NumInput id="st-steps" label="Pas de base" digits={0} value={p.stepsBaseline} onCommit={(v) => v && set({ stepsBaseline: v })} /></label>
        </div>
        <div className="field"><span>Matériel chez toi</span>
          <div className="chips">
            {EQUIP.filter((e) => e.id !== "salle" && e.id !== "club").map((e) => (
              <button key={e.id} type="button" className="chip" aria-pressed={p.homeEquipment.includes(e.id)} onClick={() => set({ homeEquipment: p.homeEquipment.includes(e.id) ? p.homeEquipment.filter((x) => x !== e.id) : [...p.homeEquipment, e.id] })}>{e.label}</button>
            ))}
          </div>
        </div>
      </section>

      <section className="sheet stack">
        <div className="section-head">
          <h2 className="h2">Voyages et vacances</h2>
          <button className="btn btn-s" type="button" onClick={() => setAdding(true)}><Icon name="plus" size={16} /> Ajouter</button>
        </div>
        {(p.periods ?? []).length ? (
          <div className="list">
            {p.periods.map((x) => (
              <div key={x.id} className="list-row">
                <span className="grow">
                  <span className="h3">{x.label}</span>
                  <span className="tiny muted"> · {fmtShort(x.start)} → {fmtShort(x.end)} · {x.equipment.map((e) => EQUIP.find((q) => q.id === e)?.label ?? e).join(", ") || "rien"}</span>
                </span>
                <button className="icon-btn" type="button" aria-label={`Supprimer ${x.label}`} onClick={() => set({ periods: p.periods.filter((y) => y.id !== x.id) })}><Icon name="trash" size={16} /></button>
              </div>
            ))}
          </div>
        ) : <p className="small muted">Aucune. Tu peux aussi dire au coach « je pars à … du … au … ».</p>}
        {adding ? <PeriodForm onSave={(per) => { set({ periods: [...(p.periods ?? []), per].sort((a, c) => (a.start < c.start ? -1 : 1)) }); setAdding(false); }} onCancel={() => setAdding(false)} /> : null}
      </section>

      <section className="sheet stack">
        <h2 className="h2">Options</h2>
        <p className="small muted">En plus de la base (plan de repas à cocher, photo via Claude, écarts, séances, boxe, mur, bilans, coach), tu peux activer ou couper ces options. Les couper ne supprime rien.</p>
        <div className="list">
          {OPTIONS.map((o) => {
            const on = moduleOn(p, o.id);
            return (
              <button key={o.id} type="button" className="pick" aria-pressed={on} onClick={() => set({ modules: { ...(p.modules ?? {}), [o.id]: !on } })}>
                <span className="stack-s" style={{ gap: 2 }}>
                  <span className="h3">{o.label}</span>
                  <span className="tiny muted">{o.desc}</span>
                </span>
                <span className={`tag ${on ? "ink" : ""}`}>{on ? "Activée" : "Coupée"}</span>
              </button>
            );
          })}
        </div>
      </section>

      <ReveilSection s={s} />

      <section className="sheet stack">
        <h2 className="h2">Calories et compléments</h2>
        <p className="small muted">Dépense estimée : {n0(b.tdee)} kcal. Ajustement en cours : <b className="num">{p.kcalAdjust > 0 ? "+" : ""}{p.kcalAdjust} kcal</b> par jour (les bilans du dimanche le changent seuls).</p>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn btn-s" type="button" onClick={() => set({ kcalAdjust: Math.max(-500, (p.kcalAdjust || 0) - 50) })}>−50</button>
          <button className="btn btn-s" type="button" onClick={() => set({ kcalAdjust: Math.min(500, (p.kcalAdjust || 0) + 50) })}>+50</button>
          <button className="btn btn-s btn-ghost" type="button" onClick={() => set({ kcalAdjust: 0 })}>Remettre à 0</button>
        </div>
        <div className="field"><span>Créatine</span>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={p.creatineLoading} onClick={() => set({ creatineLoading: true })}>Charge les 5 premiers jours</button>
            <button type="button" className="chip" aria-pressed={!p.creatineLoading} onClick={() => set({ creatineLoading: false })}>5 g par jour direct</button>
          </div>
        </div>
        <label className="field"><span>Pause alcool jusqu'au</span>
          <input id="st-alc" type="date" className="input mono" value={p.alcoholPauseUntil ?? ""} min={START} max={END} onChange={(e) => set({ alcoholPauseUntil: e.target.value || undefined })} />
        </label>
        {p.alcoholPauseUntil ? (
          <button className="link small" type="button" style={{ alignSelf: "flex-start" }} onClick={() => set({ alcoholPauseUntil: undefined })}>Effacer la date</button>
        ) : null}
      </section>

      <section className="sheet stack">
        <h2 className="h2">Données</h2>
        <p className="small muted">
          {__TARGET__ === "pwa" ? "Tout reste sur ce téléphone, rien n'est envoyé. Fais une sauvegarde de temps en temps (avant de changer de téléphone, par exemple) : les photos de bilan n'y sont pas." : s.mode === "cloud" ? "Enregistrées dans ton compte Claude, visibles par toi seul." : s.mode === "readonly" ? "Lecture seule : cette appli enregistre pour son propriétaire." : s.mode === "connecting" ? "Connexion à la base…" : "Gardées sur cet appareil seulement."}
          {__TARGET__ !== "pwa" && s.pending ? ` ${s.pending} modification${s.pending > 1 ? "s" : ""} en attente d'envoi.` : ""}
        </p>
        <div className="row wrap">
          <button className="btn btn-s" type="button" onClick={async () => toast((await copyText(store.exportJSON())) ? "Données copiées" : "Copie impossible ici")}>Copier mes données (JSON)</button>
          {__TARGET__ === "pwa" ? (
            <>
              <button className="btn btn-s" type="button" onClick={() => {
                const blob = new Blob([store.exportJSON()], { type: "application/json" });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(blob);
                a.download = `camp-hiver-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 4000);
              }}>Télécharger une sauvegarde</button>
              <label className="btn btn-s">
                Restaurer
                <input type="file" accept="application/json,.json" className="sr" onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  toast(store.importJSON(await f.text()) ? "Sauvegarde restaurée" : "Fichier illisible");
                }} />
              </label>
            </>
          ) : null}
          <button className="btn btn-s" type="button" onClick={() => store.setProfile((q) => ({ ...q!, setupDone: false }))}>Refaire l'accueil</button>
          <button className="btn btn-s btn-ghost red" type="button" onClick={() => setReset(true)}>Tout effacer</button>
        </div>
      </section>
      <section className="stack-s">
        <span className="label">Sources</span>
        <p className="tiny muted">
          Aliments : table Ciqual 2025 de l'Anses (Licence Ouverte) et Open Food Facts (ODbL), interrogée directement depuis ton téléphone, sans compte. Le journal alimentaire s'inspire d'OpenNutriTracker, et le carnet de muscu et la carte de récupération du modèle de fatigue d'openGym ; leur code n'est pas repris.
        </p>
      </section>
      <p className="footer">Camp d'hiver · v. {__VERSION__}</p>
      {reset ? <Confirm text="Effacer tout le camp : profil, journées, séances, bilans et conversation ? C'est définitif." yes="Tout effacer" danger onYes={() => void store.resetAll()} onClose={() => setReset(false)} /> : null}
    </div>
  );
}

const REVEIL_KEY = "camp-hiver.reveil";

interface ReveilSent {
  at: number;
  jours: Record<string, ReveilJour>;
}

function readSent(): ReveilSent | null {
  try {
    const raw = localStorage.getItem(REVEIL_KEY);
    return raw ? (JSON.parse(raw) as ReveilSent) : null;
  } catch {
    return null;
  }
}

/** Raccourci iPhone « Camp réveil » : Camp lui envoie le programme jour par jour. */
function ReveilSection({ s }: { s: StoreState }) {
  const p = s.profile!;
  const today = appDate(new Date(), dayStartHour(p));
  const [sent, setSent] = useState<ReveilSent | null>(readSent);
  const jours = useMemo(() => {
    const out: Record<string, ReveilJour> = {};
    for (let d = today < START ? START : today; d <= END; d = addDays(d, 1)) {
      const m = dayModel(s, d);
      if (m) out[d] = reveilJour(m.plan, m.targets, p);
    }
    return out;
  }, [s, p, today]);
  const dates = Object.keys(jours);
  const upToDate = !!sent && dates.every((d) => JSON.stringify(sent.jours?.[d]) === JSON.stringify(jours[d]));
  const first = jours[dates[0]];

  const send = () => {
    const payload = reveilPayload(jours, today);
    const next: ReveilSent = { at: Date.now(), jours };
    try {
      localStorage.setItem(REVEIL_KEY, JSON.stringify(next));
    } catch {
      /* rien */
    }
    setSent(next);
    window.location.href = reveilURL(payload);
  };

  const when = sent ? new Date(sent.at) : null;
  return (
    <section className="sheet stack">
      <h2 className="h2">Raccourci du réveil</h2>
      <p className="small muted">Quand tu arrêtes ton réveil, le raccourci « {REVEIL_SHORTCUT} » t'affiche la séance du jour avec tes horaires du Calendrier (cours, boxe), et te la lit à voix haute en français. Une seule fois par matin : au premier réveil, pas aux suivants.</p>
      <ol className="ol small">
        <li>Installe « {REVEIL_SHORTCUT} » : touche <a href="raccourci/Camp%20matin.shortcut" target="_blank" rel="noopener">Installer le raccourci</a>, puis « Add Shortcut ». Si Safari le télécharge seulement : flèche de téléchargement en bas, touche le fichier.</li>
        <li>Touche « Envoyer mon programme ». À refaire si tu changes ta semaine ou un voyage.</li>
        <li>Lance « {REVEIL_SHORTCUT} » une fois à la main dans l'app Shortcuts et réponds oui à tout (dossier, notifications, Calendrier) : sinon ces questions bloqueraient le premier réveil.</li>
        <li>Dans Shortcuts &gt; Automation &gt; ton réveil (« When my alarm is stopped », « Any Alarm ») : action « Run Shortcut » avec « {REVEIL_SHORTCUT} », choisis « Run Immediately » et coupe « Notify When Run ». Il se lance alors sans rien te demander.</li>
      </ol>
      {first ? (
        <div className="stack-s">
          <span className="label">Ce qu'il affichera au prochain réveil</span>
          <p className="small"><b>{first.titre}</b> · {first.texte}</p>
        </div>
      ) : null}
      <button className="btn btn-ink" type="button" disabled={!dates.length} onClick={send}>Envoyer mon programme au raccourci</button>
      <p className={`tiny ${sent && !upToDate ? "warn" : "faint"}`}>
        {!dates.length
          ? "Le camp est terminé : plus rien à envoyer."
          : !sent || !when
            ? "Programme pas encore envoyé."
            : upToDate
              ? `Envoyé le ${when.getDate()}/${when.getMonth() + 1} à ${String(when.getHours()).padStart(2, "0")}:${String(when.getMinutes()).padStart(2, "0")} : à jour.`
              : "Ta semaine a changé depuis le dernier envoi : renvoie le programme."}
      </p>
    </section>
  );
}

export function PeriodForm({ onSave, onCancel }: { onSave: (p: Period) => void; onCancel: () => void }) {
  const [label, setLabel] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [eq, setEq] = useState<Equip[]>(["elastiques", "corde"]);
  const ok = label.trim() && start && end && end >= start;
  return (
    <div className="sheet stack-s">
      <input id="per-label" className="input" placeholder="Lieu (ex. Lyon, ski…)" value={label} onChange={(e) => setLabel(e.target.value)} />
      <div className="grid2">
        <label className="field"><span>Du</span><input id="per-start" type="date" className="input mono" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label className="field"><span>Au</span><input id="per-end" type="date" className="input mono" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
      </div>
      <div className="chips">
        {EQUIP.map((e) => <button key={e.id} type="button" className="chip" aria-pressed={eq.includes(e.id)} onClick={() => setEq(eq.includes(e.id) ? eq.filter((x) => x !== e.id) : [...eq, e.id])}>{e.label}</button>)}
      </div>
      <div className="grid2">
        <button className="btn btn-s" type="button" onClick={onCancel}>Annuler</button>
        <button className="btn btn-s btn-ink" type="button" disabled={!ok} onClick={() => onSave({ id: `p${Date.now().toString(36)}`, label: label.trim(), start, end, equipment: eq })}>Enregistrer</button>
      </div>
    </div>
  );
}
