import React, { useState } from 'react';
import { Alert, Linking, Platform, RefreshControl, ScrollView, View } from 'react-native';
import { DAY_NAMES, fmtMin, Slot, stationNow } from '../lib/schedule';
import { toggleReminder } from '../notify';
import { usePlayer } from '../player/PlayerContext';
import { useStore } from '../store';
import { toast } from '../toast';
import { radius, space, useTheme } from '../theme';
import { Btn, Chip, Header, Notice, T } from '../ui';

export const denied = () => {
  if (Platform.OS === 'web') return;
  Alert.alert('Notificările sunt oprite', 'Permite notificările pentru EcoFM din setările telefonului, apoi încearcă din nou.', [
    { text: 'Nu acum', style: 'cancel' }, { text: 'Deschide setările', onPress: () => Linking.openSettings() },
  ]);
};

export default function Program() {
  const t = useTheme();
  const { slots, slot: now, reloadSchedule } = usePlayer();
  const [pull, setPull] = useState(false);
  const { reminders } = useStore();
  const today = stationNow().day;
  const [day, setDay] = useState(today);
  const list = slots.filter((s) => s.day === day);
  const bell = async (s: Slot) => {
    const had = !!reminders[s.id];
    if (!(await toggleReminder(s).catch(() => false))) return denied();
    toast(had ? `Memento oprit: ${s.show}` : `Îți amintim de ${s.show}: ${DAY_NAMES[s.day].toLowerCase()}, ora ${fmtMin(s.start)}`);
  };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Header title="Program" />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.l, paddingVertical: space.s, gap: space.s }}>
          {DAY_NAMES.map((_, i) => (today + i) % 7).map((d) => <Chip key={d} label={d === today ? 'Azi' : DAY_NAMES[d]} on={d === day} onPress={() => setDay(d)} />)}
        </ScrollView>
      </View>
      <ScrollView contentContainerStyle={{ padding: space.l, paddingTop: space.s }} refreshControl={<RefreshControl refreshing={pull} onRefresh={async () => { setPull(true); await reloadSchedule(); setPull(false); }} tintColor={t.accent} colors={[t.accent]} />}>
        {!list.length && <Notice icon="calendar" title="Grila acestei zile nu este publicată" />}
        {list.map((s) => {
          const on = now?.id === s.id;
          const set = !!reminders[s.id];
          return (
            <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 64, paddingLeft: space.m, marginHorizontal: -space.m, borderRadius: radius.m, backgroundColor: on ? t.tint : undefined }}>
              <T v="label" style={{ width: 50, fontVariant: ['tabular-nums'] }}>{fmtMin(s.start)}</T>
              <View style={{ flex: 1, paddingVertical: space.s }}>
                <T v="label">{s.show}</T>
                {(on || !!s.hosts) && <T v="small" c={on ? t.accent : t.muted}>{[on && 'Acum în direct', s.hosts].filter(Boolean).join(', cu ')}</T>}
                {set && <T v="smallStrong" c={t.accent}>Memento activ</T>}
              </View>
              <Btn icon="bell" label={set ? `Oprește memento pentru ${s.show}` : `Amintește-mi de ${s.show}`} active={set} color={t.muted} onPress={() => bell(s)} />
            </View>
          );
        })}
        <T v="small" c={t.muted} style={{ paddingTop: space.l }}>Orele sunt cele de la Chișinău. Atinge clopoțelul și îți amintim în fiecare săptămână, la începutul emisiunii.</T>
      </ScrollView>
    </View>
  );
}
