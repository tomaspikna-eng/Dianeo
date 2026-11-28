// Kontrola a úprava jedla pred uložením (z fotky, EAN, etikety, popisu aj pri úprave v denníku).
import React, { useMemo, useState } from 'react';
import { View, ScrollView, Pressable, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { C, NUTRIENT_COLORS } from '../theme';
import { T, Card, Field, Chips, Button, Badge, Label, Num, Icon } from '../ui';
import {
  KEYS, SHORT, UNIT, MEALS, GRAMS_PER_SJ, valid, newId, emptyNutrients,
  setItemGrams, setItemNutrient, sumNutrients, withTime, timeText, defaultMeal, fmt,
} from '../logic';

const SOURCE_LABEL = { photo: 'Fotografia', label: 'Etiketa', ean: 'EAN kód', text: 'Popis', manual: 'Ručne' };

export default function FoodReview({ initial, onSave, onCancel, onDelete }) {
  const editing = Boolean(initial.id);
  const [items, setItems] = useState(initial.items.length ? initial.items : [blankItem()]);
  const [meal, setMeal] = useState(initial.meal || defaultMeal(initial.at || new Date()));
  const [time, setTime] = useState(timeText(initial.at || new Date()));
  const estimated = initial.source === 'photo' || initial.source === 'text' || initial.source === 'label';

  const { totals, partial } = useMemo(() => sumNutrients(items.map((i) => i.nutrients)), [items]);

  const update = (id, fn) => setItems((list) => list.map((it) => (it.id === id ? fn(it) : it)));
  const removeItem = (id) => setItems((list) => (list.length > 1 ? list.filter((it) => it.id !== id) : list));
  const stepGrams = (it, delta) => update(it.id, (x) => setItemGrams(x, Math.max(0, (valid(x.grams) ? x.grams : 0) + delta)));

  const save = () => {
    const clean = items.filter((it) => it.name.trim());
    if (!clean.length) return Alert.alert('Chýba názov', 'Zadaj názov aspoň jednej potraviny.');
    if (clean.some((it) => !valid(it.grams) || it.grams <= 0)) return Alert.alert('Chýba gramáž', 'Doplň gramáž všetkých položiek.');
    const at = withTime(initial.at ? new Date(initial.at) : new Date(), time);
    if (!at) return Alert.alert('Neplatný čas', 'Zadaj čas v tvare HH:MM.');
    const sum = sumNutrients(clean.map((i) => i.nutrients)).totals;
    Promise.resolve(onSave({
      id: initial.id || newId(),
      type: 'food',
      at: at.toISOString(),
      meal,
      source: initial.source || 'manual',
      name: clean.map((i) => i.name.trim()).join(', '),
      items: clean.map((i) => ({ ...i, name: i.name.trim() })),
      nutrients: sum,
    })).catch(() => {});
  };

  const confirmDelete = () =>
    Alert.alert('Odstrániť jedlo?', 'Túto akciu nie je možné vrátiť.', [
      { text: 'Zrušiť', style: 'cancel' },
      { text: 'Odstrániť', style: 'destructive', onPress: () => onDelete(initial.id) },
    ]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T size={22} weight="700">{editing ? 'Upraviť jedlo' : 'Skontroluj jedlo'}</T>
            <T size={13} color={C.muted}>Zdroj: {SOURCE_LABEL[initial.source] || 'Ručne'}</T>
          </View>
          <Button title="Zrušiť" variant="outline" compact onPress={onCancel} />
        </View>

        {estimated && !editing ? (
          <Card style={{ backgroundColor: C.warnBg, borderColor: '#5A4618', gap: 6 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Icon name="warning-outline" size={18} color={C.warn} />
              <T weight="700" color={C.warn}>Odhad – skontroluj gramáž a hodnoty</T>
            </View>
            {initial.uncertainty ? <T size={13} color="#E6D9B0">{initial.uncertainty}</T> : null}
          </Card>
        ) : null}

        {items.map((it, idx) => (
          <Card key={it.id} style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Label>Položka {idx + 1}</Label>
              {items.length > 1 ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Odstrániť položku" onPress={() => removeItem(it.id)} hitSlop={8}>
                  <Icon name="trash-outline" size={20} color={C.danger} />
                </Pressable>
              ) : null}
            </View>
            <Field value={it.name} onChangeText={(v) => update(it.id, (x) => ({ ...x, name: v }))} placeholder="Názov potraviny" />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T size={13} color={C.muted} style={{ flex: 1 }}>Gramáž</T>
              <Button title="−10" variant="outline" compact onPress={() => stepGrams(it, -10)} />
              <Field
                value={valid(it.grams) ? String(it.grams).replace('.', ',') : ''}
                onChangeText={(v) => update(it.id, (x) => setItemGrams(x, v))}
                keyboardType="decimal-pad"
                suffix="g"
                style={{ width: 104 }}
                inputStyle={{ textAlign: 'center', fontSize: 18, fontWeight: '700' }}
              />
              <Button title="+10" variant="outline" compact onPress={() => stepGrams(it, 10)} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {KEYS.map((k) => (
                <Field
                  key={k}
                  label={`${SHORT[k]} (${UNIT(k)})`}
                  value={valid(it.nutrients[k]) ? String(it.nutrients[k]).replace('.', ',') : ''}
                  onChangeText={(v) => update(it.id, (x) => setItemNutrient(x, k, v))}
                  keyboardType="decimal-pad"
                  placeholder="?"
                  style={{ width: '31%' }}
                  inputStyle={{ color: NUTRIENT_COLORS[k], fontWeight: '700' }}
                />
              ))}
            </View>
            {!it.per100 && valid(it.grams) === false ? <T size={12} color={C.muted}>Doplň gramáž, aby sa hodnoty prepočítali.</T> : null}
          </Card>
        ))}

        <Button title="Pridať položku" icon="add" variant="outline" onPress={() => setItems((l) => [...l, blankItem()])} />

        <Card style={{ gap: 10 }}>
          <Label>Spolu</Label>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {KEYS.map((k) => (
              <View key={k} style={{ alignItems: 'center', flex: 1 }}>
                <Num size={18} color={k === 'kcal' ? C.text : NUTRIENT_COLORS[k]}>{fmt(totals[k], 0)}{partial[k] ? '*' : ''}</Num>
                <T size={11} color={C.muted}>{SHORT[k]}</T>
              </View>
            ))}
          </View>
          {valid(totals.carbs_g) ? <T size={13} color={C.muted}>{fmt(totals.carbs_g / GRAMS_PER_SJ)} SJ (1 SJ = 10 g sacharidov)</T> : null}
          {KEYS.some((k) => partial[k]) ? <T size={12} color={C.muted}>* niektoré položky nemajú túto hodnotu</T> : null}
        </Card>

        <Card style={{ gap: 12 }}>
          <T size={13} color={C.muted}>Jedlo</T>
          <Chips options={MEALS} value={meal} onChange={setMeal} />
          <Field label="Čas" value={time} onChangeText={setTime} placeholder="HH:MM" keyboardType="numbers-and-punctuation" />
        </Card>

        <Button title={editing ? 'Uložiť zmeny' : 'Uložiť do denníka'} icon="checkmark" onPress={save} />
        {editing && onDelete ? <Button title="Odstrániť jedlo" variant="danger" onPress={confirmDelete} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function blankItem() {
  return { id: newId(), name: '', grams: 100, per100: emptyNutrients(), nutrients: emptyNutrients() };
}

