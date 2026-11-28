const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/logic');

test('num parses Slovak decimals and rejects garbage', () => {
  assert.equal(L.num('6,4'), 6.4);
  assert.equal(L.num(''), null);
  assert.equal(L.num('abc'), null);
  assert.equal(L.num(0), 0);
});

test('scale and toPer100 round-trip', () => {
  const per100 = { kcal: 130, carbs_g: 28, sugars_g: 0.1, protein_g: 2.7, fat_g: 0.3, fiber_g: null };
  const n = L.scale(per100, 180);
  assert.equal(n.kcal, 234);
  assert.equal(n.fiber_g, null);
  assert.equal(L.toPer100(n, 180).kcal, 130);
  assert.equal(L.toPer100(n, 0), null);
});

test('sumNutrients keeps unknown as unknown and flags partial totals', () => {
  const { totals, partial } = L.sumNutrients([{ kcal: 100, fiber_g: null }, { kcal: 50, fiber_g: 2 }]);
  assert.equal(totals.kcal, 150);
  assert.equal(totals.fiber_g, 2);
  assert.equal(partial.fiber_g, true);
  assert.equal(totals.sugars_g, null);
  assert.equal(L.sumNutrients([]).totals.kcal, 0);
});

test('itemFromAnalysis handles portion and per-100 g bases', () => {
  const a = L.itemFromAnalysis({ name: 'Ryža', grams: 200, basis: 'portion', nutrition: { kcal: 260, carbs_g: 56, sugars_g: 0, protein_g: 5, fat_g: 0.6, fiber_g: 0.8 } });
  assert.equal(a.per100.kcal, 130);
  const regrams = L.setItemGrams(a, '100');
  assert.equal(regrams.nutrients.kcal, 130);
  const b = L.itemFromAnalysis({ name: 'Jogurt', grams: null, serving_g: 150, basis: 'per100g', nutrition: { kcal: 60, carbs_g: 4, sugars_g: 4, protein_g: 10, fat_g: 0, fiber_g: 0 } });
  assert.equal(b.grams, 150);
  assert.equal(b.nutrients.kcal, 90);
  const c = L.itemFromAnalysis({ name: 'Polievka', grams: null, basis: 'portion', nutrition: { kcal: 120 } });
  assert.equal(c.per100, null);
  assert.equal(c.nutrients.kcal, 120);
});

test('setItemNutrient updates per100 so later gram changes stay consistent', () => {
  let it = L.itemFromAnalysis({ name: 'X', grams: 50, basis: 'portion', nutrition: { kcal: 100 } });
  it = L.setItemNutrient(it, 'carbs_g', '10');
  it = L.setItemGrams(it, 100);
  assert.equal(it.nutrients.carbs_g, 20);
  assert.equal(it.nutrients.kcal, 200);
});

test('itemFromOFF converts kJ and uses serving size', () => {
  const it = L.itemFromOFF({ product_name: 'Vločky', brands: 'Značka, Iná', serving_quantity: '40', nutriments: { 'energy-kj_100g': 1569, carbohydrates_100g: 60, sugars_100g: '1,2', proteins_100g: 13, fat_100g: 7, fiber_100g: 10 } }, '123');
  assert.equal(it.name, 'Vločky · Značka');
  assert.equal(it.per100.kcal, 375);
  assert.equal(it.per100.sugars_g, 1.2);
  assert.equal(it.grams, 40);
  assert.equal(it.nutrients.carbs_g, 24);
  assert.equal(L.itemFromOFF(null), null);
});

test('glucose status needs a valid personal range', () => {
  assert.equal(L.glucoseStatus(6, {}), null);
  assert.equal(L.glucoseStatus(6, { glucoseLow: '4', glucoseHigh: '8' }), 'in');
  assert.equal(L.glucoseStatus(3.5, { glucoseLow: '4', glucoseHigh: '8' }), 'low');
  assert.equal(L.glucoseStatus(9, { glucoseLow: '4,0', glucoseHigh: '8,0' }), 'high');
  assert.equal(L.validGlucose(0.2), false);
  assert.equal(L.validGlucose(6.4), true);
});

test('summarize covers only the period and ignores days without food', () => {
  const now = new Date(2026, 10, 28, 12);
  const yesterday = new Date(2026, 10, 27, 9);
  const entries = [
    { type: 'food', at: now.toISOString(), nutrients: { kcal: 500 } },
    { type: 'food', at: yesterday.toISOString(), nutrients: { kcal: 300 } },
    { type: 'glucose', at: now.toISOString(), value: 6 },
    { type: 'glucose', at: yesterday.toISOString(), value: 9 },
    { type: 'glucose', at: new Date(2026, 9, 1).toISOString(), value: 15 },
  ];
  const s = L.summarize(entries, 7, now, { glucoseLow: 4, glucoseHigh: 8 });
  assert.equal(s.foodDays, 2);
  assert.equal(s.avg.kcal, 400);
  assert.equal(s.count, 2);
  assert.equal(s.max, 9);
  assert.equal(s.inRangePct, 50);
  assert.equal(s.daily.length, 7);
  assert.equal(s.daily[6].glucose, 6);
});

test('withTime and formatting', () => {
  const d = L.withTime(new Date(2026, 0, 1), '7:05');
  assert.equal(L.timeText(d), '07:05');
  assert.equal(L.withTime(new Date(), '25:00'), null);
  assert.equal(L.fmt(1420), '1 420');
  assert.equal(L.fmt(6.44), '6,4');
  assert.equal(L.fmt(null), '—');
});
