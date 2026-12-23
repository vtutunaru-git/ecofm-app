import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, space, useTheme } from './theme';
import { Icon, T } from './ui';

let show: (m: string) => void = () => {};
export const toast = (m: string) => show(m);

/** Confirmare scurtă, deasupra mini-playerului. */
export function ToastHost() {
  const t = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [msg, setMsg] = useState<{ text: string }>();
  useEffect(() => {
    show = (text) => setMsg({ text });
    return () => void (show = () => {});
  }, []);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(undefined), 3500);
    return () => clearTimeout(id);
  }, [msg]);
  if (!msg) return null;
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: space.l, right: space.l, bottom: bottom + 136, flexDirection: 'row', alignItems: 'center', gap: space.m, backgroundColor: t.lime, borderRadius: radius.m, paddingHorizontal: space.l, paddingVertical: space.m }}>
      <Icon name="check" size={20} color={t.onLime} />
      <T v="label" c={t.onLime} style={{ flex: 1 }}>{msg.text}</T>
    </View>
  );
}
