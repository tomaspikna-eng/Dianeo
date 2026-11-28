import React, { useEffect, useState } from 'react';
import { Modal, View, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { C } from '../theme';
import { T, Field, Chips, Button, IconButton } from '../ui';
import { GLUCOSE_CONTEXTS, num, validGlucose, withTime, timeText, newId } from '../logic';

export default function GlucoseSheet({ visible, entry, onClose, onSave, onDelete }) {
  const [value, setValue] = useState('');
  const [context, setContext] = useState('before');
  const [time, setTime] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!visible) return;
    setValue(entry ? String(entry.value).replace('.', ',') : '');
    setContext(entry?.context || guessContext());
    setTime(timeText(entry?.at || new Date()));
    setNote(entry?.note || '');
  }, [visible, entry]);

  const save = () => {
    const v = num(value);
    if (!validGlucose(v)) return Alert.alert('Neplatná hodnota', 'Zadaj glykémiu v mmol/l, napríklad 6,4.');
    const at = withTime(entry ? new Date(entry.at) : new Date(), time);
    if (!at) return Alert.alert('Neplatný čas', 'Zadaj čas v tvare HH:MM.');
    onSave({ id: entry?.id || newId(), type: 'glucose', at: at.toISOString(), value: v, unit: 'mmol/l', context, note: note.trim() });
  };

  const remove = () =>
    Alert.alert('Odstrániť meranie?', 'Túto akciu nie je možné vrátiť.', [
      { text: 'Zrušiť', style: 'cancel' },
      { text: 'Odstrániť', style: 'destructive', onPress: () => onDelete(entry.id) },
    ]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' }}>
        <View style={{ backgroundColor: C.bar, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1, borderColor: C.line, maxHeight: '92%' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10 }}>
            <T size={20} weight="700">{entry ? 'Upraviť meranie' : 'Pridať meranie'}</T>
            <IconButton icon="close" label="Zavrieť" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
            <Field label="Glykémia" value={value} onChangeText={setValue} placeholder="napr. 6,4" keyboardType="decimal-pad" suffix="mmol/l" inputStyle={{ fontSize: 28, fontWeight: '700', minHeight: 64 }} />
            <View style={{ gap: 8 }}>
              <T size={13} color={C.muted}>Kontext merania</T>
              <Chips options={GLUCOSE_CONTEXTS} value={context} onChange={setContext} />
            </View>
            <Field label="Čas" value={time} onChangeText={setTime} placeholder="HH:MM" keyboardType="numbers-and-punctuation" />
            <Field label="Poznámka (nepovinné)" value={note} onChangeText={setNote} placeholder="napr. po prechádzke" multiline />
            <Button title="Uložiť meranie" icon="checkmark" color={C.teal} onPress={save} />
            {entry ? <Button title="Odstrániť" variant="danger" onPress={remove} /> : null}
            <T size={12} color={C.muted}>Aplikácia nevyhodnocuje dávkovanie liekov. Pri nízkej alebo vysokej hodnote postupuj podľa pokynov svojho lekára.</T>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function guessContext() {
  const h = new Date().getHours();
  if (h < 9) return 'fasting';
  if (h >= 21) return 'bedtime';
  return 'before';
}
