// Accès aux capacités de Claude depuis la page (sample = demander à Claude, assets = photos).

export interface SampleTool {
  name: string;
  description: string;
  inputSchema?: { type: "object"; properties?: Record<string, unknown>; required?: string[] };
  execute(input: Record<string, unknown>, ctx: { signal: AbortSignal }): unknown;
}

export interface SampleOptions {
  onText?: (u: { text: string; delta: string }) => void;
  signal?: AbortSignal;
  images?: Blob[];
  modelTier?: "default" | "complex" | "quick";
  effort?: "low" | "medium" | "high";
  cache?: boolean;
  tools?: SampleTool[];
}

export type SampleInput = string | { role: "user" | "assistant"; content: string }[];

export interface SampleFn {
  (input: SampleInput, opts?: SampleOptions): Promise<{ text: string; truncated: boolean }>;
  json<T = unknown>(input: SampleInput, opts?: SampleOptions): Promise<T>;
  limits(): Promise<{ maxPromptBytes: number; images?: { maxCount: number; maxInputBytes: number; mediaTypes: string[] }; tools?: { maxCount: number } }>;
}

export interface AssetsApi {
  upload(blob: Blob, opts?: { type?: string }): Promise<{ id: string; url: string; sizeBytes: number; contentType: string }>;
  delete(ref: string): Promise<{ deleted: boolean }>;
}

type ClaudeWin = { claude?: { use(name: string): Promise<unknown> } };

const memo = new Map<string, Promise<unknown>>();

function use<T>(name: string): Promise<T | null> {
  if (!memo.has(name)) {
    const c = (window as unknown as ClaudeWin).claude;
    memo.set(name, c?.use ? c.use(name).catch(() => null) : Promise.resolve(null));
  }
  return memo.get(name) as Promise<T | null>;
}

export const getSample = () => use<SampleFn>("sample");
export const getAssets = () => use<AssetsApi>("assets");

export interface Caps {
  available: boolean;
  images: boolean;
  tools: boolean;
  maxImages: number;
}

let capsPromise: Promise<Caps> | null = null;
export function sampleCaps(): Promise<Caps> {
  if (!capsPromise) {
    capsPromise = (async () => {
      const s = await getSample();
      if (!s) return { available: false, images: false, tools: false, maxImages: 0 };
      const l = await s.limits().catch(() => null);
      return { available: true, images: !!l?.images, tools: !!l?.tools, maxImages: l?.images?.maxCount ?? 0 };
    })();
  }
  return capsPromise;
}

export function errorCode(e: unknown): string {
  return String((e as { code?: string })?.code ?? "upstream_error");
}

export function sampleErrorText(code: string): string {
  switch (code) {
    case "cancelled":
      return "";
    case "not_granted":
      return "L'accès à Claude a été refusé pour cette appli. Recharge la page pour qu'il te soit redemandé.";
    case "rate_limited":
      return "Trop de demandes d'un coup, ou ta limite d'utilisation de Claude est atteinte. Réessaie dans un moment.";
    case "session_expired":
      return "Ta session Claude a expiré : reconnecte-toi, puis réessaie.";
    case "image_rejected":
      return "Photo refusée (format ou taille). Essaie une autre photo.";
    case "images_unavailable":
      return "Les photos ne passent pas ici. Décris ton repas en quelques mots à la place.";
    case "refused":
      return "Claude n'a pas répondu à cette demande. Reformule-la.";
    case "sampling_disabled":
      return "Claude n'est pas disponible sur ce compte.";
    case "invalid_json":
      return "Réponse illisible. Réessaie.";
    case "prompt_too_large":
      return "Trop de texte d'un coup. Efface la conversation dans le coach et recommence.";
    case "empty_completion":
      return "Pas de réponse. Reformule ta demande.";
    default:
      return "La connexion à Claude a été coupée. Réessaie.";
  }
}

/** Réduit une photo de téléphone en JPEG léger avant envoi. */
export async function toJpeg(file: Blob, maxSide = 1280, quality = 0.85): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
    return blob ?? file;
  } catch {
    return file;
  }
}
