// Ajouter un aliment au journal, façon OpenNutriTracker : recherche (Ciqual + Open Food Facts),
// scan du code-barres, récents et favoris, ou saisie rapide.
import React, { useEffect, useRef, useState } from "react";
import { store } from "../store/store";
import { SLOTS, type Slot } from "../data/foods";
import { dayStartHour, type FoodItem } from "../engine/types";
import { loadCiqual, searchLocal, searchOFF, getOFFProduct, readRecents, rememberFood, toggleFav, macrosFor, isBarcode, type FoodRef, type Per100 } from "../food/foods";
import { Icon, Modal, NumInput, n0, nowHM, toast } from "./common";

type Tab = "chercher" | "scanner" | "recents" | "rapide";

export function guessSlot(): Slot {
  const h = new Date().getHours();
  // Entre minuit et 5 h avec l'option « jour5h », c'est la fin de la veille : le dîner, pas le petit-déj.
  if (h < dayStartHour(store.state.profile)) return "soir";
  if (h < 11) return "matin";
  if (h < 15) return "midi";
  if (h < 18) return "collation";
  return "soir";
}

export function addFoodItem(today: string, item: FoodItem) {
  store.updateDay(today, (d) => {
    const meals = { ...(d.meals ?? {}) };
    if (item.slot) meals[item.slot] = { ...(meals[item.slot] ?? {}), replaced: true, done: false };
    return { ...d, extras: [...(d.extras ?? []), item], meals };
  });
}

export function AddFood({ today, slot: slot0, startTab = "chercher", onClose }: { today: string; slot?: Slot | "extra"; startTab?: Tab; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>(startTab);
  const [picked, setPicked] = useState<FoodRef | null>(null);
  const [slot, setSlot] = useState<Slot | "extra">(slot0 ?? guessSlot());
  return (
    <Modal title="Ajouter un aliment" onClose={onClose}>
      <div className="chips" role="tablist">
        {([["chercher", "Chercher"], ["scanner", "Code-barres"], ["recents", "Récents"], ["rapide", "Rapide"]] as [Tab, string][]).map(([id, label]) => (
          <button key={id} type="button" role="tab" className="chip" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <div className="field">
        <span>Pour</span>
        <div className="chips">
          {SLOTS.map((s) => <button key={s.id} type="button" className="chip" aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}>{s.label}</button>)}
          <button type="button" className="chip" aria-pressed={slot === "extra"} onClick={() => setSlot("extra")}>En plus</button>
        </div>
      </div>
      {tab === "chercher" ? <SearchTab onPick={setPicked} /> : null}
      {tab === "scanner" ? <ScanTab onPick={setPicked} /> : null}
      {tab === "recents" ? <RecentTab onPick={setPicked} /> : null}
      {tab === "rapide" ? <QuickTab today={today} slot={slot} onDone={onClose} /> : null}
      {picked ? <FoodDetail food={picked} today={today} slot={slot} onClose={() => setPicked(null)} onAdded={(more) => (more ? setPicked(null) : onClose())} /> : null}
    </Modal>
  );
}

function FoodRow({ f, onPick, right }: { f: FoodRef; onPick: (f: FoodRef) => void; right?: React.ReactNode }) {
  return (
    <div className="list-row" style={{ padding: 0 }}>
      <button type="button" className="pick grow" onClick={() => onPick(f)} style={{ borderBottom: 0 }}>
        <span className="stack-s" style={{ gap: 2, minWidth: 0 }}>
          <span className="small" style={{ fontWeight: 600 }}>{f.name}</span>
          <span className="tiny muted">{f.src === "off" ? [f.brand, f.quantity].filter(Boolean).join(" · ") || "Open Food Facts" : f.src === "ciqual" ? `Ciqual · ${f.group ?? ""}` : "Perso"}</span>
        </span>
        <span className="macro" style={{ flexShrink: 0 }}>{f.per100 ? `${n0(f.per100.kcal)} kcal` : "›"}</span>
      </button>
      {right}
    </div>
  );
}

function SearchTab({ onPick }: { onPick: (f: FoodRef) => void }) {
  const [q, setQ] = useState("");
  const [local, setLocal] = useState<FoodRef[]>([]);
  const [off, setOff] = useState<FoodRef[]>([]);
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const [base, setBase] = useState<FoodRef[] | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    void loadCiqual().then(setBase).catch(() => setBase([]));
    setTimeout(() => inputRef.current?.focus(), 80);
    return () => ctl.current?.abort();
  }, []);
  useEffect(() => {
    if (base) setLocal(searchLocal(base, q));
  }, [q, base]);
  useEffect(() => {
    ctl.current?.abort();
    setOff([]);
    const query = q.trim();
    if (query.length < 3) {
      setState("idle");
      return;
    }
    const c = new AbortController();
    ctl.current = c;
    const t = setTimeout(async () => {
      setState("busy");
      try {
        if (isBarcode(query)) {
          const p = await getOFFProduct(query, c.signal);
          setOff(p ? [p] : []);
        } else setOff(await searchOFF(query, c.signal));
        setState("idle");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setState("error");
      }
    }, 550);
    return () => {
      clearTimeout(t);
      c.abort();
    };
  }, [q]);
  return (
    <div className="stack">
      <input ref={inputRef} id="food-q" className="input" type="search" placeholder="Ex. : skyr, poulet cru, riz basmati, Monster…" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      {q.trim().length >= 2 ? (
        <>
          <div className="stack-s">
            <span className="label">Aliments de base</span>
            {base === null ? <p className="small muted">Chargement de la table Ciqual…</p> : local.length ? (
              <div className="list">{local.slice(0, 12).map((f) => <FoodRow key={f.key} f={f} onPick={onPick} />)}</div>
            ) : <p className="small muted">Rien dans Ciqual pour « {q} ».</p>}
          </div>
          <div className="stack-s">
            <span className="label">Produits du commerce</span>
            {state === "busy" ? <span className="thinking"><i /><i /><i /> Open Food Facts…</span> : null}
            {state === "error" ? <p className="banner warn">{navigator.onLine === false ? "Pas de réseau : les produits du commerce ne sont pas disponibles, la table Ciqual oui." : "Open Food Facts ne répond pas pour l'instant. Réessaie dans un moment."}</p> : null}
            {off.length ? <div className="list">{off.map((f) => <FoodRow key={f.key} f={f} onPick={onPick} />)}</div> : state === "idle" && q.trim().length >= 3 ? <p className="small muted">Aucun produit trouvé.</p> : null}
          </div>
        </>
      ) : (
        <p className="small muted">Les aliments de base viennent de la table officielle Ciqual (Anses) et marchent sans réseau. Les produits du commerce viennent d'Open Food Facts : tape une marque ou un nom, ou les chiffres du code-barres.</p>
      )}
    </div>
  );
}

let scannerScript: Promise<void> | null = null;
function loadScanner(): Promise<void> {
  if ((window as unknown as { CampScanner?: unknown }).CampScanner) return Promise.resolve();
  if (!scannerScript) {
    scannerScript = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = "scanner.js";
      el.onload = () => resolve();
      el.onerror = () => {
        scannerScript = null;
        reject(new Error("scanner"));
      };
      document.head.appendChild(el);
    });
  }
  return scannerScript;
}

function ScanTab({ onPick }: { onPick: (f: FoodRef) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const [state, setState] = useState<"idle" | "starting" | "live" | "lookup" | "notfound" | "error">("idle");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => () => stopRef.current?.(), []);

  const lookup = async (c: string) => {
    setCode(c);
    setState("lookup");
    try {
      const p = await getOFFProduct(c);
      if (p) {
        setState("idle");
        onPick(p);
      } else setState("notfound");
    } catch {
      setErr("Open Food Facts ne répond pas. Vérifie le réseau et réessaie.");
      setState("error");
    }
  };

  const startCam = async () => {
    setErr("");
    setState("starting");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("nocam");
      await loadScanner();
      const api = (window as unknown as { CampScanner: { start(v: HTMLVideoElement, cb: (c: string) => void): Promise<() => void> } }).CampScanner;
      stopRef.current = await api.start(video.current!, (c) => {
        stopRef.current = null;
        void lookup(c);
      });
      setState("live");
    } catch (e) {
      const name = (e as Error)?.name;
      setErr(name === "NotAllowedError"
        ? "La caméra est refusée. Sur iPhone : Réglages > Safari > Caméra > Autoriser, puis rouvre le scanner."
        : (e as Error)?.message === "scanner" ? "Le lecteur n'a pas pu se charger (réseau ?). Tape le code à la main en attendant." : "Caméra indisponible ici. Tape le code à la main.");
      setState("error");
    }
  };

  const stopCam = () => {
    stopRef.current?.();
    stopRef.current = null;
    setState("idle");
  };

  return (
    <div className="stack">
      <div className="scanbox" hidden={state !== "live" && state !== "starting"}>
        <video ref={video} playsInline muted autoPlay />
        <span className="scanline" aria-hidden="true" />
      </div>
      {state === "live" ? (
        <div className="row between"><span className="small muted">Vise le code-barres, à 15 cm environ.</span><button className="btn btn-s" type="button" onClick={stopCam}>Arrêter</button></div>
      ) : state === "starting" ? <span className="thinking"><i /><i /><i /> Ouverture de la caméra…</span> : (
        <button className="btn btn-red btn-block" type="button" onClick={() => void startCam()}><Icon name="camera" /> Scanner un code-barres</button>
      )}
      {state === "lookup" ? <span className="thinking"><i /><i /><i /> Recherche du produit {code}…</span> : null}
      {state === "notfound" ? <p className="banner warn">Le produit {code} n'est pas dans Open Food Facts. Ajoute-le avec « Rapide », valeurs de l'étiquette.</p> : null}
      {err ? <p className="banner warn">{err}</p> : null}
      <div className="row">
        <input id="barcode-in" className="input mono grow" inputMode="numeric" placeholder="Ou tape le code (13 chiffres)" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
        <button className="btn" type="button" disabled={!isBarcode(code)} onClick={() => void lookup(code)}>Chercher</button>
      </div>
    </div>
  );
}

function RecentTab({ onPick }: { onPick: (f: FoodRef) => void }) {
  const [list, setList] = useState(() => readRecents());
  const favs = list.filter((x) => x.fav);
  const rest = list.filter((x) => !x.fav).sort((a, b) => (b.used ?? 0) - (a.used ?? 0));
  const star = (f: FoodRef) => (
    <button className="icon-btn" type="button" aria-label={f.fav ? "Retirer des favoris" : "Mettre en favori"} onClick={() => { toggleFav(f); setList(readRecents()); }} style={{ color: f.fav ? "var(--red)" : "var(--ink-3)" }}>
      <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>{f.fav ? "★" : "☆"}</span>
    </button>
  );
  if (!list.length) return <p className="small muted">Les aliments que tu ajoutes apparaîtront ici. Mets une étoile à ceux que tu manges souvent.</p>;
  return (
    <div className="stack">
      {favs.length ? <div className="stack-s"><span className="label">Favoris</span><div className="list">{favs.map((f) => <FoodRow key={f.key} f={f} onPick={onPick} right={star(f)} />)}</div></div> : null}
      {rest.length ? <div className="stack-s"><span className="label">Récents</span><div className="list">{rest.slice(0, 30).map((f) => <FoodRow key={f.key} f={f} onPick={onPick} right={star(f)} />)}</div></div> : null}
    </div>
  );
}

function QuickTab({ today, slot, onDone }: { today: string; slot: Slot | "extra"; onDone: () => void }) {
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState<number | null>(null);
  const [p, setP] = useState<number | null>(null);
  const [c, setC] = useState<number | null>(null);
  const [f, setF] = useState<number | null>(null);
  return (
    <div className="stack">
      <input id="quick-name" className="input" placeholder="Nom (ex. : sandwich de la boulangerie)" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="grid2">
        <label className="field"><span>kcal</span><NumInput id="q-kcal" label="Calories" digits={0} value={kcal} onCommit={setKcal} /></label>
        <label className="field"><span>Protéines (g)</span><NumInput id="q-p" label="Protéines" digits={0} value={p} onCommit={setP} /></label>
        <label className="field"><span>Glucides (g)</span><NumInput id="q-c" label="Glucides" digits={0} value={c} onCommit={setC} /></label>
        <label className="field"><span>Lipides (g)</span><NumInput id="q-f" label="Lipides" digits={0} value={f} onCommit={setF} /></label>
      </div>
      <button className="btn btn-red" type="button" disabled={!kcal} onClick={() => {
        addFoodItem(today, { id: `q${Date.now().toString(36)}`, name: name.trim() || "Ajout rapide", kcal: Math.round(kcal!), p: Math.round(p ?? 0), c: c ?? undefined, f: f ?? undefined, src: "manuel", slot: slot === "extra" ? undefined : slot, t: nowHM() });
        toast(`${n0(kcal)} kcal ajoutées`);
        onDone();
      }}>Ajouter</button>
    </div>
  );
}

function FoodDetail({ food, today, slot, onClose, onAdded }: { food: FoodRef; today: string; slot: Slot | "extra"; onClose: () => void; onAdded: (more: boolean) => void }) {
  const [ref, setRef] = useState<FoodRef>(food);
  const [loading, setLoading] = useState(food.src === "off" && !food.per100);
  const [err, setErr] = useState("");
  const [grams, setGrams] = useState<number | null>(food.servingG && food.servingG < 600 ? food.servingG : 100);
  const [fav, setFav] = useState(() => !!readRecents().find((x) => x.key === food.key)?.fav);
  const [manual, setManual] = useState<Per100>({ kcal: 0, p: 0, c: 0, f: 0 });
  useEffect(() => {
    if (food.src !== "off" || food.per100 || !food.code) return;
    const c = new AbortController();
    getOFFProduct(food.code, c.signal)
      .then((p) => {
        if (p) {
          setRef(p);
          if (p.servingG && p.servingG < 600) setGrams(p.servingG);
        }
        setLoading(false);
      })
      .catch((e) => {
        if ((e as Error).name !== "AbortError") {
          setErr("Open Food Facts ne répond pas.");
          setLoading(false);
        }
      });
    return () => c.abort();
  }, [food]);
  const per100 = ref.per100 ?? (manual.kcal ? manual : null);
  const m = per100 && grams ? macrosFor(per100, grams) : null;
  const chips = [...new Set([ref.servingG && ref.servingG < 600 ? Math.round(ref.servingG) : 0, 30, 50, 100, 150, 200, 250].filter(Boolean))].slice(0, 6);
  const add = (more: boolean) => {
    if (!m || !per100) return;
    const name = ref.brand && ref.src === "off" ? `${ref.name} (${ref.brand})` : ref.name;
    addFoodItem(today, {
      id: `${ref.src}${Date.now().toString(36)}`, name, kcal: m.kcal, p: Math.round(m.p), c: m.c, f: m.f,
      src: ref.src === "ciqual" ? "ciqual" : "off", slot: slot === "extra" ? undefined : slot, t: nowHM(),
      grams: grams ?? undefined, per100, code: ref.code, brand: ref.brand,
    });
    rememberFood({ ...ref, per100, fav });
    toast(`${ref.name.split(",")[0]} : ${n0(m.kcal)} kcal`);
    onAdded(more);
  };
  return (
    <Modal title="Quantité" onClose={onClose}>
      <div className="row between" style={{ alignItems: "flex-start" }}>
        <div className="stack-s grow" style={{ gap: 2 }}>
          <h3 className="h3">{ref.name}</h3>
          <span className="tiny muted">{ref.src === "off" ? [ref.brand, ref.quantity].filter(Boolean).join(" · ") : ref.group}</span>
        </div>
        <button className="icon-btn" type="button" aria-label={fav ? "Retirer des favoris" : "Mettre en favori"} onClick={() => setFav(toggleFav({ ...ref, per100: ref.per100 }))} style={{ color: fav ? "var(--red)" : "var(--ink-3)" }}>
          <span aria-hidden="true" style={{ fontSize: 18 }}>{fav ? "★" : "☆"}</span>
        </button>
      </div>
      {loading ? <span className="thinking"><i /><i /><i /> Valeurs nutritionnelles…</span> : null}
      {err ? <p className="banner warn">{err}</p> : null}
      {!loading && !ref.per100 ? (
        <div className="stack-s">
          <p className="small">Pas de valeurs sur Open Food Facts pour ce produit. Recopie celles de l'étiquette, pour 100 g :</p>
          <div className="grid2">
            <label className="field"><span>kcal</span><NumInput id="m-kcal" label="kcal pour 100 g" digits={0} value={manual.kcal || null} onCommit={(v) => setManual((x) => ({ ...x, kcal: v ?? 0 }))} /></label>
            <label className="field"><span>Protéines</span><NumInput id="m-p" label="Protéines pour 100 g" value={manual.p || null} onCommit={(v) => setManual((x) => ({ ...x, p: v ?? 0 }))} /></label>
            <label className="field"><span>Glucides</span><NumInput id="m-c" label="Glucides pour 100 g" value={manual.c || null} onCommit={(v) => setManual((x) => ({ ...x, c: v ?? 0 }))} /></label>
            <label className="field"><span>Lipides</span><NumInput id="m-f" label="Lipides pour 100 g" value={manual.f || null} onCommit={(v) => setManual((x) => ({ ...x, f: v ?? 0 }))} /></label>
          </div>
        </div>
      ) : null}
      {per100 ? (
        <p className="macro">Pour 100 g : {n0(per100.kcal)} kcal · {per100.p} g P · {per100.c} g G · {per100.f} g L</p>
      ) : null}
      <div className="field">
        <span>Quantité (g)</span>
        <NumInput id="food-g" label="Quantité en grammes" digits={0} value={grams} onCommit={setGrams} />
        <div className="chips">
          {chips.map((g) => (
            <button key={g} type="button" className="chip" aria-pressed={grams === g} onClick={() => setGrams(g)}>
              {ref.servingG && g === Math.round(ref.servingG) ? `1 portion (${g} g)` : `${g} g`}
            </button>
          ))}
        </div>
      </div>
      {m ? (
        <div className="row wrap" style={{ gap: 14 }}>
          <span><b className="display num" style={{ fontSize: 36 }}>{n0(m.kcal)}</b> <span className="small muted">kcal</span></span>
          <span className="macro">{m.p} g P · {m.c} g G · {m.f} g L</span>
        </div>
      ) : null}
      <div className="grid2">
        <button className="btn" type="button" disabled={!m} onClick={() => add(true)}>Ajouter et continuer</button>
        <button className="btn btn-red" type="button" disabled={!m} onClick={() => add(false)}>Ajouter</button>
      </div>
      <p className="tiny faint">{ref.src === "ciqual" ? "Source : table Ciqual 2025, Anses (Licence Ouverte)." : "Source : Open Food Facts (ODbL), base collaborative : vérifie l'étiquette si un chiffre te paraît bizarre."}</p>
    </Modal>
  );
}
