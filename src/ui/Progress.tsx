import React, { useMemo, useRef, useState } from "react";
import { store, type StoreState } from "../store/store";
import { dayModel, stats, plannedDeficit } from "../engine/model";
import { weekOf, weekStart } from "../engine/plan";
import { weightTrend, weeklyAdjustment, weekAverage, projection, fmtPct } from "../engine/progress";
import { lossRate } from "../engine/nutrition";
import { bests, fmtKg } from "../engine/training";
import { exercise } from "../data/exercises";
import { START, END, addDays, diffDays, dayOfMonth, fmtShort, DAYS_LETTER, fmtHours, sleepHours, weekday } from "../lib/dates";
import { getAssets, sampleCaps, sampleErrorText, errorCode, toJpeg } from "../claude/claude";
import { weekSummary } from "../claude/coach";
import { Check, MarkerX, Modal, NumInput, TimeInput, n0, d1, toast } from "./common";
import { putPhoto, usePhotoUrl } from "../store/photos";
import { moduleOn } from "../engine/types";
import { RecoverySection } from "./Recovery";

export function Progress({ s, today }: { s: StoreState; today: string }) {
  const [dayOpen, setDayOpen] = useState<string | null>(null);
  const [checkin, setCheckin] = useState<number | null>(null);
  const p = s.profile!;
  const st = stats(s, today, 7);
  const trend = weightTrend(s.days);
  const last = trend[trend.length - 1];
  const change = last ? last.t - p.startWeightKg : 0;
  const dow = weekday(today);
  const curWeek = weekOf(today);
  const dueWeek = dow >= 5 ? curWeek : curWeek - 1;
  const due = dueWeek >= 1 && dueWeek <= 9 && !s.checkins[`w${dueWeek}`] && today <= addDays(END, 2);

  return (
    <div className="screen">
      <header className="top">
        <span className="label">Le mur du camp</span>
        <h1 className="h1">Progrès</h1>
      </header>

      <section className="sheet stack" aria-label="Calendrier des 63 jours">
        <Wall s={s} today={today} onOpen={setDayOpen} />
        <div className="legend">
          <span><MiniX /> journée validée (75 et plus)</span>
          <span><span className="swatch" style={{ borderStyle: "dashed", borderColor: "var(--blue)" }} /> hors de chez toi</span>
          <span><span className="swatch" style={{ borderRadius: "50%", background: "var(--blue)", borderColor: "var(--blue)", width: 7, height: 7 }} /> jour de fête</span>
        </div>
        <p className="tiny faint">Touche un jour pour voir son score ou rattraper un oubli.</p>
      </section>

      {due ? (
        <section className="sheet corner-red stack-s">
          <h2 className="h2">Bilan de la semaine {dueWeek}</h2>
          <p className="small muted">Deux minutes : tour de taille, trois photos, ton ressenti. Les calories s'ajustent selon ta balance.</p>
          <button className="btn btn-red" type="button" onClick={() => setCheckin(dueWeek)}>Faire le bilan</button>
        </section>
      ) : null}

      <section className="sheet stack">
        <div className="section-head">
          <h2 className="h2">Poids</h2>
          <span className="small muted">{last ? `${d1(last.t)} kg lissé` : "Pas encore de pesée"}</span>
        </div>
        <WeightChart s={s} />
        <div className="grid3">
          <div><span className="label">Départ</span><div className="h2 num">{d1(p.startWeightKg)}</div></div>
          <div><span className="label">Écart</span><div className={`h2 num ${change < 0 ? "red" : ""}`}>{last ? `${change > 0 ? "+" : ""}${d1(change)}` : "–"}</div></div>
          <div><span className="label">Rythme visé</span><div className="h2 num">{fmtPct(lossRate(p))}</div></div>
        </div>
        <p className="tiny faint">Les points sont tes pesées, la ligne rouge la tendance (ce qui compte), le pointillé bleu la trajectoire prévue jusqu'au 31 janvier.</p>
      </section>

      <section className="sheet stack-s">
        <span className="label">Sept derniers jours</span>
        <div className="grid3">
          <Stat label="Sommeil" value={st.sleep ? fmtHours(st.sleep) : "–"} />
          <Stat label="Pas" value={st.steps ? n0(st.steps) : "–"} />
          <Stat label="Protéines" value={st.protein ? `${n0(st.protein)} g` : "–"} />
          <Stat label="Calories" value={st.kcal ? n0(st.kcal) : "–"} />
          <Stat label="Séances" value={`${st.sessionsDone}/${st.sessionsPlanned}`} />
          <Stat label="Croix" value={`${st.xs}/${st.days}`} />
        </div>
      </section>

      {moduleOn(p, "recup") ? <RecoverySection s={s} today={today} /> : null}
      <Records s={s} />
      <Photos s={s} />
      <Checkins s={s} />

      {dayOpen ? <DayModal s={s} date={dayOpen} onClose={() => setDayOpen(null)} /> : null}
      {checkin ? <CheckinModal s={s} today={today} week={checkin} onClose={() => setCheckin(null)} /> : null}
    </div>
  );
}

function MiniX() {
  return (
    <span style={{ position: "relative", width: 14, height: 14, display: "inline-block" }}>
      <svg viewBox="0 0 100 100" width="14" height="14" aria-hidden="true"><path d="M12 12 L88 88 M88 12 L12 88" stroke="var(--red)" strokeWidth="16" strokeLinecap="round" /></svg>
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stack-s" style={{ gap: 2 }}>
      <span className="label">{label}</span>
      <span className="stat-val num">{value}</span>
    </div>
  );
}

export function Wall({ s, today, onOpen }: { s: StoreState; today: string; onOpen?: (d: string) => void }) {
  return (
    <div className="wall">
      <span />
      {DAYS_LETTER.map((d, i) => <span key={i} className="wall-h">{d}</span>)}
      {Array.from({ length: 9 }, (_, w) => (
        <React.Fragment key={w}>
          <span className="wall-w">S{w + 1}</span>
          {Array.from({ length: 7 }, (_, i) => {
            const date = addDays(START, w * 7 + i);
            const m = dayModel(s, date);
            const future = date > today;
            const jj = date === END;
            const cls = ["cell", date === today ? "today" : "", future ? "future" : "", m?.plan.period ? "home" : "", m?.plan.feast ? "feast" : "", jj ? "jj" : ""].join(" ");
            const label = `${fmtShort(date)}${m && !future ? ` : score ${m.score.total}` : ""}`;
            return (
              <button key={date} type="button" className={cls} aria-label={label} disabled={future && !jj} onClick={() => !future && onOpen?.(date)} style={{ cursor: future ? "default" : "pointer" }}>
                {jj ? <b>J</b> : dayOfMonth(date)}
                {!future && m?.score.validated ? <MarkerX seed={diffDays(START, date) + 1} /> : null}
                {!future && m && !m.score.validated && m.score.total > 0 ? <span className="pct"><i style={{ width: `${m.score.total}%` }} /></span> : null}
              </button>
            );
          })}
        </React.Fragment>
      ))}
    </div>
  );
}

function WeightChart({ s }: { s: StoreState }) {
  const p = s.profile!;
  const trend = weightTrend(s.days);
  const pr = useMemo(() => projection(p, (d) => plannedDeficit(p, d)), [p]);
  const W = 320;
  const H = 150;
  const L = 30;
  const R = 8;
  const T = 8;
  const B = 20;
  const all = [p.startWeightKg, pr.endWeight, ...trend.map((x) => x.w)];
  let lo = Math.floor(Math.min(...all) - 0.5);
  let hi = Math.ceil(Math.max(...all) + 0.5);
  if (hi - lo < 4) {
    const mid = (hi + lo) / 2;
    lo = Math.floor(mid - 2);
    hi = Math.ceil(mid + 2);
  }
  const x = (d: string) => L + (diffDays(START, d) / 62) * (W - L - R);
  const y = (w: number) => T + ((hi - w) / (hi - lo)) * (H - T - B);
  const ticks = [lo, (lo + hi) / 2, hi].map((v) => Math.round(v * 2) / 2);
  const xt = ["2026-11-30", "2026-12-21", "2027-01-11", "2027-01-31"];
  const line = trend.map((pt, i) => `${i ? "L" : "M"}${x(pt.date).toFixed(1)} ${y(pt.t).toFixed(1)}`).join(" ");
  const lastPt = trend[trend.length - 1];
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Courbe de poids">
      {ticks.map((v) => (
        <g key={v}>
          <line className="grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
          <text x={L - 6} y={y(v) + 3} textAnchor="end">{String(v).replace(".", ",")}</text>
        </g>
      ))}
      {xt.map((d) => <text key={d} x={x(d)} y={H - 5} textAnchor={d === END ? "end" : d === START ? "start" : "middle"}>{fmtShort(d)}</text>)}
      <path className="goal" d={`M${x(START)} ${y(p.startWeightKg)} L${x(END)} ${y(pr.endWeight)}`} />
      {trend.map((pt) => <circle key={pt.date} className="dot" cx={x(pt.date)} cy={y(pt.w)} r={2.2} />)}
      {line ? <path className="trend" d={line} /> : null}
      {lastPt ? <circle className="end" cx={x(lastPt.date)} cy={y(lastPt.t)} r={4} /> : null}
    </svg>
  );
}

function Records({ s }: { s: StoreState }) {
  const b = Object.values(bests(s.days)).sort((a, c) => (a.date < c.date ? 1 : -1)).slice(0, 10);
  if (!b.length) return null;
  return (
    <section className="sheet stack-s">
      <span className="label">Tes meilleures séries</span>
      <div className="list">
        {b.map((r) => (
          <div key={r.exId} className="list-row">
            <span className="grow small">{exercise(r.exId).name}</span>
            <span className="mono small">{r.kg ? `${fmtKg(r.kg)} × ${r.reps}` : `${r.reps} reps`}</span>
            <span className="tiny faint" style={{ width: 52, textAlign: "right" }}>{fmtShort(r.date)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Photos({ s }: { s: StoreState }) {
  const list = Object.values(s.checkins).filter((c) => c.photos?.length).sort((a, b) => a.week - b.week);
  if (!list.length) return null;
  return (
    <section className="sheet stack">
      <span className="label">Photos</span>
      {list.map((c) => (
        <div key={c.week} className="stack-s">
          <span className="small muted">Semaine {c.week} · {fmtShort(c.date)}</span>
          <div className="photos">
            {c.photos!.map((ph) => <PhotoImg key={ph.id} id={ph.id} local={ph.local} alt={`Semaine ${c.week}, ${ph.pose}`} />)}
          </div>
        </div>
      ))}
    </section>
  );
}

function Checkins({ s }: { s: StoreState }) {
  const list = Object.values(s.checkins).sort((a, b) => b.week - a.week);
  if (!list.length) return null;
  return (
    <section className="sheet stack-s">
      <span className="label">Bilans</span>
      <div className="list">
        {list.map((c) => (
          <div key={c.week} className="list-row" style={{ alignItems: "flex-start" }}>
            <span className="mono small" style={{ width: 34 }}>S{c.week}</span>
            <div className="grow stack-s" style={{ gap: 3 }}>
              <span className="small">
                {c.avgWeight ? `${d1(c.avgWeight)} kg de moyenne` : "Pas de moyenne"}{c.waist ? ` · taille ${d1(c.waist)} cm` : ""}
                {c.kcalChange ? ` · ${c.kcalChange > 0 ? "+" : ""}${c.kcalChange} kcal/jour` : ""}
              </span>
              {c.summary ? <span className="small muted" style={{ whiteSpace: "pre-wrap" }}>{c.summary}</span> : c.reason ? <span className="tiny muted">{c.reason}</span> : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DayModal({ s, date, onClose }: { s: StoreState; date: string; onClose: () => void }) {
  const m = dayModel(s, date);
  if (!m) return null;
  const day = m.day ?? {};
  const up = (fn: Parameters<typeof store.updateDay>[1]) => store.updateDay(date, fn);
  const h = sleepHours(day.sleep?.bed, day.sleep?.wake);
  return (
    <Modal title={fmtShort(date)} onClose={onClose}>
      <div className="row between">
        <span className="display num" style={{ fontSize: 48 }}>{m.score.total}</span>
        <span className="small muted right">{m.plan.session.name}<br />{m.targets.label}</span>
      </div>
      <div className="list">
        {m.score.parts.map((pt) => (
          <div key={pt.key} className="list-row">
            <span className="grow small">{pt.label}</span>
            <span className="mono small">{Math.round(pt.pts)}/{pt.max}</span>
            <Check on={pt.ok} />
          </div>
        ))}
      </div>
      <span className="label">Rattraper un oubli</span>
      <div className="grid2">
        <label className="field"><span>Poids</span><NumInput id={`dm-w-${date}`} label="Poids" value={day.weight} onCommit={(v) => up((d) => ({ ...d, weight: v && v > 30 ? v : null }))} /></label>
        <label className="field"><span>Pas</span><NumInput id={`dm-s-${date}`} label="Pas" digits={0} value={day.steps} onCommit={(v) => up((d) => ({ ...d, steps: v ? Math.round(v) : null }))} /></label>
        <label className="field"><span>Couché</span><TimeInput id={`dm-b-${date}`} label="Couché à" value={day.sleep?.bed} onCommit={(v) => up((d) => ({ ...d, sleep: { ...(d.sleep ?? {}), bed: v } }))} /></label>
        <label className="field"><span>Levé</span><TimeInput id={`dm-l-${date}`} label="Levé à" value={day.sleep?.wake} onCommit={(v) => up((d) => ({ ...d, sleep: { ...(d.sleep ?? {}), wake: v } }))} /></label>
      </div>
      <p className="tiny faint">Nuit : {h !== null ? fmtHours(h) : "non notée"}.</p>
      <div className="grid2">
        <button className={`btn ${day.session?.done ? "btn-ink" : ""}`} type="button" onClick={() => up((d) => ({ ...d, session: { ...(d.session ?? {}), done: !d.session?.done } }))}>
          {day.session?.done ? "Séance faite" : "Marquer la séance faite"}
        </button>
        <button className={`btn ${day.supp?.creatine ? "btn-ink" : ""}`} type="button" onClick={() => up((d) => ({ ...d, supp: { ...(d.supp ?? {}), creatine: !d.supp?.creatine } }))}>
          {day.supp?.creatine ? "Créatine prise" : "Créatine prise ?"}
        </button>
      </div>
      <button className="btn" type="button" onClick={() => {
        up((d) => {
          const meals = { ...(d.meals ?? {}) };
          for (const meal of m.meals) meals[meal.slot] = { ...(meals[meal.slot] ?? {}), opt: meals[meal.slot]?.opt ?? meal.id, done: true };
          return { ...d, meals };
        });
        toast("Repas du plan cochés");
      }}>J'ai mangé le plan ce jour-là</button>
    </Modal>
  );
}

const POSES = [
  { id: "face", label: "Face" },
  { id: "profil", label: "Profil" },
  { id: "dos", label: "Dos" },
];

function CheckinModal({ s, today, week, onClose }: { s: StoreState; today: string; week: number; onClose: () => void }) {
  const p = s.profile!;
  const [waist, setWaist] = useState<number | null>(null);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [photos, setPhotos] = useState<{ id: string; pose: string; local?: boolean }[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const avg = weekAverage(s.days, week);
  const prev = weekAverage(s.days, week - 1);
  const adj = weeklyAdjustment(week, s.days, lossRate(p));

  const upload = async (pose: string, f: File) => {
    setBusy(pose);
    setErr("");
    try {
      const img = await toJpeg(f, 1600, 0.86);
      if (__TARGET__ === "pwa") {
        const id = `w${week}-${pose}-${Date.now().toString(36)}`;
        await putPhoto(id, img);
        setPhotos((arr) => [...arr.filter((x) => x.pose !== pose), { id, pose, local: true }]);
        return;
      }
      const assets = await getAssets();
      if (!assets) throw new Error("Les photos s'enregistrent quand l'appli est ouverte dans Claude.");
      const r = await assets.upload(img, { type: "image/jpeg" });
      setPhotos((arr) => [...arr.filter((x) => x.pose !== pose), { id: r.id, pose }]);
    } catch (e) {
      setErr((e as Error)?.message || "Envoi de la photo impossible.");
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    setBusy("save");
    const id = `w${week}`;
    const base = {
      week, date: today, avgWeight: avg.avg, prevAvg: prev.avg, waist, photos, ratings,
      kcalChange: adj.delta, reason: adj.reason,
    };
    store.setCheckin(id, base);
    if (adj.delta) store.setProfile((q) => ({ ...q!, kcalAdjust: Math.max(-500, Math.min(500, (q!.kcalAdjust || 0) + adj.delta)) }));
    const caps = await sampleCaps();
    if (caps.available) {
      try {
        const extra = `Bilan saisi : moyenne ${avg.avg ? d1(avg.avg) : "?"} kg (semaine précédente ${prev.avg ? d1(prev.avg) : "?"}), tour de taille ${waist ?? "?"} cm, ressentis ${Object.entries(ratings).map(([k, v]) => `${k} ${v}/5`).join(", ") || "non notés"}. Ajustement automatique : ${adj.reason}`;
        const summary = await weekSummary(today, week, extra);
        if (summary) store.setCheckin(id, { ...base, summary });
      } catch (e) {
        const msg = sampleErrorText(errorCode(e));
        if (msg) toast(msg);
      }
    }
    setBusy(null);
    toast("Bilan enregistré");
    onClose();
  };

  return (
    <Modal title={`Bilan · semaine ${week}`} onClose={onClose}>
      <div className="grid2">
        <div><span className="label">Moyenne</span><div className="h2 num">{avg.avg ? `${d1(avg.avg)} kg` : "–"}</div><span className="tiny faint">{avg.n} pesée{avg.n > 1 ? "s" : ""}</span></div>
        <div><span className="label">Semaine d'avant</span><div className="h2 num">{prev.avg ? `${d1(prev.avg)} kg` : "–"}</div></div>
      </div>
      <p className={`small ${adj.delta ? "red" : "muted"}`}>{adj.reason}</p>
      <label className="field"><span>Tour de taille au nombril (cm)</span><NumInput id={`ck-waist-${week}`} label="Tour de taille" value={waist} placeholder="Mètre ruban, ventre relâché" onCommit={setWaist} /></label>
      <div className="stack-s">
        <span className="label">Photos (même lumière, même endroit chaque semaine)</span>
        <div className="photos">
          {POSES.map((po) => {
            const ph = photos.find((x) => x.pose === po.id);
            return (
              <button key={po.id} type="button" className="photo-slot" style={{ padding: ph ? 0 : 6, overflow: "hidden" }} onClick={() => fileRefs.current[po.id]?.click()} disabled={!!busy}>
                {ph ? <PhotoImg id={ph.id} local={ph.local} alt={po.label} /> : busy === po.id ? "Envoi…" : `+ ${po.label}`}
                <input ref={(el) => { fileRefs.current[po.id] = el; }} type="file" accept="image/*" className="sr" aria-label={`Photo ${po.label}`} onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void upload(po.id, f);
                  e.target.value = "";
                }} />
              </button>
            );
          })}
        </div>
        <p className="tiny faint">{__TARGET__ === "pwa" ? "Les photos restent sur ton téléphone, nulle part ailleurs." : "Les photos restent privées dans ton appli."}</p>
      </div>
      {[["energie", "Énergie"], ["faim", "Faim maîtrisée"], ["recup", "Récupération"], ["motivation", "Motivation"]].map(([k, label]) => (
        <div key={k} className="field">
          <span>{label}</span>
          <div className="chips">
            {[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" className="chip day" aria-pressed={ratings[k] === v} onClick={() => setRatings((r) => ({ ...r, [k]: v }))}>{v}</button>)}
          </div>
        </div>
      ))}
      {err ? <p className="banner warn">{err}</p> : null}
      <button className="btn btn-red" type="button" disabled={busy !== null} onClick={() => void save()}>
        {busy === "save" ? "Le coach écrit ton bilan…" : "Valider le bilan"}
      </button>
    </Modal>
  );
}

export { weekStart };

function PhotoImg({ id, local, alt }: { id: string; local?: boolean; alt: string }) {
  const url = usePhotoUrl(id, local);
  return url ? <img src={url} alt={alt} loading="lazy" style={{ border: 0 }} /> : <span className="photo-slot">Photo absente de cet appareil</span>;
}
