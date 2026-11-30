// Base d'aliments, comme OpenNutriTracker :
// - Ciqual 2025 (Anses, Licence Ouverte) pour les aliments de base, en local et hors ligne ;
// - Open Food Facts (ODbL) pour les produits du commerce : recherche texte par
//   Search-a-licious, code-barres par l'API v2 (qui donne aussi les valeurs nutritionnelles).
// Rien n'est envoyé d'autre que le texte cherché ou le code-barres.

export interface Per100 {
  kcal: number;
  p: number;
  c: number;
  f: number;
  fib?: number;
}

export interface FoodRef {
  key: string;
  name: string;
  brand?: string;
  src: "ciqual" | "off" | "perso";
  code?: string;
  group?: string;
  per100?: Per100;
  servingG?: number;
  quantity?: string;
  fav?: boolean;
  used?: number;
  count?: number;
}

// ---------- Ciqual ----------

type CiqualRow = [string, string, string, number, number, number, number, number];
let ciqual: Promise<FoodRef[]> | null = null;

export function loadCiqual(): Promise<FoodRef[]> {
  if (!ciqual) {
    ciqual = fetch("data/ciqual.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { items: CiqualRow[] }) =>
        d.items.map(([code, name, group, kcal, p, c, f, fib]) => ({
          key: `ciqual:${code}`, name, group, src: "ciqual" as const, code, per100: { kcal, p, c, f, fib },
        })),
      )
      .catch((e) => {
        ciqual = null;
        throw e;
      });
  }
  return ciqual;
}

export function norm(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").trim();
}

/** Recherche locale : tous les mots doivent apparaître ; les noms courts et les débuts de nom passent devant. */
export function searchLocal(items: FoodRef[], q: string, limit = 25): FoodRef[] {
  const words = norm(q).split(" ").filter((w) => w.length > 1);
  if (!words.length) return [];
  const scored: { x: FoodRef; s: number }[] = [];
  for (const x of items) {
    const n = norm(x.name);
    let ok = true;
    let s = 0;
    for (const w of words) {
      const i = n.indexOf(w);
      if (i < 0) {
        ok = false;
        break;
      }
      s += i === 0 ? 0 : n[i - 1] === " " ? 3 : 8;
    }
    if (!ok) continue;
    s += n.length / 12;
    if (/\bcru\b|\bnature\b/.test(n)) s -= 1.5;
    if (/\bpreemballe\b|\bappertise\b|\bsurgele\b/.test(n)) s += 1;
    scored.push({ x, s });
  }
  return scored.sort((a, b) => a.s - b.s).slice(0, limit).map((y) => y.x);
}

// ---------- Open Food Facts ----------

const OFF_FIELDS = "code,product_name,product_name_fr,product_name_nl,product_name_en,brands,serving_quantity,quantity,popularity_key";

function pickName(x: Record<string, unknown>): string {
  return String(x.product_name_fr || x.product_name || x.product_name_en || x.product_name_nl || "").trim();
}

function pickBrand(x: Record<string, unknown>): string | undefined {
  const b = x.brands;
  const first = Array.isArray(b) ? b[0] : typeof b === "string" ? b.split(",")[0] : undefined;
  return first ? String(first).replace(/^[a-z]{2}:/, "").trim() || undefined : undefined;
}

/** Recherche de produits. Les résultats n'ont pas encore leurs valeurs : elles arrivent au toucher. */
export async function searchOFF(q: string, signal?: AbortSignal): Promise<FoodRef[]> {
  const query = q.trim();
  if (query.length < 2) return [];
  let hits: Record<string, unknown>[] = [];
  try {
    const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(query)}&langs=fr,en,nl&page_size=40&fields=${OFF_FIELDS}`;
    const r = await fetch(url, { signal });
    if (!r.ok) throw new Error(String(r.status));
    hits = ((await r.json()) as { hits?: Record<string, unknown>[] }).hits ?? [];
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&json=1&page_size=30&fields=${OFF_FIELDS},nutriments`;
    const r = await fetch(url, { signal });
    if (!r.ok) throw new Error("Open Food Facts ne répond pas.");
    hits = ((await r.json()) as { products?: Record<string, unknown>[] }).products ?? [];
  }
  // Re-classement à la OpenNutriTracker : pertinence et popularité mélangées.
  const pop = [...hits].sort((a, b) => Number(b.popularity_key ?? 0) - Number(a.popularity_key ?? 0));
  const rankPop = new Map(pop.map((x, i) => [x, i]));
  const ranked = hits
    .map((x, i) => ({ x, s: i * 0.6 + (rankPop.get(x) ?? i) * 0.4 }))
    .sort((a, b) => a.s - b.s)
    .map((y) => y.x);
  const out: FoodRef[] = [];
  const seen = new Set<string>();
  for (const x of ranked) {
    const name = pickName(x);
    const code = String(x.code ?? "");
    if (!name || !code || seen.has(code)) continue;
    seen.add(code);
    const n = (x as { nutriments?: Record<string, number> }).nutriments;
    out.push({
      key: `off:${code}`, name, brand: pickBrand(x), src: "off", code,
      servingG: Number(x.serving_quantity) || undefined, quantity: x.quantity ? String(x.quantity) : undefined,
      per100: n ? per100From(n) ?? undefined : undefined,
    });
    if (out.length >= 20) break;
  }
  return out;
}

function per100From(n: Record<string, number | string>): Per100 | null {
  const num = (k: string) => {
    const v = Number(n[k]);
    return Number.isFinite(v) ? v : null;
  };
  let kcal = num("energy-kcal_100g");
  if (kcal === null) {
    const kj = num("energy_100g") ?? num("energy-kj_100g");
    if (kj !== null) kcal = kj / 4.184;
  }
  const p = num("proteins_100g");
  if (kcal === null || p === null) return null;
  return {
    kcal: Math.round(kcal),
    p: Math.round(p * 10) / 10,
    c: Math.round((num("carbohydrates_100g") ?? 0) * 10) / 10,
    f: Math.round((num("fat_100g") ?? 0) * 10) / 10,
    fib: num("fiber_100g") ?? undefined,
  };
}

const productCache = new Map<string, FoodRef | null>();

/** Fiche d'un produit (code-barres) avec ses valeurs pour 100 g ; null s'il est inconnu. */
export async function getOFFProduct(code: string, signal?: AbortSignal): Promise<FoodRef | null> {
  const clean = code.replace(/\D/g, "");
  if (productCache.has(clean)) return productCache.get(clean)!;
  const url = `https://world.openfoodfacts.org/api/v2/product/${clean}?fields=product_name,product_name_fr,product_name_nl,product_name_en,brands,nutriments,serving_quantity,serving_size,quantity`;
  const r = await fetch(url, { signal });
  if (r.status === 404) {
    productCache.set(clean, null);
    return null;
  }
  if (!r.ok) throw new Error("Open Food Facts ne répond pas.");
  const d = (await r.json()) as { status?: number; product?: Record<string, unknown> };
  if (!d.product || d.status === 0) {
    productCache.set(clean, null);
    return null;
  }
  const p = d.product;
  const ref: FoodRef = {
    key: `off:${clean}`, name: pickName(p) || `Produit ${clean}`, brand: pickBrand(p), src: "off", code: clean,
    per100: per100From((p.nutriments ?? {}) as Record<string, number>) ?? undefined,
    servingG: Number(p.serving_quantity) || undefined, quantity: p.quantity ? String(p.quantity) : undefined,
  };
  productCache.set(clean, ref);
  return ref;
}

// ---------- Récents et favoris (sur le téléphone) ----------

const RECENT_KEY = "camp-hiver.foods";

export function readRecents(): FoodRef[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function writeRecents(list: FoodRef[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 120)));
  } catch {
    /* plein : tant pis pour l'historique */
  }
}

export function rememberFood(ref: FoodRef) {
  const list = readRecents();
  const prev = list.find((x) => x.key === ref.key);
  const next: FoodRef = { ...prev, ...ref, fav: prev?.fav ?? ref.fav, used: Date.now(), count: (prev?.count ?? 0) + 1 };
  writeRecents([next, ...list.filter((x) => x.key !== ref.key)]);
}

export function toggleFav(ref: FoodRef): boolean {
  const list = readRecents();
  const prev = list.find((x) => x.key === ref.key);
  const fav = !prev?.fav;
  const next: FoodRef = { ...(prev ?? ref), ...ref, fav, used: prev?.used ?? Date.now() };
  writeRecents([next, ...list.filter((x) => x.key !== ref.key)]);
  return fav;
}

export function macrosFor(per100: Per100, grams: number) {
  const k = grams / 100;
  return { kcal: Math.round(per100.kcal * k), p: Math.round(per100.p * k * 10) / 10, c: Math.round(per100.c * k * 10) / 10, f: Math.round(per100.f * k * 10) / 10 };
}

export function isBarcode(s: string): boolean {
  return /^\d{8}$|^\d{12,14}$/.test(s.replace(/\s/g, ""));
}
