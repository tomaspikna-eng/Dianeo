import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { C, NUTRIENT_COLORS, STATUS } from '../theme';
import { T, Num, Label, Card, Button, Bar, Badge, EntryIcon } from '../ui';
import { KEYS, LABELS, UNIT, GRAMS_PER_SJ, GLUCOSE_CONTEXTS, num, valid, dayTotals, entriesOn, lastGlucose, glucoseStatus, timeText, fmt } from '../logic';

const DAYS = ['nedeľa', 'pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota'];
const MONTHS = ['januára', 'februára', 'marca', 'apríla', 'mája', 'júna', 'júla', 'augusta', 'septembra', 'októbra', 'novembra', 'decembra'];
const ctxLabel = (id) => GLUCOSE_CONTEXTS.find((c) => c.id === id)?.label || '';

export default function HomeScreen({ entries, profile, onAddFood, onAddGlucose, onOpenEntry, onOpenDiary, onOpenProfile }) {
  const today = new Date();
  const { totals, partial } = dayTotals(entries, today);
  const todayEntries = entriesOn(entries, today);
  const glucose = lastGlucose(entries);
  const status = glucose ? glucoseStatus(glucose.value, profile) : null;
  const goals = profile.goals || {};
  const hasGoals = KEYS.some((k) => valid(num(goals[k])));
  const measuredToday = todayEntries.filter((e) => e.type === 'glucose').length;
  const isToday = glucose && new Date(glucose.at).toDateString() === today.toDateString();

  return (
    <ScrollView contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: 28 }}>
      <View style={{ paddingHorizontal: 4 }}>
        <T size={24} weight="700">Môj deň</T>
        <T size={13} color={C.muted}>{cap(DAYS[today.getDay()])}, {today.getDate()}. {MONTHS[today.getMonth()]}</T>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Pridať jedlo" icon="add" color={C.orange} onPress={onAddFood} style={{ flex: 1, minHeight: 56 }} />
        <Button title="Pridať meranie" icon="add" color={C.teal} onPress={onAddGlucose} style={{ flex: 1, minHeight: 56 }} />
      </View>

      {!hasGoals ? (
        <Pressable onPress={onOpenProfile} accessibilityRole="button">
          <Card style={{ borderColor: '#1F3E3A', backgroundColor: '#0E1D1B', gap: 4 }}>
            <T weight="700">Nastav si denné ciele</T>
            <T size={13} color={C.soft}>Kalórie, sacharidy, cukry a cieľové rozpätie glykémie si nastavíš v profile.</T>
          </Card>
        </Pressable>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Tile>
          <Label>Glykémia</Label>
          {glucose ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                <Num size={42}>{fmt(glucose.value)}</Num>
                <T size={13} color={C.muted}>mmol/l</T>
              </View>
              <T size={12} color={C.muted}>{ctxLabel(glucose.context)} · {isToday ? '' : new Date(glucose.at).toLocaleDateString('sk-SK') + ' '}{timeText(glucose.at)}</T>
              {status ? <Badge text={STATUS[status].label} bg={STATUS[status].bg} fg={STATUS[status].fg} /> : null}
            </>
          ) : (
            <T size={13} color={C.muted} style={{ marginTop: 6 }}>Zatiaľ bez merania</T>
          )}
        </Tile>
        <Tile>
          <Label>Kalórie</Label>
          <Num size={34}>{fmt(totals.kcal, 0)}{partial.kcal ? '*' : ''}</Num>
          <T size={12} color={C.muted}>{valid(num(goals.kcal)) ? `z ${fmt(num(goals.kcal), 0)} kcal` : 'kcal'}</T>
          {valid(num(goals.kcal)) ? <Bar value={totals.kcal} max={num(goals.kcal)} color={C.orange} /> : null}
          {valid(num(goals.kcal)) && valid(totals.kcal) ? (
            <T size={12} color={C.muted}>{totals.kcal <= num(goals.kcal) ? `Zostáva ${fmt(num(goals.kcal) - totals.kcal, 0)} kcal` : `Nad cieľom o ${fmt(totals.kcal - num(goals.kcal), 0)} kcal`}</T>
          ) : null}
        </Tile>
        {KEYS.filter((k) => k !== 'kcal').map((k) => {
          const goal = num(goals[k]);
          return (
            <Tile key={k}>
              <Label>{LABELS[k]}</Label>
              <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                <Num size={28}>{fmt(totals[k], 0)}{partial[k] ? '*' : ''}</Num>
                <T size={13} color={C.muted}>{valid(goal) ? ` / ${fmt(goal, 0)} ${UNIT(k)}` : ` ${UNIT(k)}`}</T>
              </View>
              <Bar value={totals[k]} max={valid(goal) ? goal : 0} color={NUTRIENT_COLORS[k]} />
              <T size={12} color={C.muted}>
                {k === 'carbs_g' && valid(totals.carbs_g) ? `${fmt(totals.carbs_g / GRAMS_PER_SJ)} SJ` : valid(goal) && valid(totals[k]) ? (totals[k] <= goal ? `Zostáva ${fmt(goal - totals[k], 0)} g` : `Nad cieľom o ${fmt(totals[k] - goal, 0)} g`) : ' '}
              </T>
            </Tile>
          );
        })}
        <Tile>
          <Label>Merania dnes</Label>
          <Num size={28}>{measuredToday}</Num>
          <T size={12} color={C.muted}>{measuredToday === 1 ? 'meranie' : measuredToday >= 2 && measuredToday <= 4 ? 'merania' : 'meraní'}</T>
        </Tile>
      </View>

      <Card style={{ paddingVertical: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40 }}>
          <Label>Posledné záznamy</Label>
          <Pressable onPress={onOpenDiary} accessibilityRole="button" hitSlop={8}>
            <T size={13} weight="700" color={C.teal}>Denník</T>
          </Pressable>
        </View>
        {todayEntries.length === 0 ? (
          <T size={13} color={C.muted} style={{ paddingVertical: 12 }}>Dnes zatiaľ nič. Pridaj jedlo alebo meranie.</T>
        ) : (
          todayEntries.slice(0, 4).map((e) => (
            <Pressable key={e.id} onPress={() => onOpenEntry(e)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderTopWidth: 1, borderColor: C.line }}>
              <EntryIcon type={e.type} />
              <View style={{ flex: 1 }}>
                <T weight="600" numberOfLines={1}>{e.type === 'food' ? e.name : `Glykémia · ${ctxLabel(e.context).toLowerCase()}`}</T>
                <T size={12} color={C.muted}>{timeText(e.at)}{e.type === 'food' && valid(e.nutrients?.carbs_g) ? ` · ${fmt(e.nutrients.carbs_g, 0)} g sacharidov` : ''}</T>
              </View>
              <Num size={20}>{e.type === 'food' ? fmt(e.nutrients?.kcal, 0) : fmt(e.value)}</Num>
            </Pressable>
          ))
        )}
      </Card>
      <T size={11} color={C.muted} style={{ paddingHorizontal: 4 }}>* súčet neobsahuje položky bez tejto hodnoty</T>
    </ScrollView>
  );
}

function Tile({ children }) {
  return <Card style={{ width: '48.4%', gap: 7, minHeight: 128 }}>{children}</Card>;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
