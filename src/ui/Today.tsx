import React, { useState } from "react";
import { store, type StoreState } from "../store/store";
import { dayModel, validated, campProgress } from "../engine/model";
import { streak } from "../engine/score";
import { weekStart, campIndex } from "../engine/plan";
import { recordsBetween } from "../engine/training";
import { CHALLENGES, SUPPLEMENTS, DAILY_TIPS, FEAST_RULES, ALCOHOL_RULES } from "../data/content";
import { FLEX_CHOICES, SESSIONS } from "../data/sessions";
import { resolveSession } from "../engine/plan";
import { START, END, addDays, fmtLong, fmtShort, sleepHours, fmtHours, hm, appDate, localISO } from "../lib/dates";
import { Check, Icon, Meter, Modal, NumInput, TimeInput, go, n0, d1, toast } from "./common";
import { waterMl, cafMg, hadSugaryDrink } from "../engine/drinks";
import { moduleOn, dayStartHour } from "../engine/types";
import { DrinkModal } from "./Drinks";

export function Today({ s, today }: { s: StoreState; today: string }) {
  const m = dayModel(s, today);
  const [edit, setEdit] = useState<null | "poids" | "pas" | "sommeil" | "supp" | "boisson">(null);
  if (!m || !s.profile) return null;
  const p = s.profile;
  const day = m.day ?? {};
  const { left } = campProgress(today);
  const before = today < START;
  const after = today > END;
  const st = streak(today, (d) => validated(s, d), START);
  const t = m.targets;
  const ses = m.plan.session;
  const done = !!day.session?.done;
  const h = sleepHours(day.sleep?.bed, day.sleep?.wake);
  const loading = p.creatineLoading && campIndex(today) >= 1 && campIndex(today) <= 5;
  const tip = DAILY_TIPS[((m.plan.index % DAILY_TIPS.length) + DAILY_TIPS.length) % DAILY_TIPS.length];
  const caf = cafMg(day);
  const water = waterMl(day);
  const update = (fn: Parameters<typeof store.updateDay>[1]) => store.updateDay(today, fn);
  // Entre minuit et 5 h (option « jour5h ») : on est encore sur la journée d'hier.
  const now = new Date();
  const lateNight = today !== localISO(now) && today === appDate(now, dayStartHour(p));

  return (
    <div className="screen">
      <header className="top">
        <div className="top-row">
          <div className="display countdown num" aria-label={after ? "Camp terminé" : `J moins ${left}`}>
            {after ? "Fini" : left === 0 ? <span className="j">Jour J</span> : <><span className="j">J</span>-{left}</>}
          </div>
          <div className="top-links">
            <button className="icon-btn" type="button" aria-label="Le programme" onClick={() => go("plan")}><Icon name="plan" /></button>
            <button className="icon-btn" type="button" aria-label="Réglages" onClick={() => go("reglages")}><Icon name="reglages" /></button>
          </div>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <span className="h2">{fmtLong(today)}</span>
          {!before && !after ? <span className="tag">Semaine {m.plan.week} · {m.plan.phase.name}</span> : null}
        </div>
        {lateNight ? <p className="small muted">Après minuit, ta journée continue jusqu'à 5 h : ce que tu notes compte encore pour le {fmtLong(today).toLowerCase()}.</p> : null}
      </header>

      <Banners s={s} />
      {m.plan.period ? (
        <p className="banner">{m.plan.period.label} jusqu'au {fmtShort(m.plan.period.end)} : séances en version {m.plan.atHome ? "maison" : "adaptée"}, déficit plus léger.</p>
      ) : null}

      <section className="sheet stack" aria-label="Score du jour">
        <div className="score">
          <div>
            <div className="display score-num num">{m.score.total}</div>
            <div className="label">Score du jour</div>
          </div>
          <div className="grow stack-s">
            <div className="score-parts" aria-hidden="true">
              {m.score.parts.map((pt) => (
                <i key={pt.key} className={pt.ok ? "ok" : ""} title={pt.label}>
                  <b style={{ height: `${(pt.pts / pt.max) * 100}%` }} />
                </i>
              ))}
            </div>
            <div className="small muted">
              {m.score.validated ? "Croix gagnée pour aujourd'hui." : `Croix sur le mur à 75.`} {st > 0 ? `Série : ${st} jour${st > 1 ? "s" : ""}.` : ""}
            </div>
          </div>
        </div>
      </section>

      <section className={`sheet ${ses.kind === "repos" || ses.kind === "fete" ? "corner-blue" : "corner-red"} today-session`}>
        <div className="kicker">
          <span className={`tag ${done ? "ink" : ses.kind === "repos" || ses.kind === "fete" ? "blue" : "red"}`}>{done ? "Fait" : kindLabel(ses.kind)}</span>
          <span className="tag">{ses.min} min</span>
          {m.plan.overridden ? <span className="tag">Changée</span> : null}
          {day.busy ? <span className="tag">Journée chargée</span> : null}
        </div>
        <h2 className="h1" style={{ fontSize: 30 }}>{ses.name}</h2>
        <p className="small muted">{ses.intro}</p>
        {m.plan.optional && !done ? (
          <div className="stack-s">
            <span className="label">Séance libre : choisis</span>
            <div className="chips">
              {FLEX_CHOICES.map((id) => {
                const rid = resolveSession(id, m.plan);
                const meta = SESSIONS[rid];
                if (!meta) return null;
                return (
                  <button key={id} type="button" className="chip" aria-pressed={m.plan.sessionId === rid}
                    onClick={() => update((d) => ({ ...d, session: { ...(d.session ?? {}), override: id } }))}>
                    {meta.short}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
        <div className="row wrap">
          <button className="btn btn-ink grow" type="button" onClick={() => go("seance")}>{done ? "Revoir la séance" : ses.kind === "repos" ? "Voir la mobilité" : "Ouvrir la séance"}</button>
          {!done && ses.kind !== "repos" && ses.kind !== "fete" ? (
            <button className="btn" type="button" onClick={() => {
              const quick = ses.kind === "muscu" ? "express" : "shadowExpress";
              update((d) => ({ ...d, busy: !d.busy, session: { ...(d.session ?? {}), override: d.busy ? undefined : quick } }));
              toast(day.busy ? "Séance normale remise" : "Version express à la place");
            }}>{day.busy ? "Annuler l'express" : "Journée chargée"}</button>
          ) : null}
        </div>
      </section>

      {m.plan.feast ? (
        <section className="sheet corner-blue stack-s">
          <h2 className="h2">Jour de fête</h2>
          <ul className="ol small">{FEAST_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
      ) : null}

      <section aria-label="Les cases du jour" className="tiles">
        <button type="button" className="tile" onClick={() => setEdit("poids")}>
          <div className="tile-head"><span className="label">Pesée</span><Check on={!!day.weight} /></div>
          <span className="tile-val num">{day.weight ? d1(day.weight) : "–"}<small>kg</small></span>
          <span className="sub">Tendance {d1(m.weight)} kg</span>
        </button>
        <button type="button" className="tile" onClick={() => setEdit("pas")}>
          <div className="tile-head"><span className="label red">Pas</span><Check on={(day.steps ?? 0) >= t.steps} color="red" /></div>
          <span className="tile-val num">{day.steps ? n0(day.steps) : "–"}</span>
          <div className="bar red"><i style={{ width: `${Math.min(100, ((day.steps ?? 0) / t.steps) * 100)}%` }} /></div>
          <span className="sub">Objectif {n0(t.steps)}</span>
        </button>
        <button type="button" className="tile" onClick={() => setEdit("sommeil")}>
          <div className="tile-head"><span className="label blue">Nuit dernière</span><Check on={h !== null && h >= t.tib - 0.5} color="blue" /></div>
          <span className="tile-val num">{h !== null ? fmtHours(h) : "–"}</span>
          <span className="sub">Ce soir : couché {t.bed}</span>
        </button>
        <div className="tile">
          <div className="tile-head"><span className="label blue">Eau</span><Check on={water >= t.water} color="blue" /></div>
          <span className="tile-val num">{d1(water / 1000)}<small>/ {d1(t.water / 1000)} L</small></span>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn btn-s grow" type="button" onClick={() => update((d) => ({ ...d, water: (d.water ?? 0) + 250 }))}>+25 cl</button>
            <button className="btn btn-s grow" type="button" onClick={() => update((d) => ({ ...d, water: (d.water ?? 0) + 500 }))}>+50 cl</button>
            <button className="btn btn-s" type="button" aria-label="Retirer 25 cl" onClick={() => update((d) => ({ ...d, water: Math.max(0, (d.water ?? 0) - 250) }))}>−</button>
          </div>
          {moduleOn(p, "boissons") ? (
            <button className="btn btn-s" type="button" onClick={() => setEdit("boisson")}>Boisson au cl près</button>
          ) : null}
        </div>
        <button type="button" className="tile wide" onClick={() => go("assiette")}>
          <div className="tile-head"><span className="label">Assiette · {t.label}</span><Icon name="chev" size={16} /></div>
          <div className="grid2">
            <Meter label="Calories" value={m.totals.kcal} target={t.kcal} unit="kcal" />
            <Meter label="Protéines" value={m.totals.p} target={t.p} unit="g" color="red" />
          </div>
        </button>
        <button type="button" className="tile wide" onClick={() => setEdit("supp")}>
          <div className="tile-head">
            <span className="label">Compléments</span>
            <Check on={!!day.supp?.creatine} />
          </div>
          <span className="small">
            {loading ? `Créatine en charge : 4 × 5 g aujourd'hui (jour ${campIndex(today)} sur 5)` : "Créatine 5 g"}
            {" · "}vitamine D{" · "}oméga-3
          </span>
          <span className="sub">{caf ? `${caf} mg de caféine · ` : ""}Pas de caféine après {t.cafCutoff}</span>
        </button>
      </section>

      <Challenge s={s} today={today} />

      {p.alcoholPauseUntil && today <= p.alcoholPauseUntil ? (
        <p className="small muted">Pause alcool jusqu'au {fmtShort(p.alcoholPauseUntil)} : encore {Math.max(0, Math.round((Date.parse(p.alcoholPauseUntil) - Date.parse(today)) / 86400000))} jours.</p>
      ) : today >= "2026-12-19" && today <= END ? (
        <details className="sheet tight">
          <summary className="row between"><span className="h3">Soirée prévue ? La stratégie</span><span className="chev"><Icon name="chev" size={16} /></span></summary>
          <ul className="ol small" style={{ marginTop: 8 }}>{ALCOHOL_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
        </details>
      ) : null}

      <section className="stack-s">
        <span className="label">Le conseil du jour</span>
        <p>{tip}</p>
      </section>

      {edit === "boisson" && (
        <DrinkModal today={today} day={day} waterTarget={t.water} cafCutoff={t.cafCutoff} onClose={() => setEdit(null)} />
      )}
      {edit === "poids" && (
        <Modal title="Pesée du matin" onClose={() => setEdit(null)}>
          <p className="small muted">Le matin, après les toilettes, avant de boire ou manger, en sous-vêtements. Le chiffre du jour compte peu : c'est la tendance qui parle.</p>
          <label className="field"><span>Poids (kg)</span>
            <NumInput id="w-today" label="Poids" value={day.weight} onCommit={(v) => update((d) => ({ ...d, weight: v && v > 30 ? v : null }))} />
          </label>
          <button className="btn btn-ink" type="button" onClick={() => setEdit(null)}>Enregistrer</button>
        </Modal>
      )}
      {edit === "pas" && (
        <Modal title="Pas du jour" onClose={() => setEdit(null)}>
          <p className="small muted">Le chiffre de l'app Santé (onglet Résumé, « Pas »). Mets-le à jour le soir.</p>
          <label className="field"><span>Pas</span>
            <NumInput id="steps-today" label="Pas" digits={0} value={day.steps} onCommit={(v) => update((d) => ({ ...d, steps: v && v > 0 ? Math.round(v) : null }))} />
          </label>
          <div className="chips">
            {[1000, 2000, 5000].map((k) => (
              <button key={k} type="button" className="chip" onClick={() => update((d) => ({ ...d, steps: (d.steps ?? 0) + k }))}>+{n0(k)}</button>
            ))}
          </div>
          <p className="small">Objectif : <b className="num">{n0(t.steps)}</b>. Il te manque <b className="num">{n0(Math.max(0, t.steps - (day.steps ?? 0)))}</b> pas, soit environ {Math.max(0, Math.round((t.steps - (day.steps ?? 0)) / 110))} minutes de marche.</p>
          <button className="btn btn-ink" type="button" onClick={() => setEdit(null)}>OK</button>
        </Modal>
      )}
      {edit === "sommeil" && (
        <Modal title="La nuit dernière" onClose={() => setEdit(null)}>
          <div className="grid2">
            <label className="field"><span>Couché à</span>
              <TimeInput id="bed" label="Heure de coucher" value={day.sleep?.bed ?? ""} onCommit={(v) => update((d) => ({ ...d, sleep: { ...(d.sleep ?? {}), bed: v } }))} />
            </label>
            <label className="field"><span>Levé à</span>
              <TimeInput id="wake" label="Heure de lever" value={day.sleep?.wake ?? ""} onCommit={(v) => update((d) => ({ ...d, sleep: { ...(d.sleep ?? {}), wake: v } }))} />
            </label>
          </div>
          {!day.sleep?.bed && !day.sleep?.wake ? (
            <button className="btn btn-s" type="button" onClick={() => update((d) => ({ ...d, sleep: { ...(d.sleep ?? {}), bed: dayModel(s, addDays(today, -1))?.targets.bed ?? t.bed, wake: t.wake } }))}>
              J'ai suivi le plan ({dayModel(s, addDays(today, -1))?.targets.bed ?? t.bed} → {t.wake})
            </button>
          ) : null}
          <div className="field">
            <span>Qualité</span>
            <div className="chips">
              {[1, 2, 3, 4, 5].map((q) => (
                <button key={q} type="button" className="chip day" aria-pressed={day.sleep?.q === q} onClick={() => update((d) => ({ ...d, sleep: { ...(d.sleep ?? {}), q } }))}>{q}</button>
              ))}
            </div>
          </div>
          <p className="small muted">Ce soir : au lit à <b>{t.bed}</b> pour un lever à <b>{t.wake}</b> ({fmtHours(t.tib)}). {lateNote(day.sleep?.bed, t.bed)}</p>
          <button className="btn btn-ink" type="button" onClick={() => setEdit(null)}>Enregistrer</button>
        </Modal>
      )}
      {edit === "supp" && (
        <Modal title="Compléments du jour" onClose={() => setEdit(null)}>
          <div className="list">
            {SUPPLEMENTS.map((sp) => {
              const on = !!day.supp?.[sp.id];
              return (
                <button key={sp.id} type="button" className="pick" onClick={() => update((d) => ({ ...d, supp: { ...(d.supp ?? {}), [sp.id]: !on } }))}>
                  <span className="stack-s" style={{ gap: 2 }}>
                    <span className="h3">{sp.name}{sp.daily ? "" : " · si besoin"}</span>
                    <span className="tiny muted">{sp.id === "creatine" && loading ? "20 g aujourd'hui en 4 prises de 5 g, avec les repas" : sp.dose}</span>
                  </span>
                  <Check on={on} />
                </button>
              );
            })}
          </div>
          <p className="tiny faint">Le détail et les preuves de chaque complément sont dans le programme.</p>
        </Modal>
      )}
    </div>
  );
}

function lateNote(bed: string | undefined, target: string): string {
  const b = hm(bed);
  const tg = hm(target);
  if (b === null || tg === null) return "";
  const norm = (x: number) => (x - 18 * 60 + 1440) % 1440;
  const diff = norm(b) - norm(tg);
  if (diff > 30) return `Hier, tu t'es couché ${Math.round(diff)} min après l'objectif.`;
  return "";
}

function kindLabel(k: string): string {
  return k === "muscu" ? "Muscu" : k === "boxe" ? "Boxe" : k === "cardio" ? "Cardio" : k === "fete" ? "Fête" : k === "jourj" ? "Jour J" : "Repos";
}

function Banners({ s }: { s: StoreState }) {
  if (s.mode === "readonly" || s.error) return <p className="banner warn">{s.error}</p>;
  if (__TARGET__ === "pwa") return <InstallHint />;
  if (s.mode === "local") return <p className="banner warn">Hors de Claude : tes saisies restent sur cet appareil. Ouvre l'appli depuis Claude pour les sauvegarder et utiliser le coach.</p>;
  return null;
}

function standalone(): boolean {
  try {
    return (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  } catch {
    return false;
  }
}

/** Dans Safari (pas encore installée) : comment la mettre sur l'écran d'accueil. */
function InstallHint() {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem("camp-hiver.install-hint") === "non";
    } catch {
      return false;
    }
  });
  if (hidden || standalone()) return null;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  return (
    <div className="banner row between" style={{ alignItems: "flex-start" }}>
      <span>{ios ? "Pour l'avoir comme une appli : bouton Partager, puis « Sur l'écran d'accueil »." : "Pour l'avoir comme une appli : menu ⋮, puis « Ajouter à l'écran d'accueil »."} Tes données restent sur ce téléphone.</span>
      <button className="link small" type="button" onClick={() => {
        try {
          localStorage.setItem("camp-hiver.install-hint", "non");
        } catch {
          /* rien */
        }
        setHidden(true);
      }}>OK</button>
    </div>
  );
}

function Challenge({ s, today }: { s: StoreState; today: string }) {
  const m = dayModel(s, today);
  if (!m || today < START || today > END) return null;
  const ch = CHALLENGES.find((c) => c.week === m.plan.week);
  if (!ch) return null;
  const ws = weekStart(m.plan.week);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter((d) => d <= today);
  let count = 0;
  for (const d of dates) {
    const dm = dayModel(s, d);
    if (!dm) continue;
    const day = dm.day ?? {};
    switch (ch.auto) {
      case "steps":
        if ((day.steps ?? 0) >= dm.targets.steps) count++;
        break;
      case "protein":
        if (dm.totals.p >= dm.targets.p * 0.9) count++;
        break;
      case "x":
        if (dm.score.validated) count++;
        break;
      case "bed": {
        const b = hm(day.sleep?.bed);
        const tg = hm(dayModel(s, addDays(d, -1))?.targets.bed ?? dm.targets.bed);
        const norm = (x: number) => (x - 18 * 60 + 1440) % 1440;
        if (b !== null && tg !== null && norm(b) <= norm(tg) + 15) count++;
        break;
      }
      case "noSugarDrink":
        if (dm.totals.logged && !hadSugaryDrink(day) && !(day.extras ?? []).some((x) => ["soda", "jus", "cocktail", "fort_sucre"].includes(x.id.split(":")[0]))) count++;
        break;
      default:
        count += day.challenge ?? 0;
        if (ch.week === 4 && day.session?.rounds) count += day.session.rounds;
    }
  }
  if (ch.auto === "records") count = recordsBetween(s.days, ws, addDays(ws, 6));
  const goal = ch.goal ?? 1;
  const manual = !ch.auto;
  const pct = Math.min(100, (count / goal) * 100);
  return (
    <section className="sheet corner-ink stack-s">
      <div className="section-head">
        <span className="label">Défi de la semaine {ch.week}</span>
        <span className="num small"><b>{n0(count)}</b> / {n0(goal)}</span>
      </div>
      <h3 className="h3">{ch.title}</h3>
      <p className="small muted">{ch.detail}</p>
      <div className="bar red"><i style={{ width: `${pct}%` }} /></div>
      {manual ? (
        <div className="chips">
          {(ch.week === 5 ? [10, 20, 50] : [1, 3, 6]).map((k) => (
            <button key={k} type="button" className="chip" onClick={() => store.updateDay(today, (d) => ({ ...d, challenge: (d.challenge ?? 0) + k }))}>+{k}</button>
          ))}
          <button type="button" className="chip" onClick={() => store.updateDay(today, (d) => ({ ...d, challenge: Math.max(0, (d.challenge ?? 0) - 1) }))}>−1</button>
        </div>
      ) : null}
    </section>
  );
}
