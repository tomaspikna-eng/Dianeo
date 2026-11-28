import React, { useRef, useState } from 'react';
import { View, ScrollView, ActivityIndicator, Pressable, StyleSheet, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { C } from '../theme';
import { T, Card, Button, Segment, Field, Icon, Label } from '../ui';
import FoodReview, { blankItem } from '../components/FoodReview';
import { analyzeFood, lookupEAN } from '../api';
import { itemFromAnalysis } from '../logic';

const MODES = [
  { value: 'photo', label: 'Foto' },
  { value: 'ean', label: 'EAN' },
  { value: 'label', label: 'Etiketa' },
  { value: 'manual', label: 'Ručne' },
];

const HINTS = {
  photo: 'Namier na tanier zhora, celé jedlo v zábere, pri dobrom svetle.',
  ean: 'Namier na čiarový kód baleného produktu.',
  label: 'Odfoť tabuľku nutričných hodnôt na obale.',
};

export default function ScannerScreen({ profile, onUpdateProfile, onSaveFood, onDone }) {
  const [mode, setMode] = useState('photo');
  const [busy, setBusy] = useState(null);
  const [review, setReview] = useState(null);
  const [text, setText] = useState('');
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef(null);
  const scanLock = useRef(false);

  const needsAI = mode === 'photo' || mode === 'label';

  const finishAnalysis = (result, source) => {
    if (result.no_food || !result.items?.length) {
      Alert.alert('Jedlo nenájdené', source === 'text' ? 'Z popisu sa nepodarilo rozpoznať jedlo.' : 'Na fotografii sa nepodarilo rozpoznať jedlo. Skús to znova alebo zadaj jedlo ručne.');
      return;
    }
    setReview({ source, items: result.items.map(itemFromAnalysis), uncertainty: result.uncertainty });
  };

  const capture = async () => {
    if (!camera.current || busy) return;
    try {
      setBusy('Fotím…');
      const photo = await camera.current.takePictureAsync({ quality: 0.8, skipProcessing: false });
      setBusy(mode === 'label' ? 'Čítam etiketu…' : 'Rozpoznávam jedlo…');
      const ctx = ImageManipulator.manipulate(photo.uri);
      ctx.resize(photo.width >= photo.height ? { width: 1280 } : { height: 1280 });
      const rendered = await ctx.renderAsync();
      const small = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
      const image = String(small.base64 || '').replace(/^data:[^,]+,/, '').replace(/\s/g, '');
      const result = await analyzeFood({ mode, image });
      finishAnalysis(result, mode);
    } catch (e) {
      Alert.alert('Nepodarilo sa', e.message || 'Skús to znova.');
    } finally {
      setBusy(null);
    }
  };

  const onBarcode = async ({ data }) => {
    if (scanLock.current || busy) return;
    scanLock.current = true;
    try {
      setBusy('Hľadám produkt…');
      const item = await lookupEAN(String(data).trim());
      if (!item) {
        Alert.alert('Produkt sa nenašiel', `Kód ${data} nie je v databáze Open Food Facts. Skús odfotiť etiketu.`, [
          { text: 'Odfotiť etiketu', onPress: () => setMode('label') },
          { text: 'OK' },
        ]);
      } else {
        setReview({ source: 'ean', items: [item] });
      }
    } catch (e) {
      Alert.alert('Chyba', e.message);
    } finally {
      setBusy(null);
      setTimeout(() => { scanLock.current = false; }, 1500);
    }
  };

  const estimateText = async () => {
    if (!text.trim()) return;
    try {
      setBusy('Odhadujem hodnoty…');
      finishAnalysis(await analyzeFood({ mode: 'text', text: text.trim() }), 'text');
    } catch (e) {
      Alert.alert('Nepodarilo sa', e.message);
    } finally {
      setBusy(null);
    }
  };

  if (review) {
    return (
      <FoodReview
        initial={review}
        onCancel={() => setReview(null)}
        onSave={async (entry) => {
          await onSaveFood(entry);
          setReview(null);
          setText('');
          onDone();
        }}
      />
    );
  }

  const aiBlocked = (needsAI || mode === 'manual') && !profile.aiConsent;

  return (
    <ScrollView contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
      <Segment options={MODES} value={mode} onChange={setMode} activeColor={C.orange} activeText="#000" />

      {mode === 'manual' ? (
        <Card style={{ gap: 12 }}>
          <Label>Popíš, čo si jedol</Label>
          <Field value={text} onChangeText={setText} placeholder="napr. 2 rožky s maslom a šunkou, biela káva" multiline />
          {aiBlocked ? <ConsentCard onAccept={() => onUpdateProfile({ ...profile, aiConsent: true })} /> : (
            <Button title="Odhadnúť hodnoty" icon="sparkles-outline" color={C.teal} disabled={!text.trim() || !!busy} onPress={estimateText} />
          )}
          <Button title="Zadať hodnoty ručne" variant="outline" onPress={() => setReview({ source: 'manual', items: [{ ...blankItem(), name: text.trim() }] })} />
          {busy ? <Busy text={busy} /> : null}
        </Card>
      ) : aiBlocked && needsAI ? (
        <ConsentCard onAccept={() => onUpdateProfile({ ...profile, aiConsent: true })} />
      ) : !permission ? (
        <Busy text="Načítavam fotoaparát…" />
      ) : !permission.granted ? (
        <Card style={{ gap: 12, alignItems: 'flex-start' }}>
          <T weight="700" size={17}>Povoľ fotoaparát</T>
          <T color={C.soft}>DIANEO potrebuje fotoaparát na fotografie jedál, čítanie etikiet a skenovanie čiarových kódov.</T>
          <Button title="Povoliť fotoaparát" color={C.teal} onPress={requestPermission} />
        </Card>
      ) : (
        <>
          <View style={st.viewfinder}>
            <CameraView
              ref={camera}
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={mode === 'ean' ? { barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] } : undefined}
              onBarcodeScanned={mode === 'ean' && !busy ? onBarcode : undefined}
            />
            <View pointerEvents="none" style={[st.corner, { top: 20, left: 20, borderLeftWidth: 3, borderTopWidth: 3 }]} />
            <View pointerEvents="none" style={[st.corner, { top: 20, right: 20, borderRightWidth: 3, borderTopWidth: 3 }]} />
            <View pointerEvents="none" style={[st.corner, { bottom: 20, left: 20, borderLeftWidth: 3, borderBottomWidth: 3 }]} />
            <View pointerEvents="none" style={[st.corner, { bottom: 20, right: 20, borderRightWidth: 3, borderBottomWidth: 3 }]} />
            {busy ? (
              <View style={st.overlay}>
                <ActivityIndicator color={C.orange} size="large" />
                <T weight="700">{busy}</T>
              </View>
            ) : null}
          </View>
          <T color={C.muted} size={14} style={{ textAlign: 'center' }}>{HINTS[mode]}</T>
          {mode !== 'ean' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Odfotiť" disabled={!!busy} onPress={capture} style={({ pressed }) => [st.shutter, { opacity: busy ? 0.4 : pressed ? 0.8 : 1 }]}>
              <Icon name={mode === 'label' ? 'document-text-outline' : 'camera-outline'} size={30} color="#000" />
            </Pressable>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

function ConsentCard({ onAccept }) {
  return (
    <Card style={{ gap: 10 }}>
      <T weight="700" size={17}>Súhlas so spracovaním</T>
      <T color={C.soft} size={14}>
        Na rozpoznanie sa fotografia alebo popis jedla odošle cez server DIANEO na spracovanie modelom Claude (Anthropic). Neposielame tvoje meno, merania glykémie ani denník. Fotografie neukladáme. Súhlas môžeš kedykoľvek odvolať v profile.
      </T>
      <Button title="Súhlasím" color={C.teal} onPress={onAccept} />
      <T size={12} color={C.muted}>Bez súhlasu môžeš používať EAN kódy a ručné zadávanie.</T>
    </Card>
  );
}

function Busy({ text }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <ActivityIndicator color={C.orange} />
      <T color={C.soft}>{text}</T>
    </View>
  );
}

const st = StyleSheet.create({
  viewfinder: { height: 380, borderRadius: 16, overflow: 'hidden', backgroundColor: '#101214', borderWidth: 1, borderColor: C.line },
  corner: { position: 'absolute', width: 36, height: 36, borderColor: C.orange, borderRadius: 6 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', gap: 12 },
  shutter: { alignSelf: 'center', width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#fff', backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center' },
});
