import React, { useMemo, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { C, NUTRIENT_COLORS } from '../theme';
import { T, Num, Label, Card, Segment, Bar } from '../ui';
import { KEYS, LABELS, UNIT, num, valid, summarize, fmt } from '../logic';

export default function OverviewScreen({ entries, profile }) {
  const [days, setDays] = useState(7);
  const s = useMemo(() => summarize(entries, days, new Date(), profile), [entries, days, profile]);
  const high = num(profile.glucoseHigh);
  const maxBar = Math.max(10, ...s.daily.map((d) => d.glucose || 0), valid(high) ? high : 0);

  return (
    <ScrollView contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: 28 }}>
      <Segment options={[{ value: 7, label: '7 dní' }, { value: 30, label: '30 dní' }, { value: 90, label: '90 dní' }]} value={days} onChange={setDays} />

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Label>Glykémia</Label>
          <T size={12} color={C.muted}>mmol/l</T>
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="Priemer" value={fmt(s.glucoseAvg)} />
          <Stat label="Minimum" value={fmt(s.min)} color="#8FC0FF" />
          <Stat label="Maximum" value={fmt(s.max)} color="#FFB36B" />
          <Stat label="Meraní" value={String(s.count)} />
        </View>
        {s.inRangePct !== null ? <T size={13} color={C.soft}>V cieľovom rozpätí: <T weight="700" color={C.tealLight}>{s.inRangePct} %</T> meraní</T> : null}
        {s.count ? (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 110, gap: days > 30 ? 1 : days > 7 ? 3 : 8, borderBottomWidth: 1, borderColor: C.track }}>
              {s.daily.map((d) => (
                <View key={d.date} style={{ flex: 1, justifyContent: 'flex-end', height: '100%' }}>
                  {d.glucose !== null ? (
                    <View style={{ height: `${Math.max(4, (d.glucose / maxBar) * 100)}%`, backgroundColor: valid(high) && d.glucose > high ? C.orange : C.teal, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
                  ) : null}
                </View>
              ))}
            </View>
            <T size={11} color={C.muted} style={{ marginTop: 6 }}>Denný priemer zaznamenaných meraní{valid(high) ? ' · oranžová = nad cieľom' : ''}</T>
          </View>
        ) : (
          <T size={13} color={C.muted}>V tomto období nie sú žiadne merania.</T>
        )}
      </Card>

      <Card style={{ paddingVertical: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40 }}>
          <Label>Priemerný denný príjem</Label>
          <T size={12} color={C.muted}>{s.foodDays} {s.foodDays === 1 ? 'deň' : 'dní'} so záznamom</T>
        </View>
        {KEYS.map((k) => {
          const goal = num(profile.goals?.[k]);
          return (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 42, borderTopWidth: 1, borderColor: C.line }}>
              <T size={14} style={{ width: 86 }}>{LABELS[k]}</T>
              <View style={{ flex: 1 }}><Bar value={s.avg[k]} max={valid(goal) ? goal : 0} color={NUTRIENT_COLORS[k]} /></View>
              <Num size={16} style={{ width: 92, textAlign: 'right' }}>{fmt(s.avg[k], 0)} {UNIT(k)}</Num>
            </View>
          );
        })}
      </Card>

      <Card style={{ gap: 6 }}>
        <Label>Reporty a jedálniček</Label>
        <T size={14} color={C.soft}>Personalizovaný report, odporúčania, jedálniček a PDF export pre diabetológa pribudnú v ďalšej verzii.</T>
      </Card>
      <T size={11} color={C.muted}>Priemery sú vypočítané len z dní, v ktorých je zaznamenané jedlo. Neúplné záznamy môžu výsledok skresliť.</T>
    </ScrollView>
  );
}

function Stat({ label, value, color = C.text }) {
  return (
    <View style={{ flex: 1 }}>
      <Num size={28} color={color}>{value}</Num>
      <T size={11} color={C.muted}>{label}</T>
    </View>
  );
}
