import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand, MaxContentWidth, Radius, Spacing } from '@/constants/theme';

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Subtitle({ children }: { children: ReactNode }) {
  return <Text style={styles.subtitle}>{children}</Text>;
}

type CardTone = 'forest' | 'lavender' | 'cream';

export function Card({ tone = 'lavender', children, style }: { tone?: CardTone; children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, cardTone[tone], style]}>{children}</View>;
}

export function CardTitle({ children, onDark }: { children: ReactNode; onDark?: boolean }) {
  return <Text style={[styles.cardTitle, onDark && { color: Brand.offWhite }]}>{children}</Text>;
}

export function Body({ children, onDark }: { children: ReactNode; onDark?: boolean }) {
  return <Text style={[styles.body, onDark && { color: Brand.offWhiteSoft }]}>{children}</Text>;
}

export function Label({ children, onDark }: { children: ReactNode; onDark?: boolean }) {
  return <Text style={[styles.label, onDark && { color: Brand.offWhite }]}>{children}</Text>;
}

type ChipTone = 'mint' | 'butter' | 'gold';
export function Chip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  const bg = { mint: Brand.mint, butter: Brand.butter, gold: Brand.gold }[tone];
  const fg = tone === 'mint' ? Brand.forest : tone === 'butter' ? Brand.chipBrown : Brand.ink;
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <Text style={[styles.chipText, { color: fg }]}>{children}</Text>
    </View>
  );
}

export function Pill({ label, selected, onPress, radio }: { label: string; selected?: boolean; onPress?: () => void; radio?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={radio ? 'radio' : 'button'}
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.pill, selected ? styles.pillOn : styles.pillOff, pressed && { opacity: 0.8 }]}>
      {radio && <View style={[styles.radio, selected && styles.radioOn]} />}
      <Text style={styles.pillText}>{label}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, kind = 'primary' }: { label: string; onPress?: () => void; kind?: 'primary' | 'secondary' }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, kind === 'primary' ? styles.buttonPrimary : styles.buttonSecondary, pressed && { opacity: 0.8 }]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

export function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor="#9A9384" {...props} style={[styles.input, props.style]} />;
}

export function Row({ children, wrap = true }: { children: ReactNode; wrap?: boolean }) {
  return <View style={[styles.row, wrap && { flexWrap: 'wrap' }]}>{children}</View>;
}

const cardTone: Record<CardTone, ViewStyle> = {
  forest: { backgroundColor: Brand.forest, borderColor: Brand.forest },
  lavender: { backgroundColor: Brand.lavenderCard, borderColor: Brand.lavenderBorder },
  cream: { backgroundColor: Brand.cream, borderColor: Brand.creamBorder },
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.lavender },
  scroll: { flexGrow: 1, alignItems: 'center', paddingBottom: Spacing.five },
  inner: { width: '100%', maxWidth: MaxContentWidth, padding: Spacing.three, gap: Spacing.three },
  title: { fontSize: 28, fontWeight: '800', color: Brand.ink, letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: Brand.inkSoft, marginTop: -Spacing.two },
  card: { borderRadius: Radius.card, borderWidth: 1, padding: Spacing.three + 2, gap: Spacing.two + 2 },
  cardTitle: { fontSize: 17, fontWeight: '800', color: Brand.ink, lineHeight: 23 },
  body: { fontSize: 15, color: Brand.inkSoft, lineHeight: 22 },
  label: { fontSize: 14, fontWeight: '700', color: Brand.ink },
  chip: { alignSelf: 'flex-start', borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1 },
  pillOn: { backgroundColor: Brand.gold, borderColor: Brand.gold },
  pillOff: { backgroundColor: Brand.lavender, borderColor: Brand.lavenderBorder },
  pillText: { fontSize: 14, fontWeight: '700', color: Brand.ink },
  radio: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: Brand.inkSoft, backgroundColor: '#fff' },
  radioOn: { borderWidth: 5, borderColor: Brand.ink },
  button: { alignSelf: 'flex-start', borderRadius: Radius.pill, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1 },
  buttonPrimary: { backgroundColor: Brand.gold, borderColor: Brand.gold },
  buttonSecondary: { backgroundColor: Brand.sand, borderColor: Brand.creamBorder },
  buttonText: { fontSize: 14, fontWeight: '800', color: Brand.ink },
  input: { backgroundColor: Brand.cream, borderWidth: 1, borderColor: Brand.creamBorder, borderRadius: Radius.input, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: Brand.ink },
  row: { flexDirection: 'row', gap: Spacing.two },
});
