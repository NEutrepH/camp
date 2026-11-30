// Coach de la web app : l'appli prépare le message (tes données + ta question),
// tu le colles dans l'app Claude. Gratuit, rien à configurer.
import React, { useState } from "react";
import { store, type StoreState } from "../store/store";
import { handoffMessage } from "../claude/coach";
import { PACKING } from "../data/content";
import { fmtShort } from "../lib/dates";
import { Icon, copyText, toast } from "./common";
import { PeriodForm } from "./Settings";

const QUICK = [
  { label: "Je pars en voyage", text: "Je pars en voyage du … au … à … . Sur place j'aurai : … Qu'est-ce que j'emporte et comment je cale mes séances ?" },
  { label: "J'ai mal dormi", text: "J'ai mal dormi cette nuit. Comment j'adapte ma journée ?" },
  { label: "Séance trop dure", text: "Ma dernière séance était trop dure : " },
  { label: "Une douleur", text: "J'ai une gêne à … quand je fais … ." },
  { label: "Au resto, je prends quoi ?", text: "Je suis au resto (…). Qu'est-ce que je prends pour rester dans mes calories ?" },
  { label: "Pas motivé", text: "Je n'ai aucune motivation aujourd'hui, aide-moi à faire le minimum utile." },
  { label: "Le point sur ma semaine", text: "Fais le point sur ma semaine : qu'est-ce que je dois corriger en priorité ?" },
];

const FEEL = [
  { id: "seance", label: "Séance" },
  { id: "sommeil", label: "Sommeil" },
  { id: "energie", label: "Énergie" },
  { id: "douleur", label: "Douleur" },
  { id: "faim", label: "Faim" },
  { id: "moral", label: "Moral" },
];

export const CLAUDE_NEW = "https://claude.ai/new";

export function CoachHandoff({ s, today }: { s: StoreState; today: string }) {
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState<"no" | "ok" | "fail">("no");
  const [show, setShow] = useState(false);
  const [feelType, setFeelType] = useState("seance");
  const [feel, setFeel] = useState("");
  const [trip, setTrip] = useState(false);
  const notes = s.days[today]?.notes ?? [];
  const periods = (s.profile?.periods ?? []).filter((p) => p.end >= today);
  const message = handoffMessage(q || "(écris ta question ici)", today);

  const copy = async () => {
    if (!q.trim()) {
      toast("Écris d'abord ta question");
      return;
    }
    const ok = await copyText(handoffMessage(q, today));
    setCopied(ok ? "ok" : "fail");
    if (!ok) setShow(true);
  };

  return (
    <div className="screen">
      <header className="top">
        <span className="label">Avec l'app Claude</span>
        <h1 className="h1">Coach</h1>
        <p className="muted">Pose ta question : l'appli prépare un message avec tes 7 derniers jours (poids, sommeil, pas, repas, séances, ressentis). Tu le colles dans Claude et tu as une réponse calée sur toi.</p>
      </header>

      <section className="sheet corner-red stack">
        <h2 className="h2">Ta question</h2>
        <div className="chips">
          {QUICK.map((x) => (
            <button key={x.label} type="button" className="chip" onClick={() => { setQ(x.text); setCopied("no"); }}>{x.label}</button>
          ))}
        </div>
        <textarea id="handoff-q" className="textarea" value={q} placeholder="Ex. : je n'ai pas faim le soir après la boxe, je fais comment pour mes protéines ?" onChange={(e) => { setQ(e.target.value); setCopied("no"); }} />
        {copied === "ok" ? (
          <div className="stack-s">
            <a className="btn btn-red btn-block" href={CLAUDE_NEW} target="_blank" rel="noopener noreferrer">Ouvrir Claude <Icon name="link" size={18} /></a>
            <p className="small muted">Dans Claude : appui long dans le champ de message, « Coller », puis envoie.</p>
            <button className="link small" type="button" style={{ alignSelf: "flex-start" }} onClick={() => void copy()}>Recopier</button>
          </div>
        ) : (
          <button className="btn btn-ink btn-block" type="button" onClick={() => void copy()}>Copier le message pour Claude</button>
        )}
        {copied === "fail" ? <p className="banner warn">La copie automatique n'a pas marché : sélectionne le texte ci-dessous et copie-le à la main.</p> : null}
        <button className="link small" type="button" style={{ alignSelf: "flex-start" }} onClick={() => setShow(!show)}>{show ? "Masquer le message" : "Voir le message préparé"}</button>
        {show ? <textarea id="handoff-msg" className="textarea mono" readOnly value={message} style={{ minHeight: 220, fontSize: 12 }} onFocus={(e) => e.target.select()} /> : null}
      </section>

      <section className="sheet stack">
        <h2 className="h2">Ressenti du jour</h2>
        <p className="small muted">Note ce que tu ressens : c'est inclus dans le message au coach, et ça reste dans ton journal.</p>
        <div className="chips">
          {FEEL.map((f) => <button key={f.id} type="button" className="chip" aria-pressed={feelType === f.id} onClick={() => setFeelType(f.id)}>{f.label}</button>)}
        </div>
        <div className="row">
          <input id="feel-text" className="input grow" placeholder="Ex. : jambes lourdes, épaule droite qui tire" value={feel} onChange={(e) => setFeel(e.target.value)} />
          <button className="btn btn-ink" type="button" disabled={!feel.trim()} onClick={() => {
            const text = feel.trim().slice(0, 400);
            store.updateDay(today, (d) => ({ ...d, notes: [...(d.notes ?? []), { t: Date.now(), type: feelType, text }] }));
            setFeel("");
            toast("Noté");
          }}>Noter</button>
        </div>
        {notes.length ? (
          <div className="list">
            {notes.map((n) => (
              <div key={n.t} className="list-row">
                <span className="tag">{FEEL.find((f) => f.id === n.type)?.label ?? n.type}</span>
                <span className="grow small">{n.text}</span>
                <button className="icon-btn" type="button" aria-label="Supprimer la note" onClick={() => store.updateDay(today, (d) => ({ ...d, notes: (d.notes ?? []).filter((x) => x.t !== n.t) }))}><Icon name="trash" size={16} /></button>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <section className="sheet corner-blue stack">
        <div className="section-head">
          <h2 className="h2">Je pars en voyage</h2>
          {!trip ? <button className="btn btn-s" type="button" onClick={() => setTrip(true)}><Icon name="plus" size={16} /> Ajouter</button> : null}
        </div>
        <p className="small muted">Indique les dates et ce que tu auras sur place : sans salle, tes séances passent en version élastiques et poids du corps, la boxe en shadow, et le déficit s'allège.</p>
        {trip ? (
          <PeriodForm onCancel={() => setTrip(false)} onSave={(per) => {
            store.setProfile((p) => ({ ...p!, periods: [...(p!.periods ?? []), per].sort((a, b) => (a.start < b.start ? -1 : 1)) }));
            setTrip(false);
            toast(`${per.label} ajouté`);
          }} />
        ) : null}
        {periods.length ? (
          <div className="list">
            {periods.map((p) => (
              <div key={p.id} className="list-row">
                <span className="grow small"><b>{p.label}</b> · {fmtShort(p.start)} → {fmtShort(p.end)}</span>
                <span className="tiny muted">{p.equipment.includes("salle") ? "avec salle" : "sans salle"}</span>
              </div>
            ))}
          </div>
        ) : null}
        <details>
          <summary className="row between"><span className="h3">Ce que tu emportes</span><span className="chev"><Icon name="chev" size={16} /></span></summary>
          <div className="stack-s" style={{ marginTop: 8 }}>
            <ul className="ol small">{PACKING.always.map((x) => <li key={x}>{x}</li>)}</ul>
            <span className="small muted">Si la place le permet :</span>
            <ul className="ol small">{PACKING.ifRoom.map((x) => <li key={x}>{x}</li>)}</ul>
            <span className="small muted">Sur place :</span>
            <ul className="ol small">{PACKING.onSite.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </details>
      </section>
    </div>
  );
}
