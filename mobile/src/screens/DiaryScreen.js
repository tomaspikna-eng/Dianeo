import React, { useMemo, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { C, NUTRIENT_COLORS, STATUS } from '../theme';
import { T, Num, Card, Segment, IconButton, Button, Badge, EntryIcon } from '../ui';
import { KEYS, SHORT, GLUCOSE_CONTEXTS, entriesOn, sumNutrients, glucoseStatus, timeText, fmt, valid, dayKey } from '../logic';

const ctxLabel = (id) => GLUCOSE_CONTEXTS.find((c) => c.id === id)?.label || '';
const SOURCE = { photo: 'Fotografia', label: 'Etiketa', ean: 'EAN', text: 'Popis', manual: 'Ručne' };

export default function DiaryScreen({ entries, profile, onEdit }) {
  const [date, setDate] = useState(new Date());
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);

  const isToday = dayKey(date) === dayKey(new Date());
  const day = useMemo(() => entriesOn(entries, date), [entries, date]);
  const list = day.filter((e) => filter === 'all' || e.type === filter);
  const { totals, partial } = sumNutrients(day.filter((e) => e.type === 'food').map((e) => e.nutrients));

  const shift = (n) => {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    setDate(d);
    setOpen(null);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: 28 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" label="Predchádzajúci deň" onPress={() => shift(-1)} style={{ borderWidth: 1, borderColor: C.lineStrong }} />
        <View style={{ alignItems: 'center' }}>
          <T size={18} weight="700">{isToday ? 'Dnes' : date.toLocaleDateString('sk-SK', { weekday: 'long' })}</T>
          <T size={13} color={C.muted}>{date.toLocaleDateString('sk-SK')}</T>
        </View>
        <IconButton icon="chevron-forward" label="Nasledujúci deň" onPress={() => !isToday && shift(1)} color={isToday ? '#4A5057' : C.text} style={{ borderWidth: 1, borderColor: C.lineStrong }} />
      </View>

      <Card style={{ flexDirection: 'row', paddingVertical: 12 }}>
        {KEYS.map((k) => (
          <View key={k} style={{ flex: 1, alignItems: 'center' }}>
            <Num size={18} color={k === 'kcal' ? C.text : NUTRIENT_COLORS[k]}>{fmt(totals[k], 0)}{partial[k] ? '*' : ''}</Num>
            <T size={11} color={C.muted}>{SHORT[k]}</T>
          </View>
        ))}
      </Card>

      <Segment
        options={[{ value: 'all', label: 'Všetko' }, { value: 'food', label: 'Jedlá' }, { value: 'glucose', label: 'Glykémia' }]}
        value={filter}
        onChange={setFilter}
      />

      {list.length === 0 ? (
        <T color={C.muted} style={{ textAlign: 'center', paddingVertical: 24 }}>Žiadne záznamy pre tento deň.</T>
      ) : (
        list.map((e) => {
          const expanded = open === e.id;
          const status = e.type === 'glucose' ? glucoseStatus(e.value, profile) : null;
          return (
            <View key={e.id} style={{ flexDirection: 'row', gap: 10 }}>
              <T size={13} weight="700" color={C.muted} style={{ width: 44, paddingTop: 18 }}>{timeText(e.at)}</T>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => setOpen(expanded ? null : e.id)}
                style={{ flex: 1 }}
              >
                <Card style={{ gap: 12, borderColor: expanded ? (e.type === 'food' ? '#4A3218' : '#1F4A45') : C.line }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <EntryIcon type={e.type} />
                    <View style={{ flex: 1 }}>
                      <T weight="600" numberOfLines={expanded ? 3 : 1}>{e.type === 'food' ? e.meal || 'Jedlo' : 'Glykémia'}</T>
                      <T size={12} color={C.muted} numberOfLines={1}>
                        {e.type === 'food' ? `${SOURCE[e.source] || ''} · ${e.items?.length || 1} ${e.items?.length === 1 ? 'položka' : 'položky'}` : ctxLabel(e.context)}
                      </T>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Num size={22}>{e.type === 'food' ? fmt(e.nutrients?.kcal, 0) : fmt(e.value)}</Num>
                      <T size={11} color={C.muted}>{e.type === 'food' ? 'kcal' : 'mmol/l'}</T>
                    </View>
                  </View>

                  {expanded && e.type === 'food' ? (
                    <>
                      <View style={{ gap: 6, borderTopWidth: 1, borderColor: C.line, paddingTop: 10 }}>
                        {(e.items || []).map((it) => (
                          <View key={it.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                            <T size={14} style={{ flex: 1 }}>{it.name}</T>
                            <T size={14} color={C.muted}>{fmt(it.grams, 0)} g</T>
                          </View>
                        ))}
                      </View>
                      <View style={{ flexDirection: 'row', backgroundColor: C.cardAlt, borderRadius: 10, paddingVertical: 8 }}>
                        {KEYS.filter((k) => k !== 'kcal').map((k) => (
                          <View key={k} style={{ flex: 1, alignItems: 'center' }}>
                            <Num size={16} color={NUTRIENT_COLORS[k]}>{fmt(e.nutrients?.[k], 0)}</Num>
                            <T size={10} color={C.muted}>{SHORT[k]} g</T>
                          </View>
                        ))}
                      </View>
                    </>
                  ) : null}

                  {expanded && e.type === 'glucose' ? (
                    <View style={{ gap: 6 }}>
                      {status ? <Badge text={STATUS[status].label} bg={STATUS[status].bg} fg={STATUS[status].fg} /> : null}
                      {e.note ? <T size={14} color={C.soft}>{e.note}</T> : null}
                    </View>
                  ) : null}

                  {expanded ? <Button title="Upraviť / odstrániť" icon="create-outline" variant="outline" compact onPress={() => onEdit(e)} /> : null}
                </Card>
              </Pressable>
            </View>
          );
        })
      )}
      {valid(totals.kcal) && Object.values(partial).some(Boolean) ? <T size={11} color={C.muted}>* súčet neobsahuje položky bez tejto hodnoty</T> : null}
    </ScrollView>
  );
}
