import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { store, type StoreState } from "../store/store";
import { appDate, hm } from "../lib/dates";

export function useStore(): StoreState {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

/**
 * Date du jour de l'appli (locale), rafraîchie au retour sur l'appli et chaque minute.
 * Avant `startHour` (5 h avec l'option « jour5h »), c'est encore la veille. Surchargée en local pour les tests.
 */
export function useToday(startHour = 0): string {
  const read = () => {
    try {
      const forced = localStorage.getItem("camp-hiver.date");
      if (forced && /^\d{4}-\d{2}-\d{2}$/.test(forced)) return forced;
    } catch {
      /* rien */
    }
    return appDate(new Date(), startHour);
  };
  const [d, setD] = useState(read);
  useEffect(() => {
    const on = () => setD(read());
    on();
    document.addEventListener("visibilitychange", on);
    const t = setInterval(on, 60000);
    return () => {
      document.removeEventListener("visibilitychange", on);
      clearInterval(t);
    };
  }, [startHour]);
  return d;
}

export function nowHM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function n0(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return "–";
  return Math.round(x).toLocaleString("fr-FR");
}

export function d1(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return "–";
  return (Math.round(x * 10) / 10).toFixed(1).replace(".", ",");
}

export function parseNum(s: string): number | null {
  const t = s.replace(",", ".").replace(/\s/g, "");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

// ---------- Toast ----------

let toastSet: ((t: string | null) => void) | null = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(text: string) {
  toastSet?.(text);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastSet?.(null), 2600);
}
export function ToastHost() {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    toastSet = setT;
    return () => {
      toastSet = null;
    };
  }, []);
  return t ? <div className="toast" role="status">{t}</div> : null;
}

// ---------- Icônes ----------

const paths: Record<string, React.ReactNode> = {
  jour: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4M9.5 14.5l5 3.5M14.5 14.5l-5 3.5" />
    </>
  ),
  seance: (
    <>
      <path d="M7 6c0-1.7 1.3-3 3-3h3.5c2.5 0 4.5 2 4.5 4.5V12c0 1.1-.9 2-2 2H8.5A1.5 1.5 0 0 1 7 12.5z" />
      <path d="M7 9h6M8 14v3.5c0 1.4 1.1 2.5 2.5 2.5h3c1.4 0 2.5-1.1 2.5-2.5V14" />
    </>
  ),
  assiette: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
    </>
  ),
  progres: <path d="M4 19h16M5 16l4.5-5 3.5 3 6-7M15 7h4v4" />,
  coach: (
    <>
      <path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4.5 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />
      <path d="M8.5 10.5h7" />
    </>
  ),
  plan: <path d="M5 4h10l4 4v12H5zM14 4v5h5M8.5 13h7M8.5 16.5h5" />,
  reglages: (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  camera: (
    <>
      <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  chev: <path d="M9 6l6 6-6 6" />,
  back: <path d="M15 6l-6 6 6 6" />,
  swap: <path d="M7 7h11l-3-3M17 17H6l3 3" />,
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="1.5" />,
  next: <path d="M6 5.5v13l9-6.5zM18 5v14" />,
  trash: <path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7" />,
  send: <path d="M4 12l16-8-6 16-2.5-6.5z" />,
  link: <path d="M10 14l4-4M8.5 11.5L6 14a3 3 0 0 0 4 4l2.5-2.5M15.5 12.5L18 10a3 3 0 0 0-4-4l-2.5 2.5" />,
};

export function Icon({ name, size = 20, title }: { name: string; size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
      {title ? <title>{title}</title> : null}
      {paths[name]}
    </svg>
  );
}

/** La croix tracée au feutre sur le mur, légèrement différente chaque jour. */
export function MarkerX({ seed }: { seed: number }) {
  const r = (k: number) => {
    const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453;
    return (x - Math.floor(x) - 0.5) * 6;
  };
  const a = `M${8 + r(1)} ${10 + r(2)} Q ${50 + r(3)} ${46 + r(4)} ${92 + r(5)} ${90 + r(6)}`;
  const b = `M${90 + r(7)} ${8 + r(8)} Q ${52 + r(9)} ${52 + r(10)} ${10 + r(11)} ${92 + r(12)}`;
  return (
    <svg className="x" viewBox="0 0 100 100" aria-hidden="true">
      <path d={a} stroke="var(--red)" strokeWidth={13} strokeLinecap="round" fill="none" opacity={0.92} />
      <path d={b} stroke="var(--red)" strokeWidth={13} strokeLinecap="round" fill="none" opacity={0.92} />
    </svg>
  );
}

// ---------- Petits composants ----------

export function Meter({ label, value, target, unit, color, digits = 0 }: { label: string; value: number; target: number; unit: string; color?: "red" | "blue"; digits?: number }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  const over = target > 0 && value > target * 1.1;
  const fmt = (x: number) => (digits ? d1(x) : n0(x));
  return (
    <div className="meter">
      <div className="meter-top">
        <span className="muted">{label}</span>
        <span className="num">
          <b>{fmt(value)}</b> <span className="faint">/ {fmt(target)} {unit}</span>
        </span>
      </div>
      <div className={`bar ${over ? "over" : color ?? ""}`}>
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Check({ on, color }: { on: boolean; color?: "red" | "blue" }) {
  return <span className={`check ${on ? "on" : ""} ${color ?? ""}`}>{on ? <Icon name="check" size={15} /> : null}</span>;
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 100000, id, label, digits = 0 }: {
  value: number | null | undefined; onChange: (v: number | null) => void; step?: number; min?: number; max?: number; id: string; label: string; digits?: number;
}) {
  const [txt, setTxt] = useState(value === null || value === undefined ? "" : fmtIn(value, digits));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setTxt(value === null || value === undefined ? "" : fmtIn(value, digits));
  }, [value, digits]);
  const bump = (dir: number) => {
    const base = value ?? 0;
    const next = Math.min(max, Math.max(min, Math.round((base + dir * step) * 100) / 100));
    onChange(next);
  };
  return (
    <div className="stepper">
      <button type="button" aria-label={`${label} moins`} onClick={() => bump(-1)}>−</button>
      <input
        id={id}
        aria-label={label}
        inputMode="decimal"
        value={txt}
        onFocus={() => (focused.current = true)}
        onChange={(e) => setTxt(e.target.value)}
        onBlur={() => {
          focused.current = false;
          const n = parseNum(txt);
          onChange(n === null ? null : Math.min(max, Math.max(min, n)));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
      />
      <button type="button" aria-label={`${label} plus`} onClick={() => bump(1)}>+</button>
    </div>
  );
}

function fmtIn(v: number, digits: number): string {
  return digits ? String(Math.round(v * 10 ** digits) / 10 ** digits).replace(".", ",") : String(Math.round(v));
}

export function NumInput({ value, onCommit, id, label, placeholder, digits = 1, className = "" }: {
  value: number | null | undefined; onCommit: (v: number | null) => void; id: string; label: string; placeholder?: string; digits?: number; className?: string;
}) {
  const [txt, setTxt] = useState(value === null || value === undefined ? "" : fmtIn(value, digits));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setTxt(value === null || value === undefined ? "" : fmtIn(value, digits));
  }, [value, digits]);
  return (
    <input
      id={id}
      className={`input mono ${className}`}
      aria-label={label}
      inputMode="decimal"
      placeholder={placeholder}
      value={txt}
      onFocus={() => (focused.current = true)}
      onChange={(e) => setTxt(e.target.value)}
      onBlur={() => {
        focused.current = false;
        onCommit(parseNum(txt));
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
    />
  );
}

export function TimeInput({ value, onCommit, id, label }: { value?: string; onCommit: (v: string) => void; id: string; label: string }) {
  return (
    <input
      id={id}
      className="input mono"
      type="time"
      aria-label={label}
      value={value && hm(value) !== null ? value.padStart(5, "0") : ""}
      onChange={(e) => onCommit(e.target.value)}
    />
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div className="veil" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2 className="h2">{title}</h2>
          <button className="icon-btn" type="button" aria-label="Fermer" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Confirm({ text, yes, onYes, onClose, danger }: { text: string; yes: string; onYes: () => void; onClose: () => void; danger?: boolean }) {
  return (
    <Modal title="Confirmer" onClose={onClose}>
      <p>{text}</p>
      <div className="grid2">
        <button className="btn" type="button" onClick={onClose}>Annuler</button>
        <button className={`btn ${danger ? "btn-red" : "btn-ink"}`} type="button" onClick={() => { onYes(); onClose(); }}>{yes}</button>
      </div>
    </Modal>
  );
}

export function go(hash: string) {
  if (location.hash !== "#" + hash) location.hash = hash;
  window.scrollTo({ top: 0 });
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
