import React from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from './theme';

export function T({ children, size = 15, color = C.text, weight = '400', style, numberOfLines }) {
  return (
    <Text numberOfLines={numberOfLines} style={[{ color, fontSize: size, fontWeight: weight }, style]}>
      {children}
    </Text>
  );
}

// Výrazné čísla (štýl Garmin) – užšie písmo, ak ho systém má
export function Num({ children, size = 30, color = C.text, style }) {
  return <Text style={[{ color, fontSize: size, fontWeight: '700', fontVariant: ['tabular-nums'], letterSpacing: -0.5 }, style]}>{children}</Text>;
}

export function Label({ children, color = C.muted, style }) {
  return <Text style={[{ color, fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' }, style]}>{children}</Text>;
}

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Icon({ name, size = 22, color = C.text }) {
  return <Ionicons name={name} size={size} color={color} />;
}

export function Button({ title, icon, onPress, variant = 'primary', color = C.orange, disabled, style, compact }) {
  const outline = variant === 'outline';
  const danger = variant === 'danger';
  const bg = outline || danger ? 'transparent' : color;
  const fg = outline ? C.text : danger ? C.danger : '#000';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        compact && { minHeight: 44, paddingHorizontal: 14 },
        { backgroundColor: bg, borderWidth: outline || danger ? 1 : 0, borderColor: danger ? C.dangerLine : C.lineStrong, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 15, fontWeight: '700' }}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, color = C.text, style }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => [s.iconBtn, { opacity: pressed ? 0.6 : 1 }, style]}>
      <Ionicons name={icon} size={22} color={color} />
    </Pressable>
  );
}

export function Segment({ options, value, onChange, activeColor = '#2A2F35', activeText = C.text }) {
  return (
    <View style={s.segment} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[s.segItem, active && { backgroundColor: activeColor }]}
          >
            <Text style={{ color: active ? activeText : C.muted, fontWeight: '700', fontSize: 14 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const id = typeof o === 'string' ? o : o.id;
        const label = typeof o === 'string' ? o : o.label;
        const active = id === value;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(id)}
            style={[s.chip, active && { backgroundColor: C.tealDark, borderColor: C.teal }]}
          >
            <Text style={{ color: active ? C.tealLight : C.soft, fontWeight: '600', fontSize: 14 }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, value, onChangeText, placeholder, keyboardType = 'default', multiline, style, inputStyle, suffix }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <T size={13} color={C.muted}>{label}</T> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TextInput
          accessibilityLabel={label || placeholder}
          value={value === null || value === undefined ? '' : String(value)}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#6B7178"
          keyboardType={keyboardType}
          multiline={multiline}
          autoCorrect={false}
          style={[s.input, multiline && { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 }, suffix && { paddingRight: 44 }, inputStyle]}
        />
        {suffix ? <T size={13} color={C.muted} style={{ position: 'absolute', right: 12 }}>{suffix}</T> : null}
      </View>
    </View>
  );
}

export function Bar({ value, max, color, height = 6 }) {
  const pct = max > 0 && value > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: C.track, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height, backgroundColor: color, borderRadius: height / 2 }} />
    </View>
  );
}

export function Badge({ text, bg, fg }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: bg }}>
      <Text style={{ color: fg, fontSize: 11, fontWeight: '800' }}>{text}</Text>
    </View>
  );
}

export function EntryIcon({ type }) {
  const food = type === 'food';
  return (
    <View style={[s.entryIcon, { backgroundColor: food ? C.orangeDark : C.tealDark }]}>
      <Ionicons name={food ? 'restaurant-outline' : 'water'} size={18} color={food ? C.orange : C.teal} />
    </View>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14 },
  btn: { minHeight: 52, borderRadius: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  segment: { flexDirection: 'row', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 4, gap: 4 },
  segItem: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: C.lineStrong, justifyContent: 'center' },
  input: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: C.lineStrong, backgroundColor: C.cardAlt, color: C.text, paddingHorizontal: 14, fontSize: 16 },
  entryIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
