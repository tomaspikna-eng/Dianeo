import React, { useCallback, useEffect, useState } from 'react';
import { View, Pressable, ActivityIndicator, Alert, BackHandler } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { C } from './src/theme';
import { T, IconButton } from './src/ui';
import * as db from './src/db';
import HomeScreen from './src/screens/HomeScreen';
import DiaryScreen from './src/screens/DiaryScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import OverviewScreen from './src/screens/OverviewScreen';
import ShoppingScreen from './src/screens/ShoppingScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import FoodReview from './src/components/FoodReview';
import GlucoseSheet from './src/components/GlucoseSheet';

const TABS = [
  { id: 'home', label: 'Domov', icon: 'home-outline' },
  { id: 'diary', label: 'Denník', icon: 'book-outline' },
  { id: 'scanner', label: 'Scanner', icon: 'scan-outline' },
  { id: 'overview', label: 'Prehľad', icon: 'stats-chart-outline' },
  { id: 'shopping', label: 'Nákup', icon: 'cart-outline' },
];

const DEFAULT_PROFILE = { diabetesType: '', age: '', height: '', weight: '', glucoseLow: '', glucoseHigh: '', goals: {}, preferences: '', allergies: '', aiConsent: false };

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const [ready, setReady] = useState(false);
  const [fatal, setFatal] = useState(null);
  const [entries, setEntries] = useState([]);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [tab, setTab] = useState('home');
  const [showProfile, setShowProfile] = useState(false);
  const [editFood, setEditFood] = useState(null);
  const [glucose, setGlucose] = useState({ open: false, entry: null });

  useEffect(() => {
    (async () => {
      try {
        const [list, prof] = await Promise.all([db.loadEntries(), db.getValue('profile', DEFAULT_PROFILE)]);
        setEntries(list);
        setProfile({ ...DEFAULT_PROFILE, ...prof });
        setReady(true);
      } catch (e) {
        setFatal(e.message || String(e));
      }
    })();
  }, []);

  // Systémové tlačidlo Späť zatvára profil / úpravu namiesto ukončenia aplikácie
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (editFood) { setEditFood(null); return true; }
      if (showProfile) { setShowProfile(false); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [editFood, showProfile, tab]);

  const saveEntry = useCallback(async (entry) => {
    try {
      await db.saveEntry(entry);
      setEntries((list) => [entry, ...list.filter((e) => e.id !== entry.id)]);
    } catch (e) {
      Alert.alert('Uloženie zlyhalo', e.message);
      throw e;
    }
  }, []);

  const deleteEntry = useCallback(async (id) => {
    try {
      await db.deleteEntry(id);
      setEntries((list) => list.filter((e) => e.id !== id));
    } catch (e) {
      Alert.alert('Odstránenie zlyhalo', e.message);
    }
  }, []);

  const saveProfile = async (p) => {
    try {
      await db.setValue('profile', p);
      setProfile(p);
      setShowProfile(false);
    } catch (e) {
      Alert.alert('Uloženie zlyhalo', e.message);
    }
  };

  const updateProfileQuiet = async (p) => {
    await db.setValue('profile', p);
    setProfile(p);
  };

  const wipe = async () => {
    await db.wipeAll();
    setEntries([]);
    setProfile(DEFAULT_PROFILE);
    setShowProfile(false);
    setTab('home');
  };

  const openEntry = (e) => (e.type === 'food' ? setEditFood(e) : setGlucose({ open: true, entry: e }));

  if (fatal) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: 24, justifyContent: 'center', gap: 12 }}>
        <T size={22} weight="700">DIANEO sa nespustilo</T>
        <T color={C.soft}>{fatal}</T>
        <T size={13} color={C.muted}>Tvoje údaje neboli zmenené.</T>
      </SafeAreaView>
    );
  }
  if (!ready) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.teal} size="large" />
      </SafeAreaView>
    );
  }

  let content;
  if (editFood) {
    content = (
      <FoodReview
        initial={editFood}
        onCancel={() => setEditFood(null)}
        onSave={async (e) => { await saveEntry(e); setEditFood(null); }}
        onDelete={async (id) => { await deleteEntry(id); setEditFood(null); }}
      />
    );
  } else if (showProfile) {
    content = <ProfileScreen profile={profile} entries={entries} onSave={saveProfile} onClose={() => setShowProfile(false)} onWipe={wipe} />;
  } else if (tab === 'home') {
    content = (
      <HomeScreen
        entries={entries}
        profile={profile}
        onAddFood={() => setTab('scanner')}
        onAddGlucose={() => setGlucose({ open: true, entry: null })}
        onOpenEntry={openEntry}
        onOpenDiary={() => setTab('diary')}
        onOpenProfile={() => setShowProfile(true)}
      />
    );
  } else if (tab === 'diary') {
    content = <DiaryScreen entries={entries} profile={profile} onEdit={openEntry} />;
  } else if (tab === 'scanner') {
    content = <ScannerScreen profile={profile} onUpdateProfile={updateProfileQuiet} onSaveFood={saveEntry} onDone={() => setTab('home')} />;
  } else if (tab === 'overview') {
    content = <OverviewScreen entries={entries} profile={profile} />;
  } else {
    content = <ShoppingScreen />;
  }

  const showChrome = !editFood && !showProfile;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right']}>
      {showChrome ? (
        <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 16, paddingRight: 6, borderBottomWidth: 1, borderColor: '#1C1F23' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="water" size={22} color={C.teal} />
            <T size={19} weight="800" style={{ letterSpacing: 2 }}>DIANEO</T>
          </View>
          <IconButton icon="person-circle-outline" label="Profil a nastavenia" onPress={() => setShowProfile(true)} />
        </View>
      ) : null}

      <View style={{ flex: 1 }}>{content}</View>

      {showChrome ? (
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: C.bar, borderTopWidth: 1, borderColor: '#1C1F23' }}>
          <View style={{ flexDirection: 'row', height: 64 }} accessibilityRole="tablist">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={t.label}
                  onPress={() => setTab(t.id)}
                  style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }}
                >
                  <Ionicons name={t.icon} size={24} color={active ? C.teal : C.dim} />
                  <T size={11} weight="700" color={active ? C.teal : C.dim}>{t.label}</T>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      ) : null}

      <GlucoseSheet
        visible={glucose.open}
        entry={glucose.entry}
        onClose={() => setGlucose({ open: false, entry: null })}
        onSave={async (e) => { try { await saveEntry(e); setGlucose({ open: false, entry: null }); } catch { /* alert shown */ } }}
        onDelete={async (id) => { await deleteEntry(id); setGlucose({ open: false, entry: null }); }}
      />
    </SafeAreaView>
  );
}
