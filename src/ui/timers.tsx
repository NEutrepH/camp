import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
// @ts-ignore — module JS repris de Top Chrono (sons synthétisés, rien à télécharger)
import { createSound } from "../lib/sound.js";
import type { Round } from "../data/sessions";
import { Icon } from "./common";

type Sound = { unlock(): void; play(name: string, delay?: number): void; cancelPending(): void; enabled: boolean };
export const sound: Sound = createSound();

// ---------- Garder l'écran allumé ----------

let lock: { release(): Promise<void> } | null = null;
export async function keepAwake(on: boolean) {
  try {
    if (on && !lock) {
      const nav = navigator as unknown as { wakeLock?: { request(t: string): Promise<{ release(): Promise<void> }> } };
      lock = (await nav.wakeLock?.request("screen")) ?? null;
    } else if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch {
    lock = null;
  }
}

// ---------- Minuteur de repos ----------

interface RestState {
  end: number;
  total: number;
  label: string;
}
let rest: RestState | null = null;
const restListeners = new Set<() => void>();
const emitRest = () => restListeners.forEach((f) => f());
let restTimers: ReturnType<typeof setTimeout>[] = [];

export const restTimer = {
  start(seconds: number, label: string) {
    sound.unlock();
    rest = { end: Date.now() + seconds * 1000, total: seconds, label };
    for (const t of restTimers) clearTimeout(t);
    sound.cancelPending();
    restTimers = [];
    for (const k of [3, 2, 1]) if (seconds > k) sound.play("pip", seconds - k);
    sound.play("work", seconds);
    restTimers.push(setTimeout(() => restTimer.stop(), seconds * 1000 + 1500));
    emitRest();
  },
  add(seconds: number) {
    if (!rest) return;
    const left = Math.max(0, rest.end - Date.now()) / 1000 + seconds;
    restTimer.start(left, rest.label);
  },
  stop() {
    rest = null;
    for (const t of restTimers) clearTimeout(t);
    restTimers = [];
    sound.cancelPending();
    emitRest();
  },
};

function useRest(): RestState | null {
  return useSyncExternalStore(
    (f) => {
      restListeners.add(f);
      return () => restListeners.delete(f);
    },
    () => rest,
  );
}

export function RestBar() {
  const r = useRest();
  const [, tick] = useState(0);
  useEffect(() => {
    if (!r) return;
    const t = setInterval(() => tick((x) => x + 1), 250);
    return () => clearInterval(t);
  }, [r]);
  if (!r) return null;
  const left = Math.max(0, Math.ceil((r.end - Date.now()) / 1000));
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className="restbar" role="timer" aria-live="off">
      <div className="restbar-in">
        <div className="grow">
          <div className="restbar-t">{left > 0 ? `${mm}:${ss}` : "Go"}</div>
          <div className="tiny" style={{ opacity: 0.75 }}>{left > 0 ? `Repos · ${r.label}` : "Série suivante"}</div>
        </div>
        <button className="btn btn-s" type="button" onClick={() => restTimer.add(30)}>+30 s</button>
        <button className="btn btn-s" type="button" onClick={() => restTimer.stop()}>Passer</button>
      </div>
    </div>
  );
}

// ---------- Lecteur de rounds (boxe, corde, fractionné) ----------

interface Phase {
  kind: "prep" | "work" | "rest";
  secs: number;
  label: string;
  cue: string;
  next?: string;
}

export function expandRounds(rounds: Round[]): Phase[] {
  const out: Phase[] = [{ kind: "prep", secs: 10, label: "En place", cue: "Mets-toi en garde." }];
  rounds.forEach((r, ri) => {
    const n = r.repeat ?? 1;
    for (let i = 0; i < n; i++) {
      out.push({ kind: "work", secs: r.work, label: n > 1 ? `${r.label} ${i + 1}/${n}` : r.label, cue: r.cue });
      const last = ri === rounds.length - 1 && i === n - 1;
      if (r.rest > 0 && !last) out.push({ kind: "rest", secs: r.rest, label: "Récup", cue: "Respire par le nez, épaules relâchées." });
    }
  });
  for (let i = 0; i < out.length; i++) {
    const nx = out.slice(i + 1).find((p) => p.kind === "work");
    if (nx) out[i].next = nx.label;
  }
  return out;
}

export function totalSecs(rounds: Round[]): number {
  return expandRounds(rounds).reduce((s, p) => s + p.secs, 0);
}

export function RoundPlayer({ title, rounds, onClose, onDone }: { title: string; rounds: Round[]; onClose: () => void; onDone: (workDone: number) => void }) {
  const phases = useRef(expandRounds(rounds)).current;
  const [i, setI] = useState(0);
  const [running, setRunning] = useState(true);
  const [left, setLeft] = useState(phases[0].secs);
  const endRef = useRef(Date.now() + phases[0].secs * 1000);
  const remainRef = useRef(phases[0].secs * 1000);
  const workDone = useRef(0);
  const finished = useRef(false);

  const schedule = (phaseIdx: number, ms: number) => {
    sound.cancelPending();
    const secs = ms / 1000;
    for (const k of [3, 2, 1]) if (secs > k + 0.05) sound.play("pip", secs - k);
    const nxt = phases[phaseIdx + 1];
    if (nxt) sound.play(nxt.kind === "work" ? "work" : "rest", secs);
    else sound.play("done", secs);
  };

  useEffect(() => {
    void keepAwake(true);
    sound.unlock();
    sound.play("prep");
    schedule(0, phases[0].secs * 1000);
    return () => {
      sound.cancelPending();
      void keepAwake(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const ms = endRef.current - Date.now();
      if (ms <= 0) {
        const cur = phases[i];
        if (cur.kind === "work") workDone.current += 1;
        if (i + 1 >= phases.length) {
          if (!finished.current) {
            finished.current = true;
            setRunning(false);
            setLeft(0);
            onDone(workDone.current);
          }
          return;
        }
        const ni = i + 1;
        endRef.current = Date.now() + phases[ni].secs * 1000 + ms;
        setI(ni);
        setLeft(phases[ni].secs);
        schedule(ni, endRef.current - Date.now());
      } else {
        setLeft(Math.ceil(ms / 1000));
      }
    }, 200);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, i]);

  const toggle = () => {
    sound.unlock();
    if (running) {
      remainRef.current = Math.max(0, endRef.current - Date.now());
      sound.cancelPending();
      setRunning(false);
    } else {
      endRef.current = Date.now() + remainRef.current;
      schedule(i, remainRef.current);
      setRunning(true);
    }
  };

  const skip = () => {
    sound.unlock();
    if (phases[i].kind === "work") workDone.current += 1;
    if (i + 1 >= phases.length) {
      finished.current = true;
      sound.cancelPending();
      setRunning(false);
      setLeft(0);
      onDone(workDone.current);
      return;
    }
    const ni = i + 1;
    endRef.current = Date.now() + phases[ni].secs * 1000;
    remainRef.current = phases[ni].secs * 1000;
    setI(ni);
    setLeft(phases[ni].secs);
    if (running) schedule(ni, phases[ni].secs * 1000);
  };

  const ph = phases[i];
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  const totalWork = phases.filter((p) => p.kind === "work").length;
  const idxWork = phases.slice(0, i + 1).filter((p) => p.kind === "work").length;
  const prog = ph.secs ? 1 - left / ph.secs : 1;

  return (
    <div className={`player ${ph.kind}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="player-top">
        <div>
          <div className="label" style={{ color: "inherit", opacity: 0.8 }}>{title}</div>
          <div className="small" style={{ opacity: 0.8 }}>{finished.current ? "Terminé" : `Bloc ${Math.max(1, idxWork)} sur ${totalWork}`}</div>
        </div>
        <button className="btn btn-s" type="button" onClick={onClose}>Quitter</button>
      </div>
      <div className="player-mid">
        <div className="player-phase">{finished.current ? "Séance finie" : ph.label}</div>
        <div className="player-time" aria-live="off">{finished.current ? "FIN" : `${mm}:${ss}`}</div>
        <div className="player-bar"><i style={{ width: `${Math.round(prog * 100)}%` }} /></div>
        <p className="player-cue">{finished.current ? "Bien joué. Note ton effort en sortant." : ph.cue}</p>
        {ph.next && !finished.current ? <p className="player-next">Ensuite : {ph.next}</p> : null}
      </div>
      <div className="player-ctrl">
        <button className="btn" type="button" onClick={onClose} aria-label="Arrêter"><Icon name="stop" /></button>
        {finished.current ? (
          <button className="btn btn-main" type="button" onClick={onClose}>Fermer</button>
        ) : (
          <button className="btn btn-main" type="button" onClick={toggle}>
            <Icon name={running ? "pause" : "play"} /> {running ? "Pause" : "Reprendre"}
          </button>
        )}
        <button className="btn" type="button" onClick={skip} aria-label="Phase suivante" disabled={finished.current}><Icon name="next" /></button>
      </div>
    </div>
  );
}
