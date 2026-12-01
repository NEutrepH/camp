import React, { useState } from "react";
import { store } from "../store/store";
import { DRINKS, MAX_CL, drinkDef, drinkEffect, fmtCl, waterMl, cafMg, isLateForCaffeine } from "../engine/drinks";
import type { DayDoc, DrinkKind, DrinkLog } from "../engine/types";
import { Icon, Modal, d1, n0, nowHM, parseNum, toast } from "./common";

function glasses(a: number): string {
  return `${fmtCl(a)} verre${a >= 2 ? "s" : ""} d'alcool`;
}

/** Ce que compte une boisson, en quelques mots. */
export function drinkShort(x: { k: DrinkKind; cl: number }): string {
  const e = drinkEffect(x);
  const bits: string[] = [];
  if (e.kcal) bits.push(`${n0(e.kcal)} kcal`);
  if (e.cafMg) bits.push(`${e.cafMg} mg caféine`);
  if (e.alcohol) bits.push(glasses(e.alcohol));
  return bits.join(" · ");
}

/** Les boissons notées au cl près aujourd'hui, avec de quoi en retirer une. */
export function DrinkList({ today, day }: { today: string; day: DayDoc }) {
  const list = day.drinks ?? [];
  if (!list.length) return null;
  const remove = (id: string) => store.updateDay(today, (d) => ({ ...d, drinks: (d.drinks ?? []).filter((x) => x.id !== id) }));
  return (
    <div className="list">
      {list.map((x) => {
        const short = drinkShort(x);
        return (
          <div key={x.id} className="list-row">
            <span className="tiny muted num">{x.t}</span>
            <span className="grow stack-s" style={{ gap: 1 }}>
              <span>{drinkDef(x.k).name} <b className="num">{fmtCl(x.cl)} cl</b></span>
              {short ? <span className="tiny muted">{short}</span> : null}
            </span>
            <button className="icon-btn" type="button" aria-label={`Retirer ${drinkDef(x.k).name} ${fmtCl(x.cl)} cl`} onClick={() => remove(x.id)}><Icon name="trash" size={16} /></button>
          </div>
        );
      })}
    </div>
  );
}

export function DrinkModal({ today, day, waterTarget, cafCutoff, onClose }: {
  today: string; day: DayDoc; waterTarget: number; cafCutoff: string; onClose: () => void;
}) {
  const list = day.drinks ?? [];
  const [k, setK] = useState<DrinkKind>(list.length ? list[list.length - 1].k : "eau");
  const [txt, setTxt] = useState("");
  const def = drinkDef(k);
  const cl = parseNum(txt);
  const ok = cl !== null && cl > 0 && cl <= MAX_CL;
  const e = ok ? drinkEffect({ k, cl }) : null;
  const late = isLateForCaffeine(nowHM(), cafCutoff);
  const lateNote = e && e.cafMg && late ? ` Trop tard pour de la caféine (limite ${cafCutoff}) : elle raccourcit le sommeil profond.` : "";

  let preview = def.rule;
  if (cl !== null && cl > MAX_CL) preview = `${MAX_CL} cl au maximum d'un coup.`;
  else if (e) {
    if (k === "eau") preview = `Eau du jour : ${d1((waterMl(day) + e.waterMl) / 1000)} L sur ${d1(waterTarget / 1000)} L.`;
    else if (k === "cafe") preview = `Environ ${e.cafMg} mg de caféine. Total du jour : ${cafMg(day) + e.cafMg} mg sur 400 au maximum.${lateNote}`;
    else if (k === "soda0") preview = `0 kcal, environ ${e.cafMg} mg de caféine (compté comme un cola).${lateNote}`;
    else if (k === "soda") preview = `${n0(e.kcal)} kcal et ${n0(e.sugar)} g de sucre, environ ${e.cafMg} mg de caféine (compté comme un cola).${lateNote}`;
    else preview = `${n0(e.kcal)} kcal et ${glasses(e.alcohol)} (blonde à 5 %).`;
  }

  const add = () => {
    if (!ok || cl === null) return;
    const x: DrinkLog = { id: `${k}:${Date.now().toString(36)}`, k, cl: Math.round(cl * 10) / 10, t: nowHM() };
    store.updateDay(today, (d) => ({ ...d, drinks: [...(d.drinks ?? []), x] }));
    toast(lateNote ? `Noté. Après ${cafCutoff}, la caféine te vole du sommeil profond` : `${def.name} ${fmtCl(x.cl)} cl noté`);
    onClose();
  };

  return (
    <Modal title="Ce que tu bois" onClose={onClose}>
      <div className="chips" role="group" aria-label="Boisson">
        {DRINKS.map((d) => (
          <button key={d.k} type="button" className="chip" aria-pressed={k === d.k} onClick={() => setK(d.k)}>{d.name}</button>
        ))}
      </div>
      <div className="field">
        <span>Quantité</span>
        <div className="cl-input">
          <input id="drink-cl" className="input mono" inputMode="decimal" placeholder="0" aria-label="Quantité en centilitres" value={txt}
            onChange={(ev) => setTxt(ev.target.value)}
            onKeyDown={(ev) => { if (ev.key === "Enter") add(); }} />
          <span aria-hidden="true">cl</span>
        </div>
      </div>
      <div className="chips">
        {def.sizes.map((n) => (
          <button key={n} type="button" className="chip" aria-pressed={cl === n} onClick={() => setTxt(String(n))}>{n} cl</button>
        ))}
      </div>
      <p className="small muted">{preview}</p>
      <button className="btn btn-ink" type="button" disabled={!ok} onClick={add}>Ajouter</button>
      {list.length ? (
        <div className="stack-s">
          <span className="label">Aujourd'hui</span>
          <DrinkList today={today} day={day} />
        </div>
      ) : null}
    </Modal>
  );
}
