import React from "react";
import type { StoreState } from "../store/store";
import { weekSchedule, SLOT_SHORT, phaseOf } from "../engine/plan";
import { base, goalMode, lossRate } from "../engine/nutrition";
import { projection, fmtPct } from "../engine/progress";
import { plannedDeficit, dayModel } from "../engine/model";
import { PHASES, SUPPLEMENTS, NOT_WORTH_IT, SLEEP_TIPS, SLEEP_WHY, FEAST_RULES, ALCOHOL_RULES, PACKING } from "../data/content";
import { DAYS_SHORT, fmtShort } from "../lib/dates";
import { Icon, go, n0, d1 } from "./common";

export function PlanView({ s, today }: { s: StoreState; today: string }) {
  const p = s.profile!;
  const b = base(p, p.startWeightKg);
  const pr = projection(p, (d) => plannedDeficit(p, d));
  const sched = weekSchedule(p);
  const cur = phaseOf(today);
  const m = dayModel(s, today);
  const caf = Math.round((3 * p.startWeightKg) / 10) * 10;

  return (
    <div className="screen">
      <header className="top">
        <button className="btn btn-s btn-ghost" type="button" style={{ alignSelf: "flex-start", paddingLeft: 0 }} onClick={() => go("jour")}><Icon name="back" size={16} /> Retour</button>
        <span className="label">Le programme</span>
        <h1 className="h1">9 semaines, 5 phases</h1>
        <p className="muted">{goalMode(p) === "seche" ? `Sèche à ${fmtPct(lossRate(p))} du poids par semaine, protéines hautes, muscu deux fois par semaine et la boxe en sport principal.` : "Programme calé sur ton point de départ."} Rien n'est figé : les calories s'ajustent chaque dimanche selon ta balance.</p>
      </header>

      <section className="sheet stack-s">
        <span className="label">Les phases</span>
        <div className="timeline">
          {PHASES.map((ph) => (
            <div key={ph.id} className={`tl-row ${ph.id === cur.id ? "now" : ""}`}>
              <span className="tl-date">{fmtShort(ph.from)}<br />→ {fmtShort(ph.to)}</span>
              <div className="stack-s" style={{ gap: 2 }}>
                <span className="h3">{ph.name}{ph.id === cur.id ? " · en cours" : ""}</span>
                <span className="small muted">{ph.text}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="sheet stack-s">
        <span className="label">Ta semaine type</span>
        <div className="week-grid">
          {sched.map((slot, i) => (
            <div key={i} className={`week-day ${slot === "club" ? "club" : slot === "A" || slot === "B" ? "lift" : slot === "rest" ? "rest" : ""}`}>
              <b>{DAYS_SHORT[i].toUpperCase()}</b>
              {SLOT_SHORT[slot]}
            </div>
          ))}
        </div>
        <p className="small muted">Muscu A et B : tout le corps, deux fois par semaine chaque muscle, le minimum qui fait vraiment grossir les muscles d'un débutant. Séance libre : boxe en plus, « Carrure » (épaules, dos, bras), corde, cardio ou course. Repos : mobilité des épaules et tes pas.</p>
      </section>

      <section className="sheet corner-red stack-s">
        <span className="label red">Muscu</span>
        <ul className="ol small">
          <li><b>Double progression.</b> Une fourchette, par exemple 8-12 reps. Quand toutes tes séries atteignent 12, la charge monte la fois suivante. L'appli te le dit à chaque exercice.</li>
          <li><b>RIR</b> = reps gardées en réserve. RIR 2 : tu t'arrêtes quand tu pourrais encore en faire deux, propres.</li>
          <li><b>Articulations.</b> Prises neutres, machines et poulies, banc incliné à 30° maximum, pas de développé militaire ni de barre droite. Si un exercice fait mal, « Remplacer ».</li>
          <li><b>La carrure.</b> Élévations latérales à chaque séance, haut des pecs, dos large : c'est ce qui donne l'air « gros » en t-shirt.</li>
          <li><b>Après les fêtes</b>, nouveaux exercices (bloc 2) pour relancer la progression et casser la routine.</li>
        </ul>
      </section>

      <section className="sheet corner-red stack-s">
        <span className="label red">Boxe et cardio</span>
        <ul className="ol small">
          <li>Le club reste ton sport principal. Avant chaque cours : 5 min d'épaules (rotations externes, pull-aparts).</li>
          <li>Bandes de 4,5 m et gants de 14-16 oz. En shadow, ne tends jamais le bras à fond.</li>
          <li>Les pas font le gros de la dépense : de {n0(m?.targets.steps ?? 8000)} aujourd'hui jusqu'à 11 000 en janvier.</li>
          <li>Fractionné une fois par semaine au maximum, jamais la veille des jambes.</li>
        </ul>
      </section>

      <section className="sheet stack-s">
        <span className="label">Assiette</span>
        <ul className="ol small">
          <li>Ta dépense estimée : environ <b>{n0(b.tdee)} kcal</b> par jour. Ton déficit : environ <b>{n0(b.deficit)} kcal</b>, soit {d1((b.deficit * 7) / 7700)} kg de gras par semaine.</li>
          <li>Protéines : <b>{b.protein} g</b> par jour, réparties sur 4 repas. C'est le chiffre qui protège ton muscle.</li>
          <li>Jours d'entraînement un peu plus hauts en glucides, jours de repos un peu plus bas.</li>
          <li>Le plan propose un repas différent chaque jour, aux quantités calculées pour toi (poids crus, à la balance de cuisine). Tu changes quand tu veux, ou tu prends en photo ce que tu manges.</li>
          <li>Du 19 décembre au 3 janvier : déficit plus léger. Les 24, 25, 31 décembre et 1er janvier : à l'équilibre.</li>
          <li>Les 29 et 30 janvier : recharge en glucides pour remplir les muscles avant le 31.</li>
        </ul>
      </section>

      <section className="sheet corner-blue stack-s">
        <span className="label blue">Sommeil</span>
        <p className="small">Tu dors moins de 6 h : c'est ton plus gros levier. Le plan remonte ton temps au lit de 7 h à 8 h en trois semaines, avec la même heure de lever tous les jours.</p>
        <p className="small muted">{SLEEP_WHY}</p>
        <ul className="ol small">{SLEEP_TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>

      <section className="sheet stack-s">
        <span className="label">Compléments</span>
        <div className="list">
          {SUPPLEMENTS.map((sp) => (
            <div key={sp.id} className="list-row" style={{ alignItems: "flex-start" }}>
              <div className="grow stack-s" style={{ gap: 3 }}>
                <span className="h3">{sp.name} <span className={`tag ${sp.evidence === "Solide" ? "ink" : ""}`} style={{ marginLeft: 4 }}>Preuves : {sp.evidence.toLowerCase()}</span></span>
                <span className="small"><b className="mono">{sp.id === "cafeine" ? `${caf} mg` : sp.dose}</b> · {sp.when}</span>
                <span className="small muted">{sp.why}</span>
              </div>
            </div>
          ))}
        </div>
        {p.creatineLoading ? <p className="small">Créatine : phase de charge les 5 premiers jours (20 g par jour en 4 prises de 5 g), puis 5 g par jour. Ça sature les muscles en une semaine au lieu d'un mois.</p> : null}
        <span className="label" style={{ marginTop: 6 }}>À ne pas acheter</span>
        <ul className="ol small">{NOT_WORTH_IT.map((x) => <li key={x.name}><b>{x.name}</b> : {x.why}</li>)}</ul>
      </section>

      <section className="sheet corner-blue stack-s">
        <span className="label blue">Fêtes et soirées</span>
        <ul className="ol small">{FEAST_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
        <div className="divider" />
        <ul className="ol small">{ALCOHOL_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      </section>

      <section className="sheet stack-s">
        <span className="label">En voyage</span>
        <p className="small muted">Dis au coach où et quand tu pars : il cale tes séances sur le matériel disponible. À emporter :</p>
        <ul className="ol small">{PACKING.always.map((x) => <li key={x}>{x}</li>)}</ul>
        <span className="small muted">Si la place le permet :</span>
        <ul className="ol small">{PACKING.ifRoom.map((x) => <li key={x}>{x}</li>)}</ul>
        <span className="small muted">Sur place :</span>
        <ul className="ol small">{PACKING.onSite.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section className="sheet corner-ink stack-s">
        <span className="label">Ce qui est réaliste au 31 janvier</span>
        <p>Environ <b>{d1(pr.low)} à {d1(pr.high)} kg de gras en moins</b>, et du muscle en plus aux épaules, aux bras et au dos.</p>
        <p className="small muted">La balance descendra un peu moins vite : la créatine garde environ 1 kg d'eau dans les muscles. Le tour de taille et les photos diront la vérité. Fin janvier n'est pas une fin : à ce rythme, février et mars font la suite.</p>
      </section>
    </div>
  );
}
