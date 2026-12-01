import { test } from "node:test";
import assert from "node:assert/strict";
import { weekSchedule, planDay, prescribe, campIndex, weekOf } from "../src/engine/plan";
import { dayTargets, dayMeals, dayTotals, scaleRecipe, base, shoppingList, fmtQty } from "../src/engine/nutrition";
import { scoreDay } from "../src/engine/score";
import { weightTrend, weeklyAdjustment, projection } from "../src/engine/progress";
import { suggest, parseRange } from "../src/engine/training";
import { RECIPES } from "../src/data/foods";
import { SESSIONS } from "../src/data/sessions";
import { EXERCISES } from "../src/data/exercises";
import { addDays, weekday, sleepHours } from "../src/lib/dates";
import { plannedDeficit } from "../src/engine/model";
import type { Profile, DayDoc } from "../src/engine/types";

const P: Profile = {
  v: 1, setupDone: true, sex: "h", age: 20, heightCm: 180, startWeightKg: 95,
  bodyStart: "gras", goal: "auto", level: "debutant", injuries: [],
  clubDays: [1, 3], clubTime: "soir", flexDefault: "shadowCorde", wakeTime: "08:00", stepsBaseline: 5000,
  homeEquipment: ["elastiques", "barre_traction", "corde"],
  periods: [{ id: "noel", start: "2026-12-19", end: "2027-01-03", label: "Noël en famille", equipment: ["elastiques", "corde"] }],
  creatineLoading: true, kcalAdjust: 0,
};

test("journée de l'appli jusqu'à 5 h", async () => {
  const { appDate } = await import("../src/lib/dates");
  const { dayStartHour } = await import("../src/engine/types");
  assert.equal(appDate(new Date(2026, 11, 2, 1, 30), 5), "2026-12-01", "1 h 30 : encore la veille");
  assert.equal(appDate(new Date(2026, 11, 2, 4, 59), 5), "2026-12-01");
  assert.equal(appDate(new Date(2026, 11, 2, 5, 0), 5), "2026-12-02", "5 h : nouvelle journée");
  assert.equal(appDate(new Date(2026, 11, 2, 23, 59), 5), "2026-12-02");
  assert.equal(appDate(new Date(2026, 11, 2, 1, 30), 0), "2026-12-02", "option coupée : minuit");
  assert.equal(appDate(new Date(2027, 0, 1, 2, 0), 5), "2026-12-31", "nuit du réveillon");
  assert.equal(appDate(new Date(2026, 11, 1, 3, 0), 5), "2026-11-30", "changement de mois");
  assert.equal(appDate(new Date(2027, 2, 28, 3, 30), 5), "2027-03-27", "nuit du passage à l'heure d'été");
  assert.equal(dayStartHour(P), 5, "active par défaut");
  assert.equal(dayStartHour({ ...P, modules: { jour5h: false } }), 0);
});

test("raccourci du réveil : texte du jour", async () => {
  const { reveilJour, reveilPayload, reveilURL } = await import("../src/engine/reveil");
  const at = (d: string) => {
    const plan = planDay(d, P);
    return reveilJour(plan, dayTargets(P, plan, 95), P);
  };
  const boxe = at("2026-12-01");
  assert.equal(boxe.titre, "Boxe au club");
  assert.equal(boxe.boxe, 1);
  assert.match(boxe.texte, /75 min, le soir/);
  assert.match(boxe.sansBoxe ?? "", /Shadow \+ corde/);
  assert.match(boxe.texte, /Objectif : .* pas\./);
  const libre = at("2026-12-05");
  assert.equal(libre.titre, "Séance libre");
  assert.match(libre.texte, /boxe au club, carrure à la salle ou cardio/);
  const semaine = ["2026-11-30", "2026-12-02", "2026-12-04", "2026-12-06"].map(at);
  assert.ok(semaine.some((j) => j.titre.startsWith("Salle : ")), "une séance de salle dans la semaine");
  assert.ok(semaine.some((j) => j.titre === "Repos"), "un repos dans la semaine");
  assert.equal(at("2026-12-25").titre, "Jour de fête");
  const noel = ["2026-12-21", "2026-12-22", "2026-12-23"].map(at);
  assert.ok(noel.every((j) => !j.titre.startsWith("Salle") && j.titre !== "Boxe au club"), "à Noël, ni salle ni club");
  assert.equal(at("2027-01-31").titre, "Jour J");
  const payload = JSON.parse(reveilPayload({ "2026-12-01": boxe }, "2026-12-01"));
  assert.equal(payload.camp, 1);
  assert.equal(payload["2026-12-01"].titre, "Boxe au club");
  assert.match(reveilURL("{}"), /^shortcuts:\/\/run-shortcut\?name=Camp%20matin&input=text&text=/);
});

test("dates", () => {
  assert.equal(weekday("2026-11-30"), 0);
  assert.equal(weekday("2027-01-31"), 6);
  assert.equal(campIndex("2027-01-31"), 63);
  assert.equal(weekOf("2027-01-25"), 9);
  assert.equal(sleepHours("00:30", "07:15"), 6.75);
  assert.equal(sleepHours("23:00", "07:00"), 8);
});

test("semaine type : club mardi/jeudi", () => {
  const s = weekSchedule(P);
  assert.deepEqual(s, ["A", "club", "rest", "club", "B", "flex", "rest"]);
  const s3 = weekSchedule({ ...P, clubDays: [0, 2, 4] });
  assert.equal(s3.filter((x) => x === "club").length, 3);
  assert.equal(s3.filter((x) => x === "A" || x === "B").length, 2);
  assert.equal(s3.includes("flex"), false);
  const none = weekSchedule({ ...P, clubDays: [] });
  assert.equal(none.filter((x) => x !== "rest").length, 3);
});

test("séances selon les périodes", () => {
  assert.equal(planDay("2026-11-30", P).sessionId, "salleA1");
  assert.equal(planDay("2026-12-01", P).sessionId, "boxeClub");
  assert.equal(planDay("2026-12-21", P).sessionId, "maisonA");
  assert.equal(planDay("2026-12-22", P).sessionId, "shadowCorde");
  assert.equal(planDay("2026-12-25", P).sessionId, "fete");
  assert.equal(planDay("2027-01-04", P).sessionId, "salleA2");
  assert.equal(planDay("2027-01-31", P).sessionId, "jourJ");
  const day: DayDoc = { session: { override: "salleC" } };
  assert.equal(planDay("2026-12-05", P, day).sessionId, "salleC1");
  assert.equal(planDay("2026-12-26", P, day).sessionId, "maisonA");
});

test("prescription par semaine", () => {
  const a = SESSIONS.salleA1;
  assert.equal(prescribe(a, { week: 1, atHome: false }).blocks[0].sets, 2);
  assert.equal(prescribe(a, { week: 2, atHome: false }).blocks[0].sets, 3);
  assert.equal(prescribe(SESSIONS.salleA2, { week: 8, atHome: false }).blocks[0].sets, 4);
  assert.equal(prescribe(SESSIONS.salleA2, { week: 8, atHome: false }).blocks[3].sets, 3);
  assert.equal(prescribe(SESSIONS.salleA2, { week: 9, atHome: false }).blocks[0].sets, 2);
});

test("toutes les séances pointent vers des exercices connus", () => {
  for (const s of Object.values(SESSIONS)) for (const b of s.blocks ?? []) assert.ok(EXERCISES[b.ex], `${s.id} → ${b.ex}`);
  for (const e of Object.values(EXERCISES)) for (const a of e.alts) assert.ok(EXERCISES[a], `${e.id} alt ${a}`);
});

test("calories et macros cohérentes", () => {
  const b = base(P, 95);
  assert.ok(b.tdee > 2900 && b.tdee < 3200, `tdee ${b.tdee}`);
  assert.ok(b.deficit > 600 && b.deficit < 800, `deficit ${b.deficit}`);
  const t = dayTargets(P, planDay("2026-11-30", P), 95);
  assert.ok(t.kcal > 2200 && t.kcal < 2500, `kcal ${t.kcal}`);
  assert.equal(t.p, 165);
  const macroKcal = t.p * 4 + t.c * 4 + t.f * 9;
  assert.ok(Math.abs(macroKcal - t.kcal) < 40, `macros ${macroKcal} vs ${t.kcal}`);
  const fete = dayTargets(P, planDay("2026-12-25", P), 95);
  assert.ok(Math.abs(fete.kcal - b.tdee) < 10);
  const noel = dayTargets(P, planDay("2026-12-21", P), 95);
  assert.ok(noel.kcal > t.kcal, "déficit plus léger pendant Noël");
  assert.equal(t.bed, "01:00");
  assert.equal(dayTargets(P, planDay("2026-12-14", P), 95).bed, "00:00");
  assert.equal(dayTargets(P, planDay("2026-12-14", P), 95).cafCutoff, "16:00");
  console.log("Cibles lundi 30 nov :", { kcal: t.kcal, p: t.p, c: t.c, f: t.f, eau: t.water, pas: t.steps, coucher: t.bed, cafeine: t.cafCutoff });
});

test("recettes : quantités ajustées proches de la cible", () => {
  const t = dayTargets(P, planDay("2026-11-30", P), 95);
  for (const r of RECIPES) {
    const slot = r.slots[0];
    const share = { matin: 0.25, midi: 0.32, collation: 0.13, soir: 0.3 }[slot];
    const target = { kcal: t.kcal * share, p: t.p * share, c: t.c * share, f: t.f * share };
    const { macros, items } = scaleRecipe(r, target);
    const gap = Math.abs(macros.kcal - target.kcal) / target.kcal;
    assert.ok(gap < 0.3, `${r.id}: ${Math.round(macros.kcal)} kcal pour ${Math.round(target.kcal)}`);
    assert.ok(items.every((i) => i.g > 0));
  }
  const meals = dayMeals(planDay("2026-11-30", P), t);
  const total = meals.reduce((s, m) => s + m.macros.kcal, 0);
  const prot = meals.reduce((s, m) => s + m.macros.p, 0);
  console.log("Plan du 30 nov :", meals.map((m) => `${m.label}: ${m.name} ${Math.round(m.macros.kcal)} kcal ${Math.round(m.macros.p)} g P`), Math.round(total), Math.round(prot));
  assert.ok(Math.abs(total - t.kcal) / t.kcal < 0.12, `total ${total} vs ${t.kcal}`);
  assert.ok(prot >= t.p * 0.85, `protéines ${prot}`);
  const ids = new Set(meals.map((m) => m.id));
  assert.equal(ids.size, 4);
  const lundi2 = dayMeals(planDay("2026-12-01", P), t);
  assert.notEqual(lundi2[0].id, meals[0].id, "rotation quotidienne");
});

test("score et croix", () => {
  const plan = planDay("2026-11-30", P);
  const t = dayTargets(P, plan, 95);
  const meals = dayMeals(plan, t).map((m) => ({ ...m, done: true }));
  const day: DayDoc = { steps: 9000, sleep: { bed: "00:45", wake: "08:00" }, water: 3500, supp: { creatine: true }, session: { done: true } };
  const sc = scoreDay(day, plan, t, dayTotals(meals, day));
  assert.ok(sc.total >= 95, `score ${sc.total}`);
  const empty = scoreDay({}, plan, t, dayTotals(dayMeals(plan, t), {}));
  assert.equal(empty.total, 0);
  const flex = planDay("2026-12-05", P);
  assert.equal(flex.optional, true);
  const sc2 = scoreDay({ ...day, session: {} }, flex, t, dayTotals(meals, day));
  assert.ok(sc2.parts.every((p) => p.key !== "seance"));
});

test("tendance, ajustement, projection", () => {
  const days: Record<string, DayDoc> = {};
  for (let i = 0; i < 21; i++) days[addDays("2026-11-30", i)] = { weight: 95 - i * 0.02 + (i % 2 ? 0.4 : -0.4) };
  const tr = weightTrend(days);
  assert.equal(tr.length, 21);
  assert.ok(tr[20].t < 95 && tr[20].t > 93.5);
  const adj = weeklyAdjustment(3, days, 0.8);
  assert.equal(adj.delta, -150, adj.reason);
  const adj2 = weeklyAdjustment(2, days, 0.8);
  assert.equal(adj2.delta, 0);
  const pr = projection(P, (d) => plannedDeficit(P, d));
  console.log("Projection :", { gras: pr.fatKg.toFixed(1), fourchette: [pr.low.toFixed(1), pr.high.toFixed(1)], poidsFin: pr.endWeight.toFixed(1) });
  assert.ok(pr.fatKg > 4 && pr.fatKg < 8);
});

test("progression des charges", () => {
  assert.deepEqual(parseRange("8-12"), [8, 12]);
  assert.deepEqual(parseRange("10 / côté"), [10, 10]);
  assert.equal(parseRange("40 s"), null);
  const ex = EXERCISES.chest_press;
  const block = SESSIONS.salleA1.blocks![1];
  const up = suggest(ex, block, { date: "2026-11-30", sets: [{ kg: 40, reps: 12, done: true }, { kg: 40, reps: 12, done: true }] });
  assert.equal(up.kg, 42.5);
  const keep = suggest(ex, block, { date: "2026-11-30", sets: [{ kg: 40, reps: 10, done: true }, { kg: 40, reps: 9, done: true }] });
  assert.equal(keep.kg, 40);
  const legs = suggest(EXERCISES.presse, SESSIONS.salleA1.blocks![0], { date: "x", sets: [{ kg: 100, reps: 12, done: true }, { kg: 100, reps: 12, done: true }] });
  assert.equal(legs.kg, 105);
});

test("liste de courses", () => {
  const lists = shoppingList("2026-11-30", 7, (d) => {
    const plan = planDay(d, P);
    return { plan, targets: dayTargets(P, plan, 95) };
  });
  assert.ok(lists.length >= 3);
  const all = lists.flatMap((l) => l.lines);
  console.log("Courses 7 jours :", all.slice(0, 8).map((l) => `${l.name} ${fmtQty(l)}`).join(" · "));
  assert.ok(all.every((l) => l.g > 0));
});

test("lecture de la réponse de Claude pour un repas", async () => {
  const { parseTotals } = await import("../src/claude/coach");
  assert.deepEqual(parseTotals("Total : 650 kcal, 45 g de protéines, 70 g de glucides, 20 g de lipides\nDétail…"), { kcal: 650, p: 45, c: 70, f: 20 });
  assert.deepEqual(parseTotals("**Total : 1 250 kcal, 62,5 g de protéines, 140 g de glucides, 48 g de lipides**"), { kcal: 1250, p: 63, c: 140, f: 48 });
  assert.equal(parseTotals("Environ 480 kcal et 30 g protéines").kcal, 480);
});

test("fatigue musculaire façon openGym", async () => {
  const { stimuli, fatigueAt, stateOf, hoursUntilReady } = await import("../src/engine/recovery");
  const done = (n: number, kg = 40, reps = 10) => Array.from({ length: n }, () => ({ kg, reps, done: true }));
  const end = new Date(2026, 11, 7, 19, 0).getTime();
  const days: Record<string, DayDoc> = {
    "2026-12-07": { session: { done: true, finishedAt: end, sets: { presse: done(3, 100), chest_press: done(3), pulldown: done(3), leg_curl: done(3), lat_cable: done(3, 6) } } },
  };
  const list = stimuli(days, () => "salleA1", "2026-12-08");
  assert.equal(list.length, 1);
  const f0 = fatigueAt(list, end + 3600e3);
  assert.ok(f0.quadriceps > 0.3 && f0.quadriceps < 0.6, `quadriceps ${f0.quadriceps}`);
  assert.ok(f0.ischios > 0.25, "ischios touchés par le leg curl");
  assert.equal(f0.biceps < f0.dorsaux, true);
  assert.equal(stateOf(f0.mollets), "pret", `mollets ${f0.mollets}`);
  const f2 = fatigueAt(list, end + 72 * 3600e3);
  assert.equal(stateOf(f2.quadriceps), "pret");
  assert.ok(f2.quadriceps < f0.quadriceps);
  const h = hoursUntilReady(list, "pecs", end);
  assert.ok(h > 12 && h < 60, `pecs prêts dans ${h} h`);
  const boxe = stimuli({ "2026-12-08": { session: { done: true, min: 90, rpe: 9 } } }, () => "boxeClub", "2026-12-08");
  const fb = fatigueAt(boxe, boxe[0].t + 1);
  assert.ok(fb.epaules_lat > fb.quadriceps, "la boxe charge les épaules");
});

test("boissons au cl près", async () => {
  const { drinkEffect, waterMl, cafMg, lateCaffeine, hadSugaryDrink } = await import("../src/engine/drinks");
  assert.equal(drinkEffect({ k: "eau", cl: 33 }).waterMl, 330);
  assert.equal(drinkEffect({ k: "cafe", cl: 3 }).cafMg, 65);
  assert.equal(drinkEffect({ k: "cafe", cl: 25 }).cafMg, 120);
  assert.equal(drinkEffect({ k: "soda0", cl: 33 }).kcal, 0);
  assert.equal(drinkEffect({ k: "soda0", cl: 33 }).cafMg, 32);
  assert.equal(Math.round(drinkEffect({ k: "soda", cl: 33 }).kcal), 139);
  assert.equal(Math.round(drinkEffect({ k: "soda", cl: 33 }).sugar), 35);
  assert.equal(Math.round(drinkEffect({ k: "biere", cl: 25 }).kcal), 105);
  assert.equal(drinkEffect({ k: "biere", cl: 50 }).alcohol, 2);
  assert.equal(drinkEffect({ k: "eau", cl: 0 }).waterMl, 0);

  const day: DayDoc = {
    water: 500,
    caf: [{ k: "espresso", mg: 65, t: "09:00" }],
    drinks: [
      { id: "a", k: "eau", cl: 150, t: "10:00" },
      { id: "b", k: "cafe", cl: 25, t: "11:00" },
      { id: "c", k: "biere", cl: 50, t: "20:00" },
      { id: "d", k: "soda", cl: 33, t: "18:30" },
    ],
  };
  assert.equal(waterMl(day), 2000);
  assert.equal(cafMg(day), 65 + 120 + 32);
  assert.equal(lateCaffeine(day, "17:00"), true, "le soda de 18 h 30 a de la caféine");
  assert.equal(lateCaffeine({ ...day, drinks: day.drinks!.filter((x) => x.k !== "soda") }, "17:00"), false, "la bière n'a pas de caféine");
  assert.equal(lateCaffeine({ drinks: [{ id: "n", k: "cafe", cl: 3, t: "01:30" }] }, "17:00"), true, "un café à 1 h 30 est tardif");
  assert.equal(lateCaffeine({ drinks: [{ id: "m", k: "cafe", cl: 3, t: "08:30" }] }, "17:00"), false);
  assert.equal(hadSugaryDrink(day), true);

  const plan = planDay("2026-11-30", P);
  const t = dayTargets(P, plan, 95);
  const tot = dayTotals(dayMeals(plan, t), day);
  assert.equal(Math.round(tot.kcal), 210 + 139);
  assert.equal(tot.fromDrinks, tot.kcal);
  assert.equal(tot.alcohol, 2);
  assert.equal(tot.logged, true);
  const onlyWater = dayTotals(dayMeals(plan, t), { drinks: [{ id: "e", k: "eau", cl: 50, t: "08:00" }] });
  assert.equal(onlyWater.logged, false, "de l'eau ne compte pas comme un repas noté");

  const { drinksLine } = await import("../src/claude/coach");
  assert.equal(drinksLine(day), "boissons : eau 2 L, café 25 cl à 11:00, bière 50 cl à 20:00, soda avec sucre 33 cl à 18:30, caféine 217 mg");
  assert.equal(drinksLine({}), "");

  const full: DayDoc = { drinks: [{ id: "f", k: "eau", cl: Math.ceil(t.water / 10), t: "12:00" }] };
  const sc = scoreDay(full, plan, t, dayTotals(dayMeals(plan, t), full));
  assert.equal(sc.parts.find((x) => x.key === "eau")?.ok, true, "l'eau au cl près compte pour l'objectif");
});
