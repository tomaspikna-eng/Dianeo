// Čistá logika bez React Native – testovateľná cez `node --test`.

const KEYS = ['kcal', 'carbs_g', 'sugars_g', 'protein_g', 'fat_g', 'fiber_g'];
const LABELS = { kcal: 'Kalórie', carbs_g: 'Sacharidy', sugars_g: 'Cukry', protein_g: 'Bielkoviny', fat_g: 'Tuky', fiber_g: 'Vláknina' };
const SHORT = { kcal: 'kcal', carbs_g: 'Sach.', sugars_g: 'Cukry', protein_g: 'Biel.', fat_g: 'Tuky', fiber_g: 'Vlák.' };
const UNIT = (k) => (k === 'kcal' ? 'kcal' : 'g');
const GRAMS_PER_SJ = 10; // 1 sacharidová jednotka = 10 g sacharidov

const GLUCOSE_CONTEXTS = [
  { id: 'fasting', label: 'Nalačno' },
  { id: 'before', label: 'Pred jedlom' },
  { id: 'after', label: 'Po jedle' },
  { id: 'bedtime', label: 'Pred spaním' },
  { id: 'other', label: 'Iné' },
];
const MEALS = ['Raňajky', 'Desiata', 'Obed', 'Olovrant', 'Večera', 'Iné'];

const num = (v) => {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim().replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const valid = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const round1 = (v) => Math.round(v * 10) / 10;
const emptyNutrients = () => Object.fromEntries(KEYS.map((k) => [k, null]));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

function scale(per100, grams) {
  return Object.fromEntries(KEYS.map((k) => [k, per100 && valid(per100[k]) && valid(grams) ? round1((per100[k] * grams) / 100) : null]));
}

function toPer100(nutrients, grams) {
  if (!valid(grams) || grams === 0) return null;
  return Object.fromEntries(KEYS.map((k) => [k, valid(nutrients?.[k]) ? round1((nutrients[k] * 100) / grams) : null]));
}

// Súčet so sledovaním neúplnosti: neznáma hodnota sa nepočíta ako nula.
function sumNutrients(list) {
  const totals = {};
  const partial = {};
  for (const k of KEYS) {
    let sum = 0;
    let known = 0;
    for (const n of list) {
      if (valid(n?.[k])) {
        sum += n[k];
        known++;
      }
    }
    totals[k] = known ? round1(sum) : list.length ? null : 0;
    partial[k] = known > 0 && known < list.length;
  }
  return { totals, partial };
}

function itemFromAnalysis(it) {
  const grams = it.basis === 'per100g' ? (valid(it.serving_g) && it.serving_g > 0 ? it.serving_g : 100) : it.grams;
  if (it.basis === 'per100g') {
    const per100 = { ...emptyNutrients(), ...it.nutrition };
    return { id: newId(), name: it.name, grams, per100, nutrients: scale(per100, grams) };
  }
  const nutrients = { ...emptyNutrients(), ...it.nutrition };
  return { id: newId(), name: it.name, grams: valid(grams) ? grams : null, per100: toPer100(nutrients, grams), nutrients };
}

// Open Food Facts → položka (hodnoty na 100 g, predvolená porcia z obalu alebo 100 g)
function itemFromOFF(product, code) {
  if (!product) return null;
  const n = product.nutriments || {};
  const pick = (...names) => {
    for (const name of names) {
      const v = num(n[name]);
      if (valid(v)) return round1(v);
    }
    return null;
  };
  let kcal = pick('energy-kcal_100g');
  if (kcal === null) {
    const kj = pick('energy-kj_100g', 'energy_100g');
    kcal = kj === null ? null : round1(kj / 4.184);
  }
  const per100 = {
    kcal,
    carbs_g: pick('carbohydrates_100g'),
    sugars_g: pick('sugars_100g'),
    protein_g: pick('proteins_100g'),
    fat_g: pick('fat_100g'),
    fiber_g: pick('fiber_100g'),
  };
  const serving = num(product.serving_quantity);
  const grams = valid(serving) && serving > 0 && serving <= 2000 ? serving : 100;
  const name = [product.product_name_sk || product.product_name_cs || product.product_name, product.brands?.split(',')[0]]
    .filter(Boolean)
    .join(' · ') || `Produkt ${code}`;
  return { id: newId(), name, grams, per100, nutrients: scale(per100, grams), ean: code };
}

function setItemGrams(item, grams) {
  const g = num(grams);
  if (item.per100 && valid(g)) return { ...item, grams: g, nutrients: scale(item.per100, g) };
  return { ...item, grams: g };
}

function setItemNutrient(item, key, value) {
  const v = num(value);
  const nutrients = { ...item.nutrients, [key]: valid(v) ? v : null };
  const per100 = valid(item.grams) && item.grams > 0 ? { ...(item.per100 || emptyNutrients()), [key]: valid(v) ? round1((v * 100) / item.grams) : null } : item.per100;
  return { ...item, nutrients, per100 };
}

function dayKey(d = new Date()) {
  d = new Date(d);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const byTimeDesc = (a, b) => new Date(b.at) - new Date(a.at);

function entriesOn(entries, date) {
  const key = dayKey(date);
  return entries.filter((e) => dayKey(e.at) === key).sort(byTimeDesc);
}

function dayTotals(entries, date) {
  return sumNutrients(entriesOn(entries, date).filter((e) => e.type === 'food').map((e) => e.nutrients));
}

function lastGlucose(entries) {
  return entries.filter((e) => e.type === 'glucose').sort(byTimeDesc)[0] || null;
}

function glucoseStatus(value, profile) {
  const low = num(profile?.glucoseLow);
  const high = num(profile?.glucoseHigh);
  if (!valid(value) || !valid(low) || !valid(high) || low >= high) return null;
  if (value < low) return 'low';
  if (value > high) return 'high';
  return 'in';
}

function validGlucose(v) {
  return valid(v) && v >= 0.5 && v <= 40;
}

function summarize(entries, days, end = new Date(), profile = null) {
  const dates = Array.from({ length: days }, (_, i) => {
    const d = new Date(end);
    d.setDate(d.getDate() - (days - 1 - i));
    return dayKey(d);
  });
  const set = new Set(dates);
  const inRange = entries.filter((e) => set.has(dayKey(e.at)));
  const glucose = inRange.filter((e) => e.type === 'glucose' && valid(e.value));
  const values = glucose.map((g) => g.value);
  const foodDays = dates
    .map((date) => ({ date, foods: inRange.filter((e) => e.type === 'food' && dayKey(e.at) === date) }))
    .filter((d) => d.foods.length);
  const avg = {};
  for (const k of KEYS) {
    const per = foodDays.map((d) => sumNutrients(d.foods.map((f) => f.nutrients)).totals[k]).filter(valid);
    avg[k] = per.length ? round1(per.reduce((s, v) => s + v, 0) / per.length) : null;
  }
  const daily = dates.map((date) => {
    const vs = glucose.filter((g) => dayKey(g.at) === date).map((g) => g.value);
    return { date, glucose: vs.length ? round1(vs.reduce((s, v) => s + v, 0) / vs.length) : null };
  });
  const statuses = values.map((v) => glucoseStatus(v, profile)).filter(Boolean);
  return {
    days,
    foodDays: foodDays.length,
    count: values.length,
    glucoseAvg: values.length ? round1(values.reduce((s, v) => s + v, 0) / values.length) : null,
    min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null,
    inRangePct: statuses.length ? Math.round((statuses.filter((s) => s === 'in').length / statuses.length) * 100) : null,
    avg,
    daily,
  };
}

function defaultMeal(date = new Date()) {
  const h = new Date(date).getHours();
  if (h < 10) return 'Raňajky';
  if (h < 12) return 'Desiata';
  if (h < 15) return 'Obed';
  if (h < 18) return 'Olovrant';
  if (h < 22) return 'Večera';
  return 'Iné';
}

// "HH:MM" → Date v daný deň; null pri neplatnom čase
function withTime(base, hhmm) {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  const d = new Date(base);
  d.setHours(h, min, 0, 0);
  return d;
}

const timeText = (at) => {
  const d = new Date(at);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function fmt(v, digits = 1) {
  if (!valid(v)) return '—';
  const r = Math.round(v * 10 ** digits) / 10 ** digits;
  return String(r).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

module.exports = {
  KEYS, LABELS, SHORT, UNIT, GRAMS_PER_SJ, GLUCOSE_CONTEXTS, MEALS,
  num, valid, round1, emptyNutrients, newId, scale, toPer100, sumNutrients,
  itemFromAnalysis, itemFromOFF, setItemGrams, setItemNutrient,
  dayKey, entriesOn, dayTotals, lastGlucose, glucoseStatus, validGlucose, summarize,
  defaultMeal, withTime, timeText, fmt,
};
