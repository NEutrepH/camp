// Carte du corps, face et dos : chaque muscle se colore selon une valeur entre 0 et 1.
// Dessin schématique (formes arrondies séparées par un filet), même mannequin des deux côtés.
import React from "react";
import type { Muscle } from "../data/muscles";
import { MUSCLE_LABEL } from "../data/muscles";

type Shape =
  | { k: "e"; cx: number; cy: number; rx: number; ry: number; rot?: number }
  | { k: "r"; x: number; y: number; w: number; h: number; r?: number }
  | { k: "p"; d: string };

type Part = { m: Muscle | null; s: Shape };

const W = 160;
const mx = (x: number) => W - x;

function mirror(s: Shape): Shape {
  if (s.k === "e") return { ...s, cx: mx(s.cx), rot: s.rot ? -s.rot : undefined };
  if (s.k === "r") return { ...s, x: mx(s.x + s.w) };
  return { k: "p", d: s.d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, a, b) => `${mx(Number(a))},${b}`) };
}

function both(m: Muscle | null, s: Shape): Part[] {
  return [{ m, s }, { m, s: mirror(s) }];
}

const HEAD: Part[] = [
  { m: null, s: { k: "e", cx: 80, cy: 22, rx: 13, ry: 16 } },
  { m: null, s: { k: "r", x: 73, y: 36, w: 14, h: 10, r: 3 } },
];
const LIMBS_NEUTRAL: Part[] = [
  ...both(null, { k: "e", cx: 39, cy: 152, rx: 5, ry: 6 }),
  ...both(null, { k: "e", cx: 69, cy: 211, rx: 6, ry: 5 }),
  ...both(null, { k: "e", cx: 68, cy: 284, rx: 8, ry: 4 }),
];

const FRONT: Part[] = [
  ...HEAD,
  ...both("trapezes", { k: "p", d: "M73,42 L61,51 L73,51 Z" }),
  ...both("epaules_lat", { k: "e", cx: 49, cy: 61, rx: 8, ry: 12 }),
  ...both("epaules_av", { k: "e", cx: 59, cy: 60, rx: 7, ry: 11 }),
  ...both("pecs", { k: "p", d: "M64,52 Q79,49 79,56 L79,79 Q68,83 61,74 Q59,62 64,52 Z" }),
  ...both("biceps", { k: "e", cx: 47, cy: 88, rx: 7, ry: 15 }),
  ...both("avant_bras", { k: "e", cx: 42, cy: 125, rx: 6, ry: 19, rot: 8 }),
  ...both("obliques", { k: "p", d: "M61,80 Q66,85 70,86 L70,126 Q62,122 60,110 Z" }),
  ...both("abdos", { k: "r", x: 72, y: 84, w: 7, h: 12, r: 3 }),
  ...both("abdos", { k: "r", x: 72, y: 98, w: 7, h: 12, r: 3 }),
  ...both("abdos", { k: "r", x: 72, y: 112, w: 7, h: 12, r: 3 }),
  { m: "abdos", s: { k: "r", x: 72, y: 126, w: 16, h: 11, r: 4 } },
  ...both("quadriceps", { k: "e", cx: 68, cy: 172, rx: 10, ry: 31 }),
  ...both("adducteurs", { k: "e", cx: 77.5, cy: 160, rx: 3.5, ry: 17 }),
  ...both("mollets", { k: "e", cx: 67, cy: 246, rx: 6, ry: 21 }),
  ...LIMBS_NEUTRAL,
];

const BACK: Part[] = [
  ...HEAD,
  ...both("epaules_lat", { k: "e", cx: 49, cy: 61, rx: 8, ry: 12 }),
  ...both("epaules_ar", { k: "e", cx: 59, cy: 60, rx: 7, ry: 10 }),
  ...both("haut_dos", { k: "r", x: 65, y: 62, w: 13, h: 22, r: 4 }),
  ...both("dorsaux", { k: "p", d: "M60,72 Q57,98 67,122 L77,118 L77,88 Q70,84 60,72 Z" }),
  { m: "trapezes", s: { k: "p", d: "M80,40 L99,52 L80,82 L61,52 Z" } },
  ...both("triceps", { k: "e", cx: 47, cy: 88, rx: 7, ry: 15 }),
  ...both("avant_bras", { k: "e", cx: 42, cy: 125, rx: 6, ry: 19, rot: 8 }),
  { m: "lombaires", s: { k: "r", x: 71, y: 104, w: 18, h: 22, r: 5 } },
  ...both("fessiers", { k: "e", cx: 70, cy: 141, rx: 10, ry: 12 }),
  ...both("ischios", { k: "e", cx: 68, cy: 181, rx: 9.5, ry: 25 }),
  ...both("mollets", { k: "e", cx: 67, cy: 240, rx: 8, ry: 20 }),
  ...LIMBS_NEUTRAL,
];

function ShapeEl({ s, ...rest }: { s: Shape } & React.SVGProps<SVGElement>) {
  if (s.k === "e") {
    return <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={s.rot ? `rotate(${s.rot} ${s.cx} ${s.cy})` : undefined} {...(rest as React.SVGProps<SVGEllipseElement>)} />;
  }
  if (s.k === "r") return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r ?? 0} {...(rest as React.SVGProps<SVGRectElement>)} />;
  return <path d={s.d} {...(rest as React.SVGProps<SVGPathElement>)} />;
}

export type MapTone = "red" | "ink" | "blue";

export function BodyMap({ values, tone = "red", selected, onSelect, compact }: {
  values: Partial<Record<Muscle, number>>;
  tone?: MapTone;
  selected?: Muscle | null;
  onSelect?: (m: Muscle) => void;
  compact?: boolean;
}) {
  const color = tone === "red" ? "var(--red)" : tone === "blue" ? "var(--blue)" : "var(--ink)";
  const fig = (parts: Part[], dx: number, label: string) => (
    <g transform={`translate(${dx} 0)`}>
      {parts.map((p, i) => {
        const v = p.m ? Math.max(0, Math.min(1, values[p.m] ?? 0)) : 0;
        const isSel = !!p.m && p.m === selected;
        return (
          <g key={i} onClick={p.m && onSelect ? () => onSelect(p.m!) : undefined} style={{ cursor: p.m && onSelect ? "pointer" : undefined }}>
            {p.m ? <title>{MUSCLE_LABEL[p.m]}</title> : null}
            <ShapeEl s={p.s} fill={p.m ? "var(--line-2)" : "var(--line)"} stroke="var(--sheet)" strokeWidth={1.6} />
            {v > 0.04 ? <ShapeEl s={p.s} fill={color} fillOpacity={0.15 + 0.85 * v} stroke="none" /> : null}
            {isSel ? <ShapeEl s={p.s} fill="none" stroke="var(--ink)" strokeWidth={2} /> : null}
          </g>
        );
      })}
      {!compact ? <text x={80} y={304} textAnchor="middle" className="map-label">{label}</text> : null}
    </g>
  );
  return (
    <svg className="bodymap" viewBox={`0 0 ${W * 2 + 10} ${compact ? 292 : 312}`} role="img" aria-label="Carte des muscles, face et dos">
      {fig(FRONT, 0, "FACE")}
      {fig(BACK, W + 10, "DOS")}
    </svg>
  );
}
