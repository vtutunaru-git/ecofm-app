import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, PressableProps, StyleProp, StyleSheet, Text, TextProps, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cover } from './demo';
import type { Post } from './lib/api';
import { fmtDate } from './lib/format';
import { Phase } from './player/PlayerContext';
import { font, radius, space, Theme, type, useTheme } from './theme';

export type IconName = React.ComponentProps<typeof Feather>['name'];
export const Icon = ({ name, size = 22, color }: { name: IconName; size?: number; color: string }) => <Feather name={name} size={size} color={color} />;

export function T({ v = 'body', c, style, ...p }: TextProps & { v?: keyof typeof type; c?: string }) {
  const t = useTheme();
  const [fontSize, lineHeight, fontFamily] = type[v];
  return <Text maxFontSizeMultiplier={1.6} {...p} style={[{ fontSize, lineHeight, fontFamily, color: c ?? t.text }, style]} />;
}

/** Semnul EcoFM: discul central și cele trei arce, redesenate vectorial după siglă. */
const at = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${100 + r * Math.cos(a)} ${100 + r * Math.sin(a)}`;
};
const arc = (r: number, to: number) => `M${at(r, 0)}A${r} ${r} 0 ${to > 180 ? 1 : 0} 1 ${at(r, to)}`;
export const Arcs = ({ size, color, w = 8.6 }: { size: number; color: string; w?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 200 200">
    {[[92, 270], [76, 225], [60, 180]].map(([r, to]) => <Path key={r} d={arc(r, to)} stroke={color} strokeWidth={w} strokeLinecap="round" fill="none" />)}
  </Svg>
);
export const Mark = ({ size, color }: { size: number; color: string }) => (
  <View style={{ width: size, height: size }}>
    <Arcs size={size} color={color} />
    <Svg width={size} height={size} viewBox="0 0 200 200" style={StyleSheet.absoluteFill}><Circle cx={100} cy={100} r={41} fill={color} /></Svg>
  </View>
);

const ECO = 'M0 40Q0 0 40 0H152Q192 0 192 44L72 153H150Q192 153 192 194H40Q0 194 0 154ZM40 41H132L40 125ZM208 40Q208 0 248 0H400Q400 41 360 41H248V153H400Q400 194 360 194H248Q208 194 208 154ZM416 40Q416 0 456 0H567Q607 0 607 40V154Q607 194 567 194H456Q416 194 416 154ZM456 41V153H566V41Z';
const FM = 'M705 40Q705 0 745 0H897Q897 41 857 41H746V77H897Q897 118 857 118H746V154Q746 194 705 194ZM913 40Q913 0 955 0L1009 65L1065 0Q1105 0 1105 40V154Q1105 194 1065 194V67L955 194Q913 194 913 154ZM955 68L981 98L955 130Z';
export const Wordmark = ({ h, eco, fm }: { h: number; eco: string; fm: string }) => (
  <Svg width={(h * 1105) / 194} height={h} viewBox="0 0 1105 194"><Path d={ECO} fill={eco} fillRule="evenodd" /><Path d={FM} fill={fm} fillRule="evenodd" /></Svg>
);

/** Butonul de redare este chiar sigla: discul e butonul, arcele se rotesc cât timp se aude radioul. */
export function PlayMark({ size, phase, onPress, label }: { size: number; phase: Phase; onPress: () => void; label: string }) {
  const t = useTheme();
  const spin = useRef(new Animated.Value(0)).current;
  const [still, setStill] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {});
  }, []);
  const busy = phase === 'connecting' || phase === 'reconnecting';
  const moving = !still && (busy || phase === 'playing');
  useEffect(() => {
    if (!moving) return;
    spin.setValue(0);
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: busy ? 1400 : 9000, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [moving, busy, spin]);
  const on = busy || phase === 'playing' || phase === 'offline';
  const d = size * 0.41;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={({ pressed }) => ({ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
        <Arcs size={size} color={t.lime} />
      </Animated.View>
      <View style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: t.lime, alignItems: 'center', justifyContent: 'center' }}>
        <PlayGlyph on={on} size={d * 0.5} color={t.onLime} />
      </View>
    </Pressable>
  );
}
export const PlayGlyph = ({ on, size, color }: { on: boolean; size: number; color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={on ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M6 2.5v19L21.5 12z'} fill={color} strokeLinejoin="round" /></Svg>
);

/** Varianta plină a pictogramelor care pot fi selectate. */
const FILLED: Partial<Record<IconName, string>> = {
  bell: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0z',
  bookmark: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z',
};

export function Btn({ icon, label, onPress, active, color, size = 22, style }: { icon: IconName; label: string; onPress: () => void; active?: boolean; color?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={active === undefined ? undefined : { selected: active }}
      style={({ pressed }) => [{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 }, style]}>
      {active ? (
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: t.lime, alignItems: 'center', justifyContent: 'center' }}>
          {FILLED[icon] ? <Svg width={20} height={20} viewBox="0 0 24 24"><Path d={FILLED[icon]} fill={t.onLime} stroke={t.onLime} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></Svg> : <Icon name={icon} size={20} color={t.onLime} />}
        </View>
      ) : <Icon name={icon} size={size} color={color ?? t.text} />}
    </Pressable>
  );
}

export function Chip({ label, on, onPress, dark }: { label: string; on: boolean; onPress: () => void; dark?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: space.l, borderRadius: radius.full, backgroundColor: on ? t.lime : dark ? t.inkSurface : t.surface, borderWidth: 1, borderColor: on ? t.lime : dark ? t.inkSurface : t.border }}>
      <T v="smallStrong" c={on ? t.onLime : dark ? t.onInk : t.text}>{label}</T>
    </Pressable>
  );
}

export function Row({ icon, title, sub, onPress, right, last }: { icon?: IconName; title: string; sub?: string; onPress?: () => void; right?: React.ReactNode; last?: boolean }) {
  const t = useTheme();
  const body = (
    <>
      {icon && <View style={{ width: 24, alignItems: 'center' }}><Icon name={icon} size={20} color={t.accent} /></View>}
      <View style={{ flex: 1 }}>
        <T v="label">{title}</T>
        {!!sub && <T v="small" c={t.muted}>{sub}</T>}
      </View>
      {right ?? (onPress && <Icon name="chevron-right" size={18} color={t.muted} />)}
    </>
  );
  const style: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 56, paddingVertical: space.s, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: t.border };
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [style, pressed && { opacity: 0.6 }]}>{body}</Pressable> : <View style={style}>{body}</View>;
}

export function Header({ title, left, right }: { title?: string; left?: React.ReactNode; right?: React.ReactNode }) {
  const t = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: top, backgroundColor: t.bg }}>
      <View style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: left ? 4 : space.l, paddingRight: right ? 4 : space.l }}>
        {left}
        <View style={{ flex: 1 }}>{!!title && <T v={left ? 'heading' : 'display'} numberOfLines={1} accessibilityRole="header">{title}</T>}</View>
        {right}
      </View>
    </View>
  );
}

export const Section = ({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) => {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.l, paddingTop: space.xl, paddingBottom: space.m }}>
      <T v="title" accessibilityRole="header">{title}</T>
      {action && <Pressable onPress={onPress} accessibilityRole="button" hitSlop={12}><T v="smallStrong" c={t.accent}>{action}</T></Pressable>}
    </View>
  );
};

export function Pic({ src, style, label }: { src?: string | number; style: any; label?: string }) {
  const t = useTheme();
  const [bad, setBad] = useState(false);
  if (!src || bad) {
    return <View style={[style, { backgroundColor: t.ink, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }]}><Mark size={Math.min(72, (style.height ?? 120) * 0.55)} color={t.lime} /></View>;
  }
  return <Image source={src} style={[style, { backgroundColor: t.border }]} contentFit="cover" transition={150} onError={() => setBad(true)} accessibilityLabel={label} />;
}
export const Cover = ({ id, uri, size }: { id: string; uri: string; size: number }) => <Pic src={cover(id) ?? (process.env.EXPO_PUBLIC_DEMO === '1' ? undefined : uri)} style={{ width: size, height: size, borderRadius: radius.m }} />;

export function PostRow({ p, onPress }: { p: Post; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', gap: space.m, paddingHorizontal: space.l, paddingVertical: space.m, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ flex: 1, gap: 4 }}>
        <T v="label" numberOfLines={4}>{p.title}</T>
        <T v="small" c={t.muted}>{fmtDate(p.date)}</T>
      </View>
      <Pic src={p.image} style={{ width: 104, height: 78, borderRadius: radius.s }} />
    </Pressable>
  );
}

export function Notice({ icon, title, text, action, onPress }: { icon: IconName; title: string; text?: string; action?: string; onPress?: () => void }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', padding: space.xxl, gap: space.s }}>
      <Icon name={icon} size={28} color={t.muted} />
      <T v="heading" style={{ textAlign: 'center' }}>{title}</T>
      {!!text && <T v="small" c={t.muted} style={{ textAlign: 'center' }}>{text}</T>}
      {action && onPress && <Primary label={action} onPress={onPress} style={{ marginTop: space.s }} />}
    </View>
  );
}
export function Primary({ label, style, ...p }: PressableProps & { label: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" {...p} style={({ pressed }) => [{ minHeight: 48, paddingHorizontal: space.xl, borderRadius: radius.full, backgroundColor: t.lime, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 }, style]}>
      <T v="label" c={t.onLime}>{label}</T>
    </Pressable>
  );
}
export const Stale = () => {
  const t = useTheme();
  return (
    <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: space.s, alignItems: 'center', marginHorizontal: space.l, marginBottom: space.s, padding: space.m, borderRadius: radius.m, backgroundColor: t.tint }}>
      <Icon name="wifi-off" size={16} color={t.text} />
      <T v="small" style={{ flex: 1 }}>Nu avem conexiune. Vezi ultima versiune salvată.</T>
    </View>
  );
};
export const Skeleton = ({ n = 5 }: { n?: number }) => {
  const t = useTheme();
  return (
    <View accessibilityLabel="Se încarcă">
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: space.m, padding: space.l }}>
          <View style={{ flex: 1, gap: space.s }}>{['95%', '80%', '35%'].map((w) => <View key={w} style={{ height: 14, width: w as any, borderRadius: 4, backgroundColor: t.border }} />)}</View>
          <View style={{ width: 104, height: 78, borderRadius: radius.s, backgroundColor: t.border }} />
        </View>
      ))}
    </View>
  );
};
export { font };
export type { Theme };
