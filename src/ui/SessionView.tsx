import React, { useEffect, useState } from "react";
import { store, type StoreState } from "../store/store";
import { dayModel } from "../engine/model";
import { prescribe, resolveSession } from "../engine/plan";
import { lastPerformance, suggest, fmtKg } from "../engine/training";
import { exercise, youtubeUrl } from "../data/exercises";
import { SESSIONS, MOBILITY, FLEX_CHOICES, type Block, type Session } from "../data/sessions";
import { fmtShort, fmtLong, addDays } from "../lib/dates";
import type { SetLog, DayDoc } from "../engine/types";
import { Check, Icon, Modal, NumInput, go, toast } from "./common";
import { RoundPlayer, restTimer, totalSecs, keepAwake, sound } from "./timers";

export function SessionView({ s, today }: { s: StoreState; today: string }) {
  const m = dayModel(s, today);
  const [player, setPlayer] = useState(false);
  const [picker, setPicker] = useState(false);
  const [finish, setFinish] = useState(false);
  if (!m) return null;
  const ses = m.plan.session;
  const day = m.day ?? {};
  const done = !!day.session?.done;
  const update = (fn: (d: DayDoc) => DayDoc) => store.updateDay(today, fn);

  return (
    <div className="screen">
      <header className="top">
        <span className="label">{fmtLong(today)} · semaine {m.plan.week}</span>
        <h1 className="h1">{ses.name}</h1>
        <div className="row wrap" style={{ gap: 6 }}>
          <span className="tag red">{ses.min} min</span>
          {done ? <span className="tag ink">Fait</span> : null}
          {m.plan.overridden ? <span className="tag">À la place de : {SESSIONS[m.plan.plannedId]?.short}</span> : null}
          <button className="btn btn-s" type="button" onClick={() => setPicker(true)}><Icon name="swap" size={16} /> Changer de séance</button>
        </div>
        <p className="muted">{ses.intro}</p>
      </header>

      {ses.blocks?.length ? <Lifting s={s} today={today} ses={ses} onFinish={() => setFinish(true)} /> : null}

      {ses.rounds?.length ? (
        <section className="sheet corner-red stack">
          <div className="section-head">
            <h2 className="h2">Rounds guidés</h2>
            <span className="small muted num">{Math.round(totalSecs(ses.rounds) / 60)} min</span>
          </div>
          <ol className="ol small">
            {ses.rounds.map((r, i) => (
              <li key={i}>
                <b>{r.label}</b>{r.repeat ? ` × ${r.repeat}` : ""} · {fmtDur(r.work)}{r.rest ? ` / ${fmtDur(r.rest)} de récup` : ""}
                <div className="muted">{r.cue}</div>
              </li>
            ))}
          </ol>
          <button className="btn btn-red btn-block" type="button" onClick={() => { sound.unlock(); setPlayer(true); }}>
            <Icon name="play" /> Lancer le chrono
          </button>
          <p className="tiny faint">Les sons suivent le bouton silencieux de l'iPhone. L'écran reste allumé pendant le chrono.</p>
        </section>
      ) : null}

      {ses.log === "club" ? <ClubLog s={s} today={today} /> : null}
      {ses.log === "cardio" || (!!ses.rounds?.length && !ses.blocks) ? <CardioLog s={s} today={today} ses={ses} /> : null}
      {ses.log === "mobilite" ? <Mobility s={s} today={today} /> : null}

      {ses.tips?.length ? (
        <section className="sheet tight stack-s">
          <span className="label">À savoir</span>
          <ul className="ol small">{ses.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      ) : null}

      {ses.kind === "repos" || ses.kind === "fete" ? null : (
        <p className="tiny faint">Douleur vive pendant un exercice : arrête-le, prends l'alternative proposée, et parles-en au coach. Si elle dure, va voir un kiné.</p>
      )}

      <History s={s} today={today} />

      {player && ses.rounds ? (
        <RoundPlayer
          title={ses.name}
          rounds={ses.rounds}
          onClose={() => setPlayer(false)}
          onDone={(n) => {
            update((d) => ({ ...d, session: { ...(d.session ?? {}), rounds: n, done: true, finishedAt: Date.now(), min: d.session?.min ?? ses.min } }));
            toast("Séance enregistrée");
          }}
        />
      ) : null}
      {picker ? <SessionPicker s={s} today={today} onClose={() => setPicker(false)} /> : null}
      {finish ? <FinishLifting s={s} today={today} onClose={() => setFinish(false)} /> : null}
    </div>
  );
}

function fmtDur(sec: number): string {
  return sec >= 60 ? `${Math.round((sec / 60) * 10) / 10} min`.replace(".", ",") : `${sec} s`;
}

function Lifting({ s, today, ses, onFinish }: { s: StoreState; today: string; ses: Session; onFinish: () => void }) {
  const m = dayModel(s, today)!;
  const pres = prescribe(ses, m.plan);
  const day = m.day ?? {};
  const started = !!day.session?.startedAt && !day.session?.done;
  useEffect(() => {
    if (started) void keepAwake(true);
    return () => void keepAwake(false);
  }, [started]);
  const doneCount = pres.blocks.filter((b) => {
    const id = day.session?.swaps?.[b.ex] ?? b.ex;
    return (day.session?.sets?.[id] ?? []).filter((x) => x.done).length >= b.sets;
  }).length;
  return (
    <>
      <section className="sheet tight stack-s">
        <div className="row between">
          <span className="label">Effort : garde {pres.rir} rep{pres.rir === "1" ? "" : "s"} en réserve</span>
          <span className="small num muted">{doneCount}/{pres.blocks.length} exos</span>
        </div>
        <p className="small muted">{pres.note} Échauffement : 5 minutes de vélo ou rameur, puis la routine épaules (rotations externes, pull-aparts) et une série légère du premier exercice.</p>
      </section>
      {pres.blocks.map((b, i) => (
        <ExerciseCard key={b.ex + i} s={s} today={today} block={b} idx={i} next={pres.blocks[i + 1]} />
      ))}
      <button className="btn btn-red btn-block" type="button" onClick={onFinish}>
        {day.session?.done ? "Modifier la fin de séance" : "Terminer la séance"}
      </button>
    </>
  );
}

function ExerciseCard({ s, today, block, idx, next }: { s: StoreState; today: string; block: Block; idx: number; next?: Block }) {
  const day = s.days[today] ?? {};
  const exId = day.session?.swaps?.[block.ex] ?? block.ex;
  const ex = exercise(exId);
  const [open, setOpen] = useState(false);
  const [alts, setAlts] = useState(false);
  const last = lastPerformance(exId, today, s.days);
  const sug = suggest(ex, block, last);
  const sets: SetLog[] = day.session?.sets?.[exId] ?? [];
  const withKg = ex.load === "kg" || ex.load === "assist";
  const allDone = sets.filter((x) => x.done).length >= block.sets;
  const inSuperset = !!block.group && next?.group === block.group;

  const setAt = (i: number, patch: Partial<SetLog>) =>
    store.updateDay(today, (d) => {
      const sess = d.session ?? {};
      const all = { ...(sess.sets ?? {}) };
      const arr = [...(all[exId] ?? [])];
      while (arr.length <= i) arr.push({});
      arr[i] = { ...arr[i], ...patch };
      all[exId] = arr;
      return { ...d, session: { ...sess, sets: all, startedAt: sess.startedAt ?? Date.now() } };
    });

  const tick = (i: number) => {
    const cur = sets[i] ?? {};
    const willBeDone = !cur.done;
    const kg = cur.kg ?? (withKg ? sug.kg ?? last?.sets[i]?.kg ?? last?.sets[0]?.kg ?? null : null);
    const reps = cur.reps ?? last?.sets[i]?.reps ?? null;
    if (willBeDone && !reps) {
      toast("Note d'abord tes reps");
      return;
    }
    setAt(i, { done: willBeDone, kg, reps });
    if (willBeDone) restTimer.start(block.rest, inSuperset ? `enchaîne sur ${exercise(day.session?.swaps?.[next!.ex] ?? next!.ex).name}` : ex.name);
  };

  return (
    <section className={`sheet ex ${allDone ? "done" : ""}`}>
      {block.group ? <span className="superset">Superset {block.group === "bras" ? "bras" : block.group} · enchaîne les deux</span> : null}
      <div className="ex-head">
        <span className="ex-idx num">{idx + 1}</span>
        <div className="grow stack-s" style={{ gap: 3 }}>
          <h3 className="h3">{ex.name}</h3>
          <span className="tiny muted">{ex.muscles}</span>
          <span className="ex-target">{block.sets} × {block.reps} · repos {fmtDur(block.rest)}</span>
        </div>
      </div>
      {block.note ? <p className="small muted">{block.note}</p> : null}
      <p className={`hint ${sug.up ? "up" : ""}`}>
        {last ? <>Le {fmtShort(last.date)} : {last.sets.map((x) => (withKg && x.kg ? `${String(x.kg).replace(".", ",")}×${x.reps}` : `${x.reps}`)).join(" · ")}. </> : null}
        {sug.text}
      </p>
      <div className={`set-head ${withKg ? "" : "nokg"}`}>
        <span>Série</span>
        {withKg ? <span>{ex.load === "assist" ? "Aide kg" : "kg"}</span> : null}
        <span>{ex.load === "temps" ? "Secondes" : "Reps"}</span>
        <span>OK</span>
      </div>
      <div className="sets">
        {Array.from({ length: block.sets }, (_, i) => {
          const st = sets[i] ?? {};
          const placeholderKg = sug.kg ?? last?.sets[i]?.kg ?? last?.sets[0]?.kg;
          return (
            <div key={i} className={`set ${withKg ? "" : "nokg"}`}>
              <span className="set-n">{i + 1}</span>
              {withKg ? (
                <NumInput id={`kg-${exId}-${i}`} label={`Charge série ${i + 1}`} value={st.kg} placeholder={placeholderKg ? String(placeholderKg).replace(".", ",") : "kg"} onCommit={(v) => setAt(i, { kg: v })} />
              ) : null}
              <NumInput id={`reps-${exId}-${i}`} label={`Reps série ${i + 1}`} digits={0} value={st.reps} placeholder={last?.sets[i]?.reps ? String(last.sets[i].reps) : block.reps.split(" ")[0]} onCommit={(v) => setAt(i, { reps: v })} />
              <button type="button" className="set-ok" aria-label={`Série ${i + 1} faite`} aria-pressed={!!st.done} onClick={() => tick(i)}>
                <Icon name="check" size={18} />
              </button>
            </div>
          );
        })}
      </div>
      <div className="row wrap" style={{ gap: 6 }}>
        <button className="btn btn-s" type="button" onClick={() => setOpen(!open)}>{open ? "Masquer la technique" : "Technique"}</button>
        <button className="btn btn-s" type="button" onClick={() => setAlts(true)}><Icon name="swap" size={15} /> Remplacer</button>
        {sets.length > block.sets || sets.filter((x) => x.done).length >= block.sets ? (
          <button className="btn btn-s btn-ghost" type="button" onClick={() => setAt(block.sets, {})}>+ série</button>
        ) : null}
      </div>
      {open ? (
        <div className="stack-s">
          <ul className="cues">{ex.cues.map((c) => <li key={c}>{c}</li>)}</ul>
          {ex.joint ? <p className="joint">{ex.joint}</p> : null}
          <a className="link small" href={youtubeUrl(ex)} target="_blank" rel="noopener noreferrer">Voir des vidéos du mouvement</a>
        </div>
      ) : null}
      {alts ? (
        <Modal title="Remplacer l'exercice" onClose={() => setAlts(false)}>
          <p className="small muted">Machine prise, douleur, pas le matériel : prends un équivalent. Tes charges sont suivies par exercice.</p>
          <div className="list">
            {[block.ex, ...exercise(block.ex).alts].filter((id, i, a) => a.indexOf(id) === i).map((id) => {
              const e = exercise(id);
              return (
                <button key={id} type="button" className="pick" onClick={() => {
                  store.updateDay(today, (d) => {
                    const sess = d.session ?? {};
                    const swaps = { ...(sess.swaps ?? {}) };
                    if (id === block.ex) delete swaps[block.ex];
                    else swaps[block.ex] = id;
                    return { ...d, session: { ...sess, swaps } };
                  });
                  setAlts(false);
                }}>
                  <span className="stack-s" style={{ gap: 2 }}>
                    <span className="h3">{e.name}{id === block.ex ? " (prévu)" : ""}</span>
                    <span className="tiny muted">{e.muscles}{e.joint ? ` · ${e.joint}` : ""}</span>
                  </span>
                  <Check on={id === exId} />
                </button>
              );
            })}
          </div>
        </Modal>
      ) : null}
    </section>
  );
}

function FinishLifting({ s, today, onClose }: { s: StoreState; today: string; onClose: () => void }) {
  const day = s.days[today] ?? {};
  const [rpe, setRpe] = useState(day.session?.rpe ?? 8);
  const [note, setNote] = useState(day.session?.note ?? "");
  const started = day.session?.startedAt;
  const mins = started ? Math.max(10, Math.round((Date.now() - started) / 60000)) : undefined;
  const save = () => {
    store.updateDay(today, (d) => ({
      ...d,
      session: { ...(d.session ?? {}), done: true, rpe, note: note.trim() || undefined, finishedAt: Date.now(), min: d.session?.min ?? (mins && mins < 240 ? mins : undefined) },
    }));
    restTimer.stop();
    toast("Séance enregistrée");
    onClose();
    go("jour");
  };
  return (
    <Modal title="Fin de séance" onClose={onClose}>
      <div className="field">
        <span>Effort ressenti (10 = impossible de faire plus)</span>
        <div className="chips">
          {[5, 6, 7, 8, 9, 10].map((r) => (
            <button key={r} type="button" className="chip day" aria-pressed={rpe === r} onClick={() => setRpe(r)}>{r}</button>
          ))}
        </div>
      </div>
      <label className="field"><span>Note (douleur, machine, sensation)</span>
        <textarea id="finish-note" className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. : épaule droite qui tire au développé" />
      </label>
      <p className="small muted">Dans les 2 heures : un repas avec 40 g de protéines. Le coach lit tes notes.</p>
      <button className="btn btn-red" type="button" onClick={save}>Enregistrer la séance</button>
    </Modal>
  );
}

function ClubLog({ s, today }: { s: StoreState; today: string }) {
  const sess = s.days[today]?.session ?? {};
  const set = (patch: Partial<typeof sess>) => store.updateDay(today, (d) => ({ ...d, session: { ...(d.session ?? {}), ...patch } }));
  return (
    <section className="sheet corner-red stack">
      <h2 className="h2">Après le cours</h2>
      <div className="field"><span>Durée</span>
        <div className="chips">{[60, 75, 90, 120].map((x) => <button key={x} type="button" className="chip" aria-pressed={sess.min === x} onClick={() => set({ min: x })}>{x} min</button>)}</div>
      </div>
      <div className="field"><span>Intensité (10 = à fond tout le cours)</span>
        <div className="chips">{[5, 6, 7, 8, 9, 10].map((x) => <button key={x} type="button" className="chip day" aria-pressed={sess.rpe === x} onClick={() => set({ rpe: x })}>{x}</button>)}</div>
      </div>
      <div className="field"><span>Mise de gants (opposition)</span>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={sess.sparring === true} onClick={() => set({ sparring: true })}>Oui</button>
          <button type="button" className="chip" aria-pressed={sess.sparring === false} onClick={() => set({ sparring: false })}>Non</button>
        </div>
      </div>
      <div className="field"><span>Une douleur ?</span>
        <div className="chips">{["aucune", "épaule", "coude", "poignet", "autre"].map((x) => <button key={x} type="button" className="chip" aria-pressed={sess.pain === x} onClick={() => set({ pain: x })}>{x}</button>)}</div>
      </div>
      <label className="field"><span>Note</span>
        <textarea id="club-note" className="textarea" value={sess.note ?? ""} onChange={(e) => set({ note: e.target.value })} placeholder="Ce qu'on a travaillé, ce qui était dur" />
      </label>
      <button className={`btn ${sess.done ? "" : "btn-red"}`} type="button" onClick={() => { set({ done: !sess.done, finishedAt: Date.now() }); if (!sess.done) toast("Cours enregistré"); }}>
        {sess.done ? "Marquer comme pas fait" : "Cours fait"}
      </button>
      {sess.pain && sess.pain !== "aucune" ? <p className="small blue">Douleur notée au {sess.pain}. Le coach adaptera tes prochaines séances : dis-lui comment elle se manifeste.</p> : null}
    </section>
  );
}

function CardioLog({ s, today, ses }: { s: StoreState; today: string; ses: Session }) {
  const sess = s.days[today]?.session ?? {};
  const set = (patch: Partial<typeof sess>) => store.updateDay(today, (d) => ({ ...d, session: { ...(d.session ?? {}), ...patch } }));
  return (
    <section className="sheet stack">
      <h2 className="h2">{sess.done ? "C'est fait" : "Quand c'est fini"}</h2>
      <div className="field"><span>Durée</span>
        <div className="chips">{[15, 25, 30, 40, 60, 75].map((x) => <button key={x} type="button" className="chip" aria-pressed={(sess.min ?? 0) === x} onClick={() => set({ min: x })}>{x} min</button>)}</div>
      </div>
      <div className="field"><span>Effort</span>
        <div className="chips">{[4, 5, 6, 7, 8, 9].map((x) => <button key={x} type="button" className="chip day" aria-pressed={sess.rpe === x} onClick={() => set({ rpe: x })}>{x}</button>)}</div>
      </div>
      <button className={`btn ${sess.done ? "" : "btn-red"}`} type="button" onClick={() => { set({ done: !sess.done, min: sess.min ?? ses.min, finishedAt: Date.now() }); if (!sess.done) toast("Enregistré"); }}>
        {sess.done ? "Marquer comme pas fait" : "Séance faite"}
      </button>
    </section>
  );
}

function Mobility({ s, today }: { s: StoreState; today: string }) {
  const mob = s.days[today]?.session?.mobility ?? {};
  const count = Object.values(mob).filter(Boolean).length;
  return (
    <section className="sheet corner-blue stack">
      <div className="section-head">
        <h2 className="h2">Épaules, coudes, poignets</h2>
        <span className="small num muted">{count}/{MOBILITY.length}</span>
      </div>
      <p className="small muted">12 minutes, aussi en échauffement avant la boxe. C'est ce qui garde tes articulations fragiles en état de frapper.</p>
      <div className="list">
        {MOBILITY.map((x) => (
          <button key={x.id} type="button" className="pick" onClick={() => store.updateDay(today, (d) => {
            const sess = d.session ?? {};
            const mobility = { ...(sess.mobility ?? {}), [x.id]: !mob[x.id] };
            const n = Object.values(mobility).filter(Boolean).length;
            return { ...d, session: { ...sess, mobility, done: n >= 6 ? true : sess.done } };
          })}>
            <span className="stack-s" style={{ gap: 2 }}>
              <span className="h3">{x.name} <span className="mono small muted">{x.dose}</span></span>
              <span className="tiny muted">{x.why}</span>
            </span>
            <Check on={!!mob[x.id]} color="blue" />
          </button>
        ))}
      </div>
    </section>
  );
}

function SessionPicker({ s, today, onClose }: { s: StoreState; today: string; onClose: () => void }) {
  const m = dayModel(s, today)!;
  const ids = ["A", "B", ...FLEX_CHOICES, "express", "shadowExpress", "reposActif"];
  const seen = new Set<string>();
  const cur = m.plan.sessionId;
  return (
    <Modal title="Changer de séance" onClose={onClose}>
      <p className="small muted">Pas de salle, pas le temps, envie d'autre chose : prends une autre séance. Tes semaines restent équilibrées si tu gardes deux muscu.</p>
      <div className="list">
        {ids.map((id) => {
          const rid = resolveSession(id, m.plan);
          if (seen.has(rid) || !SESSIONS[rid]) return null;
          seen.add(rid);
          const se = SESSIONS[rid];
          return (
            <button key={id} type="button" className="pick" onClick={() => {
              store.updateDay(today, (d) => ({ ...d, session: { ...(d.session ?? {}), override: rid === m.plan.plannedId ? undefined : id } }));
              onClose();
            }}>
              <span className="stack-s" style={{ gap: 2 }}>
                <span className="h3">{se.name}{rid === m.plan.plannedId ? " (prévue)" : ""}</span>
                <span className="tiny muted">{se.min} min · {se.intro}</span>
              </span>
              <Check on={rid === cur} />
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

function History({ s, today }: { s: StoreState; today: string }) {
  const rows: { date: string; name: string; info: string }[] = [];
  for (let i = 1; i <= 21 && rows.length < 8; i++) {
    const d = addDays(today, -i);
    const day = s.days[d];
    if (!day?.session?.done) continue;
    const m = dayModel(s, d);
    if (!m) continue;
    const sets = Object.values(day.session.sets ?? {}).reduce((a, x) => a + x.filter((y) => y.done).length, 0);
    const info = [day.session.rpe ? `effort ${day.session.rpe}/10` : "", sets ? `${sets} séries` : "", day.session.min ? `${day.session.min} min` : ""].filter(Boolean).join(" · ");
    rows.push({ date: d, name: m.plan.session.short, info });
  }
  if (!rows.length) return null;
  return (
    <details className="sheet tight">
      <summary className="row between"><span className="h3">Dernières séances</span><span className="chev"><Icon name="chev" size={16} /></span></summary>
      <div className="list" style={{ marginTop: 6 }}>
        {rows.map((r) => (
          <div key={r.date} className="list-row">
            <span className="mono small muted" style={{ width: 60 }}>{fmtShort(r.date)}</span>
            <span className="grow">{r.name}</span>
            <span className="tiny muted">{r.info}</span>
          </div>
        ))}
      </div>
    </details>
  );
}

export { fmtKg };
