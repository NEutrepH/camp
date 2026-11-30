// Récupération musculaire : carte du corps, muscles encore cramés, conseil pour la séance du jour.
import React, { useMemo, useState } from "react";
import type { StoreState } from "../store/store";
import { planDay, weekStart, weekOf } from "../engine/plan";
import { stimuli, fatigueAt, stateOf, hoursUntilReady, weekSets, daysSinceTrained, sessionMuscles, STATE_LABEL, type Stimulus, type MuscleMap } from "../engine/recovery";
import { MUSCLES, MUSCLE_LABEL, type Muscle } from "../data/muscles";
import { BodyMap } from "./BodyMap";

export function useRecovery(s: StoreState, today: string): { list: Stimulus[]; fatigue: MuscleMap; now: number } {
  return useMemo(() => {
    const p = s.profile!;
    const list = stimuli(s.days, (date, day) => planDay(date, p, day).sessionId, today);
    const now = Date.now();
    return { list, fatigue: fatigueAt(list, now), now };
  }, [s.rev, today]); // eslint-disable-line react-hooks/exhaustive-deps
}

function pct(v: number) {
  return `${Math.round(v * 100)} %`;
}

function fmtH(h: number): string {
  if (h <= 0) return "maintenant";
  if (h < 24) return `dans ${h} h`;
  const d = Math.round(h / 24);
  return `dans ${d} jour${d > 1 ? "s" : ""}`;
}

export function listByState(f: MuscleMap, state: "crame" | "recup"): Muscle[] {
  return MUSCLES.filter((m) => stateOf(f[m.id]) === state).sort((a, b) => f[b.id] - f[a.id]).map((m) => m.id);
}

const LEGS: Muscle[] = ["quadriceps", "ischios", "fessiers", "adducteurs", "mollets"];
const SHOULDERS: Muscle[] = ["epaules_av", "epaules_lat", "epaules_ar"];

/** Le conseil du jour, à la manière du « RecoveryHint » d'openGym. */
export function recoveryHint(kind: string, exIds: string[], f: MuscleMap): { level: "ok" | "warn" | "stop"; text: string } {
  const names = (ms: Muscle[]) => ms.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(", ");
  if (kind === "boxe") {
    const sh = SHOULDERS.filter((m) => f[m] > 0.5);
    if (sh.length) return { level: "warn", text: `Épaules encore chargées (${names(sh)}) : 10 minutes d'échauffement des épaules, et retiens tes coups sur le sac.` };
    return { level: "ok", text: "Épaules prêtes : tu peux y aller franchement." };
  }
  if (kind !== "muscu" && kind !== "jourj") return { level: "ok", text: "Séance légère pour les muscles : elle aide à récupérer." };
  const target = sessionMuscles(exIds);
  const fried = target.filter((m) => f[m] > 0.5);
  const tired = target.filter((m) => f[m] >= 0.25 && f[m] <= 0.5);
  if (!fried.length && !tired.length) return { level: "ok", text: "Tous les muscles de cette séance sont prêts. Vise tes charges conseillées." };
  if (fried.length >= Math.ceil(target.length / 2)) {
    return { level: "stop", text: `La moitié des muscles de cette séance sont encore cramés (${names(fried)}). Prends la version express ou décale d'un jour : tu progresseras plus en arrivant frais.` };
  }
  if (fried.length) {
    const legs = fried.some((m) => LEGS.includes(m));
    return { level: "warn", text: `Encore cramés : ${names(fried)}. ${legs ? "Fais le haut du corps d'abord" : "Commence par les exercices qui ne les sollicitent pas"}, et garde une rep de plus en réserve sur ceux qui les travaillent.` };
  }
  return { level: "ok", text: `Encore un peu de fatigue (${names(tired)}) : charges normales, échauffement un peu plus long.` };
}

export function RecoveryCard({ s, today, kind, exIds, done }: { s: StoreState; today: string; kind: string; exIds: string[]; done?: boolean }) {
  const { list, fatigue, now } = useRecovery(s, today);
  const fried = listByState(fatigue, "crame");
  let hint = recoveryHint(kind, exIds, fatigue);
  if (done) {
    const worst = fried[0] ?? listByState(fatigue, "recup")[0];
    hint = {
      level: "ok",
      text: worst
        ? `Séance faite. Le plus chargé : ${MUSCLE_LABEL[worst].toLowerCase()}, prêt ${fmtH(hoursUntilReady(list, worst, now))}. Protéines et sommeil font le reste.`
        : "Séance faite. Rien de vraiment chargé : la récup sera rapide.",
    };
  }
  return (
    <section className={`sheet ${hint.level === "ok" ? "corner-blue" : "corner-red"} stack-s`}>
      <div className="row-top" style={{ gap: 12 }}>
        <div style={{ width: 128, flexShrink: 0 }}>
          <BodyMap values={fatigue} compact />
        </div>
        <div className="grow stack-s">
          <span className="label">Récup musculaire</span>
          <p className="small"><b>{fried.length ? `Cramés : ${fried.slice(0, 3).map((m) => MUSCLE_LABEL[m].toLowerCase()).join(", ")}${fried.length > 3 ? "…" : ""}` : "Aucun muscle cramé."}</b></p>
          <p className={`small ${hint.level === "ok" ? "muted" : hint.level === "stop" ? "red" : ""}`}>{hint.text}</p>
        </div>
      </div>
    </section>
  );
}

type Mode = "recup" | "volume" | "oublies";

export function RecoverySection({ s, today }: { s: StoreState; today: string }) {
  const { list, fatigue, now } = useRecovery(s, today);
  const [mode, setMode] = useState<Mode>("recup");
  const [sel, setSel] = useState<Muscle | null>(null);
  const vol = weekSets(list, weekStart(Math.max(1, weekOf(today))));
  const since = daysSinceTrained(list, now);
  const values: Partial<Record<Muscle, number>> = {};
  for (const m of MUSCLES) {
    values[m.id] = mode === "recup" ? fatigue[m.id] : mode === "volume" ? Math.min(1, vol[m.id] / 12) : since[m.id] === null ? 1 : Math.min(1, Math.max(0, (since[m.id]! - 3) / 9));
  }
  const rows = [...MUSCLES].sort((a, b) => (values[b.id] ?? 0) - (values[a.id] ?? 0));
  const detail = (m: Muscle) => {
    if (mode === "recup") {
      const st = stateOf(fatigue[m]);
      return `${pct(fatigue[m])} · ${STATE_LABEL[st]}${st === "pret" ? "" : ` · prêt ${fmtH(hoursUntilReady(list, m, now))}`}`;
    }
    if (mode === "volume") return `${String(Math.round(vol[m] * 10) / 10).replace(".", ",")} séries cette semaine`;
    return since[m] === null ? "pas travaillé ces 5 dernières semaines" : `dernière fois il y a ${Math.round(since[m]!)} j`;
  };
  return (
    <section className="sheet stack">
      <div className="section-head">
        <h2 className="h2">Tes muscles</h2>
        <span className="tiny muted">Touche un muscle</span>
      </div>
      <div className="chips">
        <button type="button" className="chip" aria-pressed={mode === "recup"} onClick={() => setMode("recup")}>Encore cramés</button>
        <button type="button" className="chip" aria-pressed={mode === "volume"} onClick={() => setMode("volume")}>Volume de la semaine</button>
        <button type="button" className="chip" aria-pressed={mode === "oublies"} onClick={() => setMode("oublies")}>Oubliés</button>
      </div>
      <BodyMap values={values} tone={mode === "recup" ? "red" : mode === "volume" ? "ink" : "blue"} selected={sel} onSelect={setSel} />
      {sel ? <p className="small"><b>{MUSCLE_LABEL[sel]}</b> : {detail(sel)}</p> : null}
      <p className="tiny faint">
        {mode === "recup"
          ? "Plus c'est rouge, plus le muscle est encore fatigué. Calcul d'après tes séries des derniers jours, avec un temps de récupération propre à chaque muscle (24 h pour les bras, 48 h pour les jambes)."
          : mode === "volume"
            ? "Séries dures de la semaine. Repère : 6 à 12 séries par muscle et par semaine pour progresser en débutant."
            : "Plus c'est bleu, plus ça fait longtemps que le muscle n'a pas travaillé."}
      </p>
      <div className="list">
        {rows.slice(0, 8).map((m) => (
          <button key={m.id} type="button" className="pick" onClick={() => setSel(m.id)} style={{ padding: "8px 0" }}>
            <span className="grow small">{m.label}<br /><span className="tiny muted">{detail(m.id)}</span></span>
            <span className="bar" style={{ width: 90, flexShrink: 0 }}><i style={{ width: `${Math.round((values[m.id] ?? 0) * 100)}%`, background: mode === "recup" ? "var(--red)" : mode === "volume" ? "var(--ink)" : "var(--blue)" }} /></span>
          </button>
        ))}
      </div>
      <p className="tiny faint">Modèle de fatigue repris du principe d'openGym (séries dures, demi-vie par muscle).</p>
    </section>
  );
}
