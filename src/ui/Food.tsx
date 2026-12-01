import React, { useEffect, useMemo, useRef, useState } from "react";
import { store, type StoreState } from "../store/store";
import { dayModel } from "../engine/model";
import { recipesFor, outsideFor, scaleRecipe, shoppingList, fmtQty, type MealView } from "../engine/nutrition";
import { EXTRAS, CAFFEINE, SLOTS, type Slot } from "../data/foods";
import { fmtLong } from "../lib/dates";
import { moduleOn, dayStartHour, type FoodItem } from "../engine/types";
import { sampleCaps, sampleErrorText, errorCode, type Caps } from "../claude/claude";
import { estimateFromPhoto, estimateFromText, sumEstimate, type Estimate, type EstimateItem } from "../claude/photo";
import { MEAL_PROMPT, MEAL_TEXT_PROMPT, parseTotals } from "../claude/coach";
import { CLAUDE_NEW } from "./CoachHandoff";
import { AddFood } from "./AddFood";
import { Check, Icon, Meter, Modal, NumInput, n0, d1, nowHM, toast, copyText } from "./common";
import { waterMl, cafMg, lateCaffeine, isLateForCaffeine } from "../engine/drinks";
import { DrinkList, DrinkModal } from "./Drinks";

export function Food({ s, today }: { s: StoreState; today: string }) {
  const m = dayModel(s, today);
  const [swap, setSwap] = useState<Slot | null>(null);
  const [adding, setAdding] = useState<null | { slot?: Slot | "extra"; tab?: "chercher" | "scanner" }>(null);
  const [extras, setExtras] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [describe, setDescribe] = useState(false);
  const [drink, setDrink] = useState(false);
  const [caps, setCaps] = useState<Caps | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    void sampleCaps().then(setCaps);
  }, []);
  if (!m) return null;
  const t = m.targets;
  const day = m.day ?? {};
  const caf = cafMg(day);
  const lateCaf = lateCaffeine(day, t.cafCutoff);
  const boxeSoir = m.plan.session.kind === "boxe" && s.profile?.clubTime === "soir";
  const journal = __TARGET__ === "pwa" && moduleOn(s.profile, "journal");
  const drinksOn = moduleOn(s.profile, "boissons");

  return (
    <div className="screen">
      <header className="top">
        <span className="label">{fmtLong(today)} · {t.label}</span>
        <h1 className="h1">Assiette</h1>
        <div className="row wrap" style={{ gap: 14 }}>
          <span><b className="display num" style={{ fontSize: 40 }}>{n0(t.kcal)}</b> <span className="muted small">kcal</span></span>
          <span><b className="display num red" style={{ fontSize: 40 }}>{t.p}</b> <span className="muted small">g de protéines</span></span>
        </div>
        {t.note ? <p className="small muted">{t.note}</p> : null}
      </header>

      <section className="sheet stack">
        <Meter label="Calories" value={m.totals.kcal} target={t.kcal} unit="kcal" />
        <Meter label="Protéines" value={m.totals.p} target={t.p} unit="g" color="red" />
        <div className="grid2">
          <Meter label="Glucides" value={m.totals.c} target={t.c} unit="g" />
          <Meter label="Lipides" value={m.totals.f} target={t.f} unit="g" />
        </div>
        <p className="tiny faint">Compté : les repas cochés, les aliments ajoutés, les photos{drinksOn ? ", les écarts et les boissons" : " et les écarts"}. Il reste {n0(Math.max(0, t.kcal - m.totals.kcal))} kcal et {n0(Math.max(0, t.p - m.totals.p))} g de protéines.</p>
        {journal ? (
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="tiny muted grow">En plus du plan :</span>
            <button className="btn btn-s" type="button" onClick={() => setAdding({ tab: "chercher" })}><Icon name="plus" size={15} /> Chercher un aliment</button>
            <button className="btn btn-s" type="button" onClick={() => setAdding({ tab: "scanner" })}>Code-barres</button>
          </div>
        ) : null}
      </section>


      {__TARGET__ === "pwa" ? <MealViaClaude today={today} /> : (
      <section className="sheet corner-red stack-s">
        <div className="row between">
          <h2 className="h2">Photo d'un repas</h2>
          {caps?.available === false ? <span className="tag">Dans Claude</span> : null}
        </div>
        <p className="small muted">Prends ton assiette en photo, Claude estime les calories. Tu corriges les quantités si besoin, puis tu l'ajoutes à ta journée.</p>
        <input ref={fileRef} type="file" accept="image/*" className="sr" aria-label="Photo du repas" onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setPhoto(f);
          e.target.value = "";
        }} />
        <div className="grid2">
          <button className="btn btn-red" type="button" disabled={caps?.available === false || caps?.images === false} onClick={() => fileRef.current?.click()}>
            <Icon name="camera" /> Photo
          </button>
          <button className="btn" type="button" disabled={caps?.available === false} onClick={() => setDescribe(true)}>Décrire en mots</button>
        </div>
        {caps?.available === false ? <p className="tiny faint">L'estimation par Claude marche quand l'appli est ouverte dans Claude.</p> : null}
        {caps?.available && !caps.images ? <p className="tiny faint">Les photos ne passent pas sur cet appareil : décris ton repas en mots.</p> : null}
      </section>
      )}

      {m.meals.map((meal) => (
        <MealCard key={meal.slot} meal={meal} today={today} extras={day.extras ?? []} hint={meal.slot === "collation" && boxeSoir ? "1 h avant la boxe" : undefined} onSwap={() => setSwap(meal.slot)} onAdd={journal ? () => setAdding({ slot: meal.slot }) : undefined} />
      ))}

      <section className="sheet stack">
        <div className="section-head">
          <h2 className="h2">Écarts et extras</h2>
          <span className="small num muted">{n0((day.extras ?? []).filter((x) => !x.slot).reduce((a, x) => a + x.kcal, 0))} kcal</span>
        </div>
        {(day.extras ?? []).some((x) => !x.slot) ? (
          <div className="list">
            {(day.extras ?? []).filter((x) => !x.slot).map((x) => (
              <div key={x.id} className="list-row">
                <span className="grow">
                  <span className="h3" style={{ fontWeight: 600 }}>{x.name}</span>
                  <span className="tiny muted"> · {srcLabel(x)}{x.slot ? ` · ${SLOTS.find((sl) => sl.id === x.slot)?.label}` : ""}</span>
                </span>
                <span className="macro">{n0(x.kcal)} kcal · {n0(x.p)} g</span>
                <button className="icon-btn" type="button" aria-label={`Supprimer ${x.name}`} onClick={() => removeExtra(today, x)}><Icon name="trash" size={16} /></button>
              </div>
            ))}
          </div>
        ) : (
          <p className="small muted">Rien pour l'instant. Une bière, un croissant, une part de vlaai : ajoute-le, ça compte.</p>
        )}
        <button className="btn" type="button" onClick={() => setExtras(true)}><Icon name="plus" size={18} /> Ajouter un écart</button>
      </section>

      <section className="sheet corner-blue stack">
        <h2 className="h2">Boissons</h2>
        <div className="row between">
          <span>Eau : <b className="num">{d1(waterMl(day) / 1000)} L</b> <span className="faint">/ {d1(t.water / 1000)} L</span></span>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn btn-s" type="button" onClick={() => store.updateDay(today, (d) => ({ ...d, water: (d.water ?? 0) + 250 }))}>+25 cl</button>
            <button className="btn btn-s" type="button" onClick={() => store.updateDay(today, (d) => ({ ...d, water: (d.water ?? 0) + 500 }))}>+50 cl</button>
          </div>
        </div>
        <div className="divider" />
        <div className="stack-s">
          <div className="row between">
            <span>Caféine : <b className="num">{caf} mg</b> <span className="faint">/ 400 max</span></span>
            <span className={`tiny ${lateCaf ? "warn" : "muted"}`}>Limite : {t.cafCutoff}</span>
          </div>
          <div className="chips">
            {CAFFEINE.map((c) => (
              <button key={c.id} type="button" className="chip" onClick={() => {
                const now = nowHM();
                store.updateDay(today, (d) => ({ ...d, caf: [...(d.caf ?? []), { k: c.id, mg: c.mg, t: now }] }));
                if (isLateForCaffeine(now, t.cafCutoff)) toast(`Après ${t.cafCutoff}, la caféine te vole du sommeil profond`);
              }}>{c.name}</button>
            ))}
          </div>
          {(day.caf ?? []).length ? (
            <button className="link small" type="button" style={{ alignSelf: "flex-start" }} onClick={() => store.updateDay(today, (d) => ({ ...d, caf: (d.caf ?? []).slice(0, -1) }))}>Retirer la dernière</button>
          ) : null}
        </div>
        {drinksOn ? (
          <>
            <div className="divider" />
            <div className="stack-s">
              <span className="label">Au cl près</span>
              <DrinkList today={today} day={day} />
              <button className="btn" type="button" onClick={() => setDrink(true)}><Icon name="plus" size={18} /> Boisson au cl près</button>
            </div>
            <p className="tiny faint">Eau, café, soda ou bière à la quantité exacte : l'eau compte pour l'objectif, la bière et le soda sucré pour les calories. Vin, alcools forts et cocktails se notent dans les écarts.</p>
          </>
        ) : (
          <p className="tiny faint">L'alcool et les sodas sucrés se notent dans les écarts : ils ont des calories.</p>
        )}
      </section>

      <Shopping s={s} today={today} />

      {adding ? <AddFood today={today} slot={adding.slot} startTab={adding.tab} onClose={() => setAdding(null)} /> : null}
      {swap ? <SwapModal s={s} today={today} slot={swap} onClose={() => setSwap(null)} /> : null}
      {extras ? <ExtrasModal today={today} onClose={() => setExtras(false)} onDescribe={() => { setExtras(false); setDescribe(true); }} /> : null}
      {photo ? <EstimateModal today={today} file={photo} onClose={() => setPhoto(null)} /> : null}
      {describe ? <EstimateModal today={today} onClose={() => setDescribe(false)} /> : null}
      {drink ? <DrinkModal today={today} day={day} waterTarget={t.water} cafCutoff={t.cafCutoff} onClose={() => setDrink(false)} /> : null}
    </div>
  );
}

function srcLabel(x: FoodItem): string {
  if (x.src === "ciqual") return `Ciqual${x.grams ? ` · ${x.grams} g` : ""}`;
  if (x.src === "off") return `Open Food Facts${x.grams ? ` · ${x.grams} g` : ""}`;
  return x.src === "photo" ? "photo" : x.src === "coach" ? "coach" : x.src === "manuel" ? "à la main" : x.src === "dehors" ? "dehors" : "liste";
}

function removeExtra(today: string, x: FoodItem) {
  store.updateDay(today, (d) => {
    const extras = (d.extras ?? []).filter((e) => e.id !== x.id);
    const meals = { ...(d.meals ?? {}) };
    if (x.slot && !extras.some((e) => e.slot === x.slot) && meals[x.slot]) meals[x.slot] = { ...meals[x.slot], replaced: false };
    return { ...d, extras, meals };
  });
}

function MealCard({ meal, today, extras, hint, onSwap, onAdd }: { meal: MealView; today: string; extras: FoodItem[]; hint?: string; onSwap: () => void; onAdd?: () => void }) {
  const replacedBy = meal.replaced ? extras.filter((x) => x.slot === meal.slot) : [];
  const toggle = () => store.updateDay(today, (d) => ({ ...d, meals: { ...(d.meals ?? {}), [meal.slot]: { ...(d.meals?.[meal.slot] ?? {}), opt: d.meals?.[meal.slot]?.opt ?? meal.id, done: !meal.done } } }));
  return (
    <section className={`sheet meal ${meal.done && !meal.replaced ? "done" : ""}`}>
      <div className="row between">
        <span className="label">{meal.label}{hint ? ` · ${hint}` : ""}</span>
        <span className="macro">{meal.replaced ? `${n0(replacedBy.reduce((a, x) => a + x.kcal, 0))} kcal · ${n0(replacedBy.reduce((a, x) => a + x.p, 0))} g P` : `${n0(meal.macros.kcal)} kcal · ${n0(meal.macros.p)} g P`}</span>
      </div>
      {meal.replaced ? (
        <>
          <h3 className="h3">Ce que tu as mangé</h3>
          {replacedBy.length ? (
            <div className="list">
              {replacedBy.map((x) => (
                <div key={x.id} className="list-row">
                  <span className="grow small">{x.name}<br /><span className="tiny muted">{srcLabel(x)}</span></span>
                  <span className="macro">{n0(x.kcal)} kcal · {n0(x.p)} g</span>
                  <button className="icon-btn" type="button" aria-label={`Supprimer ${x.name}`} onClick={() => removeExtra(today, x)}><Icon name="trash" size={16} /></button>
                </div>
              ))}
            </div>
          ) : <p className="small muted">Rien de noté pour ce repas.</p>}
          <p className="tiny faint">Le plan prévoyait : {meal.name}. Ce qui compte, c'est ce que tu as noté.</p>
          <div className="row" style={{ gap: 6 }}>
            {onAdd ? <button className="btn btn-s grow" type="button" onClick={onAdd}><Icon name="plus" size={15} /> Ajouter</button> : null}
            <button className="btn btn-s" type="button" onClick={() => store.updateDay(today, (d) => ({ ...d, meals: { ...(d.meals ?? {}), [meal.slot]: { ...(d.meals?.[meal.slot] ?? {}), replaced: false } } }))}>Revenir au plan</button>
          </div>
        </>
      ) : (
        <>
          <div className="row between" style={{ alignItems: "flex-start" }}>
            <h3 className="h3">{meal.name}</h3>
            {meal.recipe ? <span className="tag">{meal.recipe.min} min</span> : <span className="tag blue">Dehors</span>}
          </div>
          {meal.kind === "recette" ? (
            <ul className="meal-items">
              {meal.items.map((it) => (
                <li key={it.id}><span>{it.name}</span><span>{it.units !== undefined && it.unitLabel ? `${String(it.units).replace(".", ",")} ${it.unitLabel}` : `${it.g} g`}</span></li>
              ))}
            </ul>
          ) : (
            <p className="small">{meal.outside?.order}</p>
          )}
          {meal.recipe ? <p className="tiny muted">{meal.recipe.how}</p> : <p className="tiny muted">Repère : environ {n0(meal.macros.kcal)} kcal et {n0(meal.macros.p)} g de protéines. Une photo donnera un chiffre plus juste.</p>}
          <div className="row" style={{ gap: 6 }}>
            <button className={`btn btn-s grow ${meal.done ? "btn-ink" : ""}`} type="button" aria-pressed={meal.done} onClick={toggle}>
              <Icon name="check" size={16} /> {meal.done ? "Mangé" : "Je l'ai mangé"}
            </button>
            <button className="btn btn-s" type="button" onClick={onSwap} aria-label="Changer de recette"><Icon name="swap" size={15} /> Changer</button>
            {onAdd ? <button className="btn btn-s" type="button" onClick={onAdd}>Autre chose</button> : null}
          </div>
        </>
      )}
    </section>
  );
}

function SwapModal({ s, today, slot, onClose }: { s: StoreState; today: string; slot: Slot; onClose: () => void }) {
  const m = dayModel(s, today)!;
  const meal = m.meals.find((x) => x.slot === slot)!;
  const pick = (id: string) => {
    store.updateDay(today, (d) => ({ ...d, meals: { ...(d.meals ?? {}), [slot]: { ...(d.meals?.[slot] ?? {}), opt: id, replaced: false } } }));
    onClose();
  };
  return (
    <Modal title={`${meal.label} : autre choix`} onClose={onClose}>
      <span className="label">À la maison</span>
      <div className="list">
        {recipesFor(slot).map((r) => {
          const sc = scaleRecipe(r, meal.target);
          return (
            <button key={r.id} type="button" className="pick" onClick={() => pick(r.id)}>
              <span className="stack-s" style={{ gap: 2 }}>
                <span className="h3">{r.name}</span>
                <span className="tiny muted">{r.min} min · {r.tag === "prep" ? "se prépare à l'avance" : r.tag === "rapide" ? "rapide" : "à cuisiner"} · {n0(sc.macros.kcal)} kcal · {n0(sc.macros.p)} g P</span>
              </span>
              <Check on={meal.id === r.id} />
            </button>
          );
        })}
      </div>
      {outsideFor(slot).length ? (
        <>
          <span className="label">Dehors</span>
          <div className="list">
            {outsideFor(slot).map((o) => (
              <button key={o.id} type="button" className="pick" onClick={() => pick(o.id)}>
                <span className="stack-s" style={{ gap: 2 }}>
                  <span className="h3">{o.name}</span>
                  <span className="tiny muted">≈ {n0(o.kcal)} kcal · {o.p} g P · {o.order}</span>
                </span>
                <Check on={meal.id === o.id} />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </Modal>
  );
}

function ExtrasModal({ today, onClose, onDescribe }: { today: string; onClose: () => void; onDescribe: () => void }) {
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState<number | null>(null);
  const [p, setP] = useState<number | null>(null);
  const groups = ["Boissons", "Snacks", "Fast-food", "Fêtes"] as const;
  const add = (x: FoodItem) => {
    store.updateDay(today, (d) => ({ ...d, extras: [...(d.extras ?? []), x] }));
    toast(`${x.name} ajouté`);
  };
  return (
    <Modal title="Ajouter un écart" onClose={onClose}>
      {groups.map((g) => (
        <div key={g} className="stack-s">
          <span className="label">{g}</span>
          <div className="chips">
            {EXTRAS.filter((x) => x.group === g).map((x) => (
              <button key={x.id} type="button" className="chip" onClick={() => add({ id: `${x.id}:${Date.now().toString(36)}`, name: x.name, kcal: x.kcal, p: x.p, src: "liste", alcohol: x.alcohol, t: nowHM() })}>
                {x.name} <span className="faint num">{x.kcal}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="sheet stack-s">
        <span className="label">À la main</span>
        <input id="extra-name" className="input" placeholder="Nom" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="grid2">
          <label className="field"><span>kcal</span><NumInput id="extra-kcal" label="Calories" digits={0} value={kcal} onCommit={setKcal} /></label>
          <label className="field"><span>Protéines (g)</span><NumInput id="extra-p" label="Protéines" digits={0} value={p} onCommit={setP} /></label>
        </div>
        <button className="btn btn-ink" type="button" disabled={!name.trim() || !kcal} onClick={() => {
          add({ id: `m${Date.now().toString(36)}`, name: name.trim(), kcal: kcal ?? 0, p: p ?? 0, src: "manuel", t: nowHM() });
          setName("");
          setKcal(null);
          setP(null);
        }}>Ajouter</button>
      </div>
      <button className="btn" type="button" onClick={onDescribe}>Je ne sais pas : demander à Claude</button>
    </Modal>
  );
}

function EstimateModal({ today, file, onClose }: { today: string; file?: File; onClose: () => void }) {
  const [hint, setHint] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">(file ? "idle" : "idle");
  const [err, setErr] = useState("");
  const [est, setEst] = useState<Estimate | null>(null);
  const [items, setItems] = useState<EstimateItem[]>([]);
  const [slot, setSlot] = useState<Slot | "extra">(guessSlot());
  const ctl = useRef<AbortController | null>(null);
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
    ctl.current?.abort();
  }, [url]);

  const run = async () => {
    ctl.current?.abort();
    ctl.current = new AbortController();
    setState("busy");
    setErr("");
    try {
      const r = file ? await estimateFromPhoto(file, hint, ctl.current.signal) : await estimateFromText(hint, ctl.current.signal);
      setEst(r);
      setItems(r.items);
      setState("done");
    } catch (e) {
      const code = errorCode(e);
      if (code === "cancelled") {
        setState("idle");
        return;
      }
      setErr(sampleErrorText(code));
      setState("error");
    }
  };

  const total = sumEstimate(items);
  const scaleItem = (i: number, g: number | null) => {
    setItems((arr) => arr.map((x, k) => {
      if (k !== i || !g || !x.grammes) return x;
      const r = g / x.grammes;
      return { ...x, grammes: Math.round(g), kcal: Math.round(x.kcal * r), proteines: Math.round(x.proteines * r), glucides: Math.round(x.glucides * r), lipides: Math.round(x.lipides * r) };
    }));
  };

  const save = () => {
    const name = items.length === 1 ? items[0].nom : items.slice(0, 3).map((x) => x.nom).join(", ") + (items.length > 3 ? "…" : "");
    const item: FoodItem = {
      id: `ph${Date.now().toString(36)}`, name: name || "Repas", kcal: Math.round(total.kcal), p: Math.round(total.p),
      c: Math.round(total.c), f: Math.round(total.f), src: file ? "photo" : "manuel", slot: slot === "extra" ? undefined : slot, t: nowHM(),
    };
    store.updateDay(today, (d) => {
      const meals = { ...(d.meals ?? {}) };
      if (slot !== "extra") meals[slot] = { ...(meals[slot] ?? {}), replaced: true, done: false };
      return { ...d, extras: [...(d.extras ?? []), item], meals };
    });
    toast(`${n0(total.kcal)} kcal ajoutées`);
    onClose();
  };

  return (
    <Modal title={file ? "Ton assiette" : "Décris ton repas"} onClose={onClose}>
      {url ? <img src={url} alt="Photo du repas" style={{ borderRadius: 8, maxHeight: 260, objectFit: "cover", width: "100%" }} /> : null}
      {state !== "done" ? (
        <>
          <label className="field">
            <span>{file ? "Une précision ? (facultatif)" : "Ce que tu as mangé, avec les quantités si tu les connais"}</span>
            <textarea id="est-hint" className="textarea" value={hint} onChange={(e) => setHint(e.target.value)} placeholder={file ? "Ex. : sauce curry, environ 200 g de riz" : "Ex. : kebab pita, sauce blanche, frites moyennes, Coca zéro"} />
          </label>
          {state === "busy" ? (
            <div className="row between">
              <span className="thinking"><i /><i /><i /> Claude regarde{file ? " ton assiette" : ""}… (10 à 40 s)</span>
              <button className="btn btn-s" type="button" onClick={() => ctl.current?.abort()}>Arrêter</button>
            </div>
          ) : (
            <button className="btn btn-red" type="button" disabled={!file && hint.trim().length < 3} onClick={run}>Estimer les calories</button>
          )}
          {state === "error" ? <p className="banner warn">{err}</p> : null}
        </>
      ) : (
        <>
          <div className="row between">
            <span className="display num" style={{ fontSize: 44 }}>{n0(total.kcal)} <span className="small muted" style={{ fontFamily: "var(--f-body)" }}>kcal</span></span>
            <span className={`tag ${est?.confiance === "haute" ? "ink" : est?.confiance === "faible" ? "red" : ""}`}>Confiance {est?.confiance}</span>
          </div>
          <p className="macro">{n0(total.p)} g protéines · {n0(total.c)} g glucides · {n0(total.f)} g lipides</p>
          {items.length ? (
            <div className="list">
              {items.map((x, i) => (
                <div key={i} className="list-row">
                  <span className="grow small">{x.nom}<br /><span className="tiny muted num">{x.kcal} kcal · {x.proteines} g P</span></span>
                  <div style={{ width: 96 }}>
                    <NumInput id={`est-g-${i}`} label={`Grammes de ${x.nom}`} digits={0} value={x.grammes} onCommit={(g) => scaleItem(i, g)} />
                  </div>
                  <span className="tiny muted">g</span>
                </div>
              ))}
            </div>
          ) : null}
          {est?.remarque ? <p className="small muted">{est.remarque}</p> : null}
          <div className="field">
            <span>C'était</span>
            <div className="chips">
              {SLOTS.map((sl) => (
                <button key={sl.id} type="button" className="chip" aria-pressed={slot === sl.id} onClick={() => setSlot(sl.id)}>{sl.label}</button>
              ))}
              <button type="button" className="chip" aria-pressed={slot === "extra"} onClick={() => setSlot("extra")}>En plus</button>
            </div>
            <p className="tiny faint">{slot === "extra" ? "Ajouté en plus des repas du plan." : "Remplace ce repas du plan dans le décompte."}</p>
          </div>
          <div className="grid2">
            <button className="btn" type="button" onClick={() => { setState("idle"); setEst(null); }}>Refaire</button>
            <button className="btn btn-red" type="button" disabled={!items.length} onClick={save}>Ajouter</button>
          </div>
        </>
      )}
    </Modal>
  );
}

function guessSlot(): Slot | "extra" {
  const h = new Date().getHours();
  if (h < dayStartHour(store.state.profile)) return "soir";
  if (h < 11) return "matin";
  if (h < 15) return "midi";
  if (h < 18) return "collation";
  return "soir";
}

function Shopping({ s, today }: { s: StoreState; today: string }) {
  const [open, setOpen] = useState(false);
  const groups = useMemo(() => {
    if (!open) return [];
    return shoppingList(today, 7, (d) => {
      const dm = dayModel(s, d)!;
      return { plan: dm.plan, targets: dm.targets, day: dm.day };
    });
  }, [open, s, today]);
  return (
    <details className="sheet tight" onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="row between"><span className="h3">Liste de courses des 7 prochains jours</span><span className="chev"><Icon name="chev" size={16} /></span></summary>
      {open ? (
        <div className="stack" style={{ marginTop: 10 }}>
          <p className="tiny muted">Tout ce que demandent les repas « maison » prévus, poids crus. Les repas pris dehors ne comptent pas.</p>
          {groups.map((g) => (
            <div key={g.aisle} className="stack-s">
              <span className="label">{g.aisle}</span>
              <ul className="meal-items">
                {g.lines.map((l) => <li key={l.id}><span>{l.name}</span><span>{fmtQty(l)}</span></li>)}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </details>
  );
}

/** Web app : l'estimation passe par l'app Claude, puis on rentre le total ici. */
function MealViaClaude({ today }: { today: string }) {
  const [copied, setCopied] = useState(false);
  const [desc, setDesc] = useState("");
  const [reply, setReply] = useState("");
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState<number | null>(null);
  const [p, setP] = useState<number | null>(null);
  const [c, setC] = useState<number | null>(null);
  const [f, setF] = useState<number | null>(null);
  const [slot, setSlot] = useState<Slot | "extra">(guessSlot());
  const copy = async (text: string) => {
    const ok = await copyText(text);
    setCopied(ok);
    toast(ok ? "Copié : colle-le dans Claude" : "Copie impossible, recopie le texte à la main");
  };
  const fromReply = (t: string) => {
    setReply(t);
    const r = parseTotals(t);
    if (r.kcal) setKcal(r.kcal);
    if (r.p !== undefined) setP(r.p);
    if (r.c !== undefined) setC(r.c);
    if (r.f !== undefined) setF(r.f);
  };
  const add = () => {
    if (!kcal) return;
    const item: FoodItem = {
      id: `ph${Date.now().toString(36)}`, name: name.trim() || "Repas estimé par Claude", kcal: Math.round(kcal), p: Math.round(p ?? 0),
      c: c ?? undefined, f: f ?? undefined, src: "photo", slot: slot === "extra" ? undefined : slot, t: nowHM(),
    };
    store.updateDay(today, (d) => {
      const meals = { ...(d.meals ?? {}) };
      if (slot !== "extra") meals[slot] = { ...(meals[slot] ?? {}), replaced: true, done: false };
      return { ...d, extras: [...(d.extras ?? []), item], meals };
    });
    toast(`${n0(kcal)} kcal ajoutées`);
    setReply(""); setName(""); setKcal(null); setP(null); setC(null); setF(null); setCopied(false); setDesc("");
  };
  return (
    <section className="sheet corner-red stack">
      <h2 className="h2">Photo d'un repas</h2>
      <ol className="ol small">
        <li>Copie la demande, ouvre Claude.</li>
        <li>Dans Claude, prends ton assiette en photo, colle la demande, envoie.</li>
        <li>Copie la réponse de Claude et colle-la ici : les chiffres se remplissent.</li>
      </ol>
      <div className="grid2">
        <button className="btn btn-ink" type="button" onClick={() => void copy(MEAL_PROMPT)}>Copier la demande</button>
        <a className={`btn ${copied ? "btn-red" : ""}`} href={CLAUDE_NEW} target="_blank" rel="noopener noreferrer">Ouvrir Claude <Icon name="link" size={16} /></a>
      </div>
      <details>
        <summary className="small link" style={{ textDecoration: "underline" }}>Pas de photo ? Décris ton repas</summary>
        <div className="row" style={{ marginTop: 8 }}>
          <input id="meal-desc" className="input grow" placeholder="Ex. : kebab pita, sauce blanche, frites moyennes" value={desc} onChange={(e) => setDesc(e.target.value)} />
          <button className="btn" type="button" disabled={desc.trim().length < 3} onClick={() => void copy(MEAL_TEXT_PROMPT + desc.trim())}>Copier</button>
        </div>
      </details>
      <label className="field"><span>Réponse de Claude</span>
        <textarea id="meal-reply" className="textarea" placeholder="Colle ici la réponse (la ligne « Total : … kcal » suffit)" value={reply} onChange={(e) => fromReply(e.target.value)} />
      </label>
      <div className="grid2">
        <label className="field"><span>kcal</span><NumInput id="mv-kcal" label="Calories" digits={0} value={kcal} onCommit={setKcal} /></label>
        <label className="field"><span>Protéines (g)</span><NumInput id="mv-p" label="Protéines" digits={0} value={p} onCommit={setP} /></label>
        <label className="field"><span>Glucides (g)</span><NumInput id="mv-c" label="Glucides" digits={0} value={c} onCommit={setC} /></label>
        <label className="field"><span>Lipides (g)</span><NumInput id="mv-f" label="Lipides" digits={0} value={f} onCommit={setF} /></label>
      </div>
      <input id="mv-name" className="input" placeholder="Nom (facultatif) : poulet curry, kebab…" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="field">
        <span>C'était</span>
        <div className="chips">
          {SLOTS.map((sl) => <button key={sl.id} type="button" className="chip" aria-pressed={slot === sl.id} onClick={() => setSlot(sl.id)}>{sl.label}</button>)}
          <button type="button" className="chip" aria-pressed={slot === "extra"} onClick={() => setSlot("extra")}>En plus</button>
        </div>
      </div>
      <button className="btn btn-red" type="button" disabled={!kcal} onClick={add}>Ajouter à ma journée</button>
    </section>
  );
}
