import React, { useEffect, useState } from 'react';
import { View, ScrollView, Switch, Alert, Share, KeyboardAvoidingView, Platform } from 'react-native';
import { C } from '../theme';
import { T, Card, Field, Chips, Button, Label, IconButton } from '../ui';
import { KEYS, LABELS, UNIT, num, valid } from '../logic';
import { checkServer } from '../api';

const TYPES = ['1. typ', '2. typ', 'LADA', 'Gestačný', 'Iný'];

export default function ProfileScreen({ profile, entries, onSave, onClose, onWipe }) {
  const [p, setP] = useState(profile);
  const [server, setServer] = useState(null);
  useEffect(() => setP(profile), [profile]);

  const set = (k, v) => setP((x) => ({ ...x, [k]: v }));
  const setGoal = (k, v) => setP((x) => ({ ...x, goals: { ...(x.goals || {}), [k]: v } }));

  const save = () => {
    const low = num(p.glucoseLow);
    const high = num(p.glucoseHigh);
    if ((p.glucoseLow || p.glucoseHigh) && (!valid(low) || !valid(high) || low >= high || high > 30)) {
      return Alert.alert('Cieľové rozpätie', 'Zadaj dolnú a hornú hranicu v mmol/l, napríklad 4,0 a 8,0.');
    }
    for (const k of KEYS) {
      const g = p.goals?.[k];
      if (g && !valid(num(g))) return Alert.alert('Denné ciele', `Neplatná hodnota pre ${LABELS[k].toLowerCase()}.`);
    }
    onSave(p);
  };

  const exportBackup = async () => {
    const payload = JSON.stringify({ app: 'DIANEO', version: 1, exportedAt: new Date().toISOString(), profile, entries }, null, 1);
    try {
      await Share.share({ title: 'DIANEO záloha', message: payload });
    } catch (e) {
      Alert.alert('Export zlyhal', e.message);
    }
  };

  const wipe = () =>
    Alert.alert('Vymazať všetky údaje?', 'Odstránia sa všetky jedlá, merania a profil v tomto telefóne. Akciu nie je možné vrátiť.', [
      { text: 'Zrušiť', style: 'cancel' },
      { text: 'Vymazať', style: 'destructive', onPress: onWipe },
    ]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4 }}>
        <IconButton icon="chevron-back" label="Späť" onPress={onClose} />
        <T size={20} weight="700">Profil a nastavenia</T>
      </View>
      <ScrollView contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 12 }}>
          <Label>O mne</Label>
          <T size={13} color={C.muted}>Typ diabetu</T>
          <Chips options={TYPES} value={p.diabetesType} onChange={(v) => set('diabetesType', v)} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Field label="Vek" value={p.age} onChangeText={(v) => set('age', v)} keyboardType="number-pad" style={{ flex: 1 }} />
            <Field label="Výška" value={p.height} onChangeText={(v) => set('height', v)} keyboardType="number-pad" suffix="cm" style={{ flex: 1 }} />
            <Field label="Hmotnosť" value={p.weight} onChangeText={(v) => set('weight', v)} keyboardType="decimal-pad" suffix="kg" style={{ flex: 1 }} />
          </View>
        </Card>

        <Card style={{ gap: 12 }}>
          <Label>Cieľové rozpätie glykémie</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Field label="Od" value={p.glucoseLow} onChangeText={(v) => set('glucoseLow', v)} placeholder="napr. 4,0" keyboardType="decimal-pad" suffix="mmol/l" style={{ flex: 1 }} />
            <Field label="Do" value={p.glucoseHigh} onChangeText={(v) => set('glucoseHigh', v)} placeholder="napr. 8,0" keyboardType="decimal-pad" suffix="mmol/l" style={{ flex: 1 }} />
          </View>
          <T size={12} color={C.muted}>Rozpätie si dohodni so svojím diabetológom. Slúži len na zobrazenie, nie na liečbu.</T>
        </Card>

        <Card style={{ gap: 12 }}>
          <Label>Denné ciele</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {KEYS.map((k) => (
              <Field key={k} label={LABELS[k]} value={p.goals?.[k]} onChangeText={(v) => setGoal(k, v)} keyboardType="decimal-pad" suffix={UNIT(k)} style={{ width: '48.5%' }} />
            ))}
          </View>
        </Card>

        <Card style={{ gap: 12 }}>
          <Label>Stravovanie</Label>
          <Field label="Potravinové preferencie" value={p.preferences} onChangeText={(v) => set('preferences', v)} placeholder="napr. bez bravčového, vegetarián" multiline />
          <Field label="Alergie a intolerancie" value={p.allergies} onChangeText={(v) => set('allergies', v)} placeholder="napr. laktóza, orechy" multiline />
        </Card>

        <Card style={{ gap: 10 }}>
          <Label>Súkromie</Label>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <T size={14} color={C.soft} style={{ flex: 1 }}>Súhlas s odosielaním fotografií a popisov jedál na rozpoznanie (Claude, Anthropic)</T>
            <Switch value={Boolean(p.aiConsent)} onValueChange={(v) => set('aiConsent', v)} trackColor={{ true: C.teal, false: C.track }} thumbColor="#fff" accessibilityLabel="Súhlas s rozpoznávaním jedál" />
          </View>
          <T size={12} color={C.muted}>Denník, merania a profil sú uložené šifrovane iba v tomto telefóne. Aplikácia nemá účet ani cloudovú zálohu.</T>
          <Button title="Exportovať zálohu (JSON)" icon="share-outline" variant="outline" onPress={exportBackup} />
          <Button title="Vymazať všetky údaje" icon="trash-outline" variant="danger" onPress={wipe} />
        </Card>

        <Card style={{ gap: 10 }}>
          <Label>Server</Label>
          <Button title="Otestovať pripojenie" variant="outline" compact onPress={async () => setServer(await checkServer())} />
          {server ? (
            <T size={13} color={server.ok ? C.tealLight : C.danger}>
              {server.ok ? `Pripojené · model ${server.model}${server.claudeConfigured ? '' : ' · chýba API kľúč na serveri'}` : `Nepripojené: ${server.error}`}
            </T>
          ) : null}
        </Card>

        <Button title="Uložiť profil" icon="checkmark" color={C.teal} onPress={save} />
        <T size={11} color={C.muted}>
          DIANEO 0.2.0 · Pomôcka na evidenciu stravovania a meraní. Nenahrádza lekára a nezasahuje do liečby ani dávkovania liekov.
        </T>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
