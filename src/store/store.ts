// Données de l'appli. Source de vérité : la base de l'artefact (capability `db`),
// lisible seulement par son propriétaire. Une copie locale sert de cache pour
// afficher tout de suite et garder les saisies faites sans réseau.
import type { Profile, DayDoc, Checkin, ChatDoc } from "../engine/types";

export type Mode = "connecting" | "cloud" | "local" | "readonly";

export interface StoreState {
  ready: boolean;
  mode: Mode;
  pending: number;
  error: string | null;
  profile: Profile | null;
  days: Record<string, DayDoc>;
  checkins: Record<string, Checkin>;
  chat: ChatDoc;
  rev: number;
}

interface DocSnap {
  id: string;
  exists: boolean;
  data(): Record<string, unknown> | undefined;
}
interface DbLike {
  doc(path: string): { get(): Promise<DocSnap>; set(d: Record<string, unknown>): Promise<void> };
  collection(path: string): { limit(n: number): { get(): Promise<{ docs: DocSnap[] }> } };
}

const LS_KEY = "camp-hiver.v1";
const PROFILE = "camp/profile";
const CHAT = "camp/chat";

function lsRead(): Partial<StoreState> & { pendingPaths?: string[] } {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "{}") ?? {};
  } catch {
    return {};
  }
}

function lsWrite(v: unknown) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(v));
  } catch {
    /* stockage plein ou bloqué : la base reste la référence */
  }
}

function newer<T extends { _u?: number }>(a: T | undefined | null, b: T | undefined | null): "a" | "b" | "same" {
  const ua = a?._u ?? 0;
  const ub = b?._u ?? 0;
  if (ua === ub) return "same";
  return ua > ub ? "a" : "b";
}

type Listener = () => void;

class Store {
  private s: StoreState = {
    ready: false, mode: "connecting", pending: 0, error: null,
    profile: null, days: {}, checkins: {}, chat: { messages: [] }, rev: 0,
  };
  private listeners = new Set<Listener>();
  private db: DbLike | null = null;
  private jobs = new Map<string, { timer?: ReturnType<typeof setTimeout>; inflight: boolean; dirty: boolean }>();
  private pendingPaths = new Set<string>();
  private lsTimer?: ReturnType<typeof setTimeout>;
  private hiddenAt = 0;

  get state(): StoreState {
    return this.s;
  }

  subscribe = (fn: Listener) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getSnapshot = () => this.s;

  private emit(patch: Partial<StoreState>) {
    this.s = { ...this.s, ...patch, rev: this.s.rev + 1, pending: this.pendingPaths.size };
    for (const fn of this.listeners) fn();
  }

  init() {
    try {
      void (navigator as Navigator & { storage?: { persist?: () => Promise<boolean> } }).storage?.persist?.();
    } catch {
      /* rien */
    }
    const cached = lsRead();
    this.s = {
      ...this.s,
      profile: (cached.profile as Profile) ?? null,
      days: cached.days ?? {},
      checkins: cached.checkins ?? {},
      chat: cached.chat ?? { messages: [] },
      ready: true,
    };
    for (const p of cached.pendingPaths ?? []) this.pendingPaths.add(p);
    this.emit({});
    void this.connect();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.hiddenAt = Date.now();
      else if (this.db && Date.now() - this.hiddenAt > 60000) void this.pull();
    });
    window.addEventListener("online", () => this.flushAll());
  }

  private async connect() {
    const claude = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
    if (!claude?.use) {
      this.emit({ mode: "local" });
      return;
    }
    let db: DbLike | null = null;
    try {
      db = (await claude.use("db")) as DbLike | null;
    } catch {
      db = null;
    }
    if (!db) {
      this.emit({ mode: "local" });
      return;
    }
    this.db = db;
    try {
      await this.pull(true);
      this.emit({ mode: "cloud", error: null });
      this.flushAll();
    } catch (e) {
      this.emit({ mode: "local", error: errText(e) });
    }
  }

  /** Relit la base et fusionne : le document le plus récent gagne. */
  private async pull(first = false) {
    const db = this.db;
    if (!db) return;
    const [prof, chat, daysSnap, checkSnap] = await Promise.all([
      db.doc(PROFILE).get(),
      db.doc(CHAT).get(),
      db.collection("days").limit(1000).get(),
      db.collection("checkins").limit(200).get(),
    ]);
    const toPush: string[] = [];
    let profile = this.s.profile;
    const rp = prof.exists ? (prof.data() as unknown as Profile) : null;
    if (rp) {
      if (newer(profile as Profile & { _u?: number }, rp as Profile & { _u?: number }) !== "a") profile = rp;
      else toPush.push(PROFILE);
    } else if (profile) toPush.push(PROFILE);

    let chatDoc = this.s.chat;
    const rc = chat.exists ? (chat.data() as unknown as ChatDoc) : null;
    if (rc) {
      if (newer(chatDoc, rc) !== "a") chatDoc = rc;
      else toPush.push(CHAT);
    } else if (chatDoc.messages.length) toPush.push(CHAT);

    const days = { ...this.s.days };
    const seen = new Set<string>();
    for (const snap of daysSnap.docs) {
      seen.add(snap.id);
      const remote = snap.data() as DayDoc;
      if (newer(days[snap.id], remote) !== "a") days[snap.id] = remote;
      else toPush.push(`days/${snap.id}`);
    }
    for (const id of Object.keys(days)) if (!seen.has(id)) toPush.push(`days/${id}`);

    const checkins = { ...this.s.checkins };
    const seenC = new Set<string>();
    for (const snap of checkSnap.docs) {
      seenC.add(snap.id);
      const remote = snap.data() as unknown as Checkin;
      if (newer(checkins[snap.id], remote) !== "a") checkins[snap.id] = remote;
      else toPush.push(`checkins/${snap.id}`);
    }
    for (const id of Object.keys(checkins)) if (!seenC.has(id)) toPush.push(`checkins/${id}`);

    for (const p of toPush) this.pendingPaths.add(p);
    this.emit({ profile, chat: chatDoc, days, checkins });
    this.saveLocal();
    if (!first) this.flushAll();
  }

  private saveLocal() {
    clearTimeout(this.lsTimer);
    this.lsTimer = setTimeout(() => {
      lsWrite({
        profile: this.s.profile, days: this.s.days, checkins: this.s.checkins,
        chat: this.s.chat, pendingPaths: [...this.pendingPaths],
      });
    }, 250);
  }

  private dataFor(path: string): Record<string, unknown> | null {
    if (path === PROFILE) return this.s.profile as unknown as Record<string, unknown>;
    if (path === CHAT) return this.s.chat as unknown as Record<string, unknown>;
    const [col, id] = path.split("/");
    if (col === "days") return (this.s.days[id] as Record<string, unknown>) ?? null;
    if (col === "checkins") return (this.s.checkins[id] as unknown as Record<string, unknown>) ?? null;
    return null;
  }

  private queue(path: string) {
    this.pendingPaths.add(path);
    this.saveLocal();
    if (!this.db || this.s.mode === "readonly") return;
    const job = this.jobs.get(path) ?? { inflight: false, dirty: false };
    clearTimeout(job.timer);
    job.timer = setTimeout(() => void this.write(path), 600);
    this.jobs.set(path, job);
  }

  private flushAll() {
    if (!this.db || this.s.mode === "readonly") return;
    for (const p of this.pendingPaths) {
      const job = this.jobs.get(p) ?? { inflight: false, dirty: false };
      this.jobs.set(p, job);
      if (!job.inflight) void this.write(p);
    }
  }

  private async write(path: string, retry = true): Promise<void> {
    const db = this.db;
    const job = this.jobs.get(path) ?? { inflight: false, dirty: false };
    this.jobs.set(path, job);
    if (!db) return;
    if (job.inflight) {
      job.dirty = true;
      return;
    }
    const data = this.dataFor(path);
    if (!data) {
      this.pendingPaths.delete(path);
      return;
    }
    job.inflight = true;
    try {
      await db.doc(path).set(JSON.parse(JSON.stringify(data)));
      job.inflight = false;
      if (job.dirty) {
        job.dirty = false;
        return this.write(path);
      }
      this.pendingPaths.delete(path);
      this.saveLocal();
      if (this.s.error) this.emit({ error: null });
      else this.emit({});
    } catch (e) {
      job.inflight = false;
      const code = (e as { code?: string })?.code;
      if (code === "invalid_argument" && path === PROFILE) {
        this.emit({ mode: "readonly", error: "Cette appli enregistre seulement pour son propriétaire. Tes saisies restent sur cet appareil." });
        return;
      }
      if (code === "quota_exceeded") {
        this.emit({ error: "La base de l'appli est pleine. Supprime d'anciennes photos dans Réglages." });
        return;
      }
      if (retry && (code === "unavailable" || code === undefined)) {
        setTimeout(() => void this.write(path, false), 1500 + Math.random() * 1500);
        return;
      }
      this.emit({ error: "Pas de connexion à la base : tes saisies sont gardées sur le téléphone et partiront plus tard." });
    }
  }

  // ---------- écritures ----------

  setProfile(fn: (p: Profile | null) => Profile) {
    const next = { ...fn(this.s.profile), _u: Date.now() } as Profile;
    this.emit({ profile: next });
    this.queue(PROFILE);
  }

  updateDay(date: string, fn: (d: DayDoc) => DayDoc) {
    const cur = this.s.days[date] ?? {};
    const next = { ...fn(structuredClone(cur)), _u: Date.now() };
    this.emit({ days: { ...this.s.days, [date]: next } });
    this.queue(`days/${date}`);
  }

  setCheckin(id: string, c: Checkin) {
    this.emit({ checkins: { ...this.s.checkins, [id]: { ...c, _u: Date.now() } } });
    this.queue(`checkins/${id}`);
  }

  setChat(fn: (c: ChatDoc) => ChatDoc) {
    const next = fn(this.s.chat);
    const messages = next.messages.slice(-60).map((m) => ({ ...m, content: m.content.slice(0, 6000) }));
    this.emit({ chat: { ...next, messages, _u: Date.now() } });
    this.queue(CHAT);
  }

  /** Efface tout (base comprise). */
  async resetAll() {
    const db = this.db;
    const paths = [PROFILE, CHAT, ...Object.keys(this.s.days).map((d) => `days/${d}`), ...Object.keys(this.s.checkins).map((c) => `checkins/${c}`)];
    this.pendingPaths.clear();
    this.emit({ profile: null, days: {}, checkins: {}, chat: { messages: [] } });
    lsWrite({});
    if (db) {
      for (const p of paths) {
        try {
          await (db.doc(p) as unknown as { delete(): Promise<void> }).delete();
        } catch {
          /* on continue */
        }
      }
    }
  }

  /** Remplace tout par une sauvegarde (fichier exporté plus tôt). */
  importJSON(text: string): boolean {
    try {
      const data = JSON.parse(text) as { profile?: Profile; days?: Record<string, DayDoc>; checkins?: Record<string, Checkin> };
      if (!data || typeof data !== "object" || !data.profile || typeof data.days !== "object") return false;
      const now = Date.now();
      const days: Record<string, DayDoc> = {};
      for (const [k, v] of Object.entries(data.days ?? {})) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) days[k] = { ...v, _u: now };
      this.emit({ profile: { ...data.profile, _u: now } as Profile, days, checkins: data.checkins ?? {} });
      this.queue(PROFILE);
      for (const d of Object.keys(days)) this.queue(`days/${d}`);
      for (const c of Object.keys(data.checkins ?? {})) this.queue(`checkins/${c}`);
      return true;
    } catch {
      return false;
    }
  }

  exportJSON(): string {
    return JSON.stringify(
      { profile: this.s.profile, days: this.s.days, checkins: this.s.checkins },
      null,
      1,
    );
  }
}

function errText(e: unknown): string {
  const m = (e as { message?: string })?.message;
  return m ? String(m) : "Erreur de connexion à la base.";
}

export const store = new Store();
