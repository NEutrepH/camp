// Estimation des calories d'un repas, depuis une photo ou une description.
import { getSample, toJpeg } from "./claude";

export interface EstimateItem {
  nom: string;
  grammes: number;
  kcal: number;
  proteines: number;
  glucides: number;
  lipides: number;
}

export interface Estimate {
  items: EstimateItem[];
  confiance: "faible" | "moyenne" | "haute";
  remarque: string;
}

const FORMAT = `Réponds uniquement avec ce JSON, sans autre texte :
{"aliments":[{"nom":"riz basmati cuit","grammes":180,"kcal":230,"proteines":5,"glucides":50,"lipides":1}],"confiance":"moyenne","remarque":"une phrase courte"}
"confiance" vaut "faible", "moyenne" ou "haute". "remarque" dit en une phrase ce qui fait le plus varier l'estimation (huile, sauce, portion cachée) ou donne un conseil pour une sèche.`;

function num(x: unknown, max: number): number {
  const n = Number(x);
  return Number.isFinite(n) && n >= 0 ? Math.min(max, n) : 0;
}

function clean(raw: unknown): Estimate {
  const r = (raw ?? {}) as { aliments?: unknown[]; confiance?: string; remarque?: string };
  const items = (Array.isArray(r.aliments) ? r.aliments : [])
    .map((a) => {
      const x = (a ?? {}) as Record<string, unknown>;
      return {
        nom: String(x.nom ?? "Aliment").slice(0, 60),
        grammes: Math.round(num(x.grammes, 3000)),
        kcal: Math.round(num(x.kcal, 4000)),
        proteines: Math.round(num(x.proteines, 300)),
        glucides: Math.round(num(x.glucides, 600)),
        lipides: Math.round(num(x.lipides, 300)),
      };
    })
    .filter((x) => x.kcal > 0 || x.grammes > 0)
    .slice(0, 12);
  const c = r.confiance === "haute" || r.confiance === "faible" ? r.confiance : "moyenne";
  return { items, confiance: c, remarque: String(r.remarque ?? "").slice(0, 240) };
}

export async function estimateFromPhoto(file: Blob, hint: string, signal?: AbortSignal): Promise<Estimate> {
  const sample = await getSample();
  if (!sample) throw { code: "sampling_disabled" };
  const img = await toJpeg(file);
  const prompt = `Tu estimes ce que contient un repas à partir d'une photo, pour quelqu'un en sèche qui suit ses calories (il a une balance de cuisine, mais pas toujours le temps de peser).
${hint ? `Précision de la personne : « ${hint.slice(0, 200)} ».\n` : ""}Repère chaque aliment visible et estime son poids en grammes avec les repères de la photo (assiette plate d'environ 26 cm, couverts, main, emballage). Compte l'huile et les sauces probables. Si un emballage montre les valeurs nutritionnelles, utilise-les.
Si la photo ne montre pas de nourriture, renvoie une liste vide et dis-le dans "remarque".
${FORMAT}`;
  const raw = await sample.json(prompt, { images: [img], modelTier: "default", effort: "medium", signal });
  return clean(raw);
}

export async function estimateFromText(text: string, signal?: AbortSignal): Promise<Estimate> {
  const sample = await getSample();
  if (!sample) throw { code: "sampling_disabled" };
  const prompt = `Tu estimes les calories d'un repas décrit par quelqu'un en sèche. Description : « ${text.slice(0, 400)} ».
Prends des portions réalistes quand la quantité n'est pas donnée, et compte l'huile et les sauces probables.
${FORMAT}`;
  const raw = await sample.json(prompt, { modelTier: "default", effort: "low", signal });
  return clean(raw);
}

export function sumEstimate(items: EstimateItem[]) {
  return items.reduce(
    (s, x) => ({ kcal: s.kcal + x.kcal, p: s.p + x.proteines, c: s.c + x.glucides, f: s.f + x.lipides }),
    { kcal: 0, p: 0, c: 0, f: 0 },
  );
}
