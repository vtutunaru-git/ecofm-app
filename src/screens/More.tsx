import Constants from 'expo-constants';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Switch, View } from 'react-native';
import { LINKS, SLOGAN } from '../config';
import { useContent } from '../content';
import { DAY_NAMES, DAY_SHORT, fmtMin } from '../lib/schedule';
import { useNav } from '../nav';
import { applyAlarm, setAlerts } from '../notify';
import { usePlayer } from '../player/PlayerContext';
import { Alarm as A, Look, setState, useStore } from '../store';
import { radius, space, useTheme } from '../theme';
import { Btn, Chip, Header, Row, T } from '../ui';
import { denied } from './Program';

const go = (u: string) => () => void Linking.openURL(u).catch(() => {});
const Group = ({ title, children }: { title: string; children: React.ReactNode }) => {
  const t = useTheme();
  return <View style={{ paddingTop: space.xl }}><T v="heading" accessibilityRole="header" style={{ paddingBottom: space.xs }}>{title}</T><View style={{ backgroundColor: t.surface, borderRadius: radius.m, paddingHorizontal: space.l }}>{children}</View></View>;
};

const LOOKS: [Look, string, string][] = [
  ['auto', 'Ca telefonul', 'Se schimbă odată cu telefonul'], ['light', 'Luminos', 'Mereu luminos'], ['dark', 'Întunecat', 'Mereu întunecat'],
];

export function More() {
  const t = useTheme();
  const nav = useNav();
  const s = useStore();
  const p = usePlayer();
  const { contact, frequencies } = useContent();
  const sw = { trackColor: { false: t.input, true: t.lime }, thumbColor: '#FFFFFF', activeThumbColor: '#FFFFFF' } as any;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: space.xxl }}>
      <Header title="Mai mult" />
      <View style={{ paddingHorizontal: space.l }}>
        <View style={{ backgroundColor: t.surface, borderRadius: radius.m, paddingHorizontal: space.l, marginTop: space.s }}>
          <Row icon="clock" title="Alarmă" sub={s.alarm.on ? `Activă la ${fmtMin(s.alarm.h * 60 + s.alarm.m)}` : 'Oprită'} onPress={() => nav.navigate('Alarm')} />
          <Row icon="bookmark" title="Articole salvate" sub={s.saved.length ? String(s.saved.length) : undefined} onPress={() => nav.navigate('Saved')} />
          <Row icon="radio" title="Frecvențe FM" sub={`${frequencies.length} frecvențe radio`} onPress={() => nav.navigate('Frequencies')} last />
        </View>
        <Group title="Setări">
          <Row icon="bell" title="Știri importante" sub="Primești o notificare doar când redacția marchează o știre" right={<Switch {...sw} accessibilityLabel="Știri importante" value={s.alerts} onValueChange={async (v) => { if (!(await setAlerts(v).catch(() => false))) denied(); }} />} />
          <Row icon="activity" title="Economisește date" sub="48 kbps în loc de 128" right={<Switch {...sw} accessibilityLabel="Economisește date" value={s.quality === 'low'} onValueChange={(v) => p.setQuality(v ? 'low' : 'high')} />} />
          <View style={{ paddingVertical: space.m, gap: space.s }}>
            <Row icon={s.look === 'dark' ? 'moon' : s.look === 'light' ? 'sun' : 'smartphone'} title="Aspect" sub={LOOKS.find((l) => l[0] === s.look)![2]} last />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {LOOKS.map(([id, name]) => <Chip key={id} label={name} on={s.look === id} onPress={() => setState({ look: id })} />)}
            </View>
          </View>
        </Group>
        <Group title="Scrie-ne sau sună">
          <Row icon="phone" title={contact.phoneLabel} onPress={go(`tel:${contact.phone}`)} />
          <Row icon="mail" title={contact.email} onPress={go(`mailto:${contact.email}`)} />
          <Row icon="map-pin" title={contact.address} last />
        </Group>
        <Group title="Urmărește-ne">
          <Row icon="facebook" title="Facebook" onPress={go(LINKS.facebook)} />
          <Row icon="youtube" title="YouTube" onPress={go(LINKS.youtube)} />
          <Row icon="instagram" title="Instagram" onPress={go(LINKS.instagram)} />
          <Row icon="send" title="Telegram" onPress={go(LINKS.telegram)} last />
        </Group>
        <Group title="Despre">
          <Row icon="trending-up" title="Publicitate la EcoFM" onPress={go(LINKS.advertising)} />
          <Row icon="shield" title="Politica de confidențialitate" onPress={go(LINKS.privacy)} last />
        </Group>
        <T v="small" c={t.muted} style={{ paddingTop: space.xl }}>EcoFM, un proiect Media-Grup MERIDIAN. {SLOGAN}{'\n'}Versiunea {Constants.expoConfig?.version}</T>
      </View>
    </ScrollView>
  );
}

export function Frequencies() {
  const t = useTheme();
  const { frequencies } = useContent();
  const nav = useNav();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Header title="Frecvențe FM" left={<Btn icon="arrow-left" label="Înapoi" onPress={nav.goBack} />} />
      <ScrollView contentContainerStyle={{ padding: space.l }}>
        {frequencies.map((f, i) => <Row key={f.city} title={f.city} last={i === frequencies.length - 1} right={<T v="title" c={t.accent}>{f.mhz} <T v="small" c={t.muted}>MHz</T></T>} />)}
      </ScrollView>
    </View>
  );
}

const Step = ({ value, label, onChange }: { value: number; label: string; onChange: (d: number) => void }) => {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center' }}>
      <Btn icon="chevron-up" label={`${label}, mai târziu`} size={30} onPress={() => onChange(1)} />
      <T style={{ fontSize: 60, lineHeight: 70, fontFamily: 'Rubik_500Medium', fontVariant: ['tabular-nums'], color: t.text }}>{String(value).padStart(2, '0')}</T>
      <Btn icon="chevron-down" label={`${label}, mai devreme`} size={30} onPress={() => onChange(-1)} />
    </View>
  );
};

export function Alarm() {
  const t = useTheme();
  const nav = useNav();
  const { alarm } = useStore();
  const [a, setA] = useState<A>(alarm);
  const save = async (x: A) => {
    const prev = a;
    setA(x);
    if (!(await applyAlarm(x).catch(() => false))) {
      setA({ ...prev, on: false });
      denied();
    }
  };
  const day = (d: number) => {
    const days = a.days.includes(d) ? a.days.filter((y) => y !== d) : [...a.days, d].sort();
    save({ ...a, days, on: a.on && days.length > 0 });
  };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Header title="Alarmă" left={<Btn icon="arrow-left" label="Înapoi" onPress={nav.goBack} />} />
      <ScrollView contentContainerStyle={{ padding: space.l, gap: space.xl }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.l }}>
          <Step label="Ora" value={a.h} onChange={(d) => save({ ...a, h: (a.h + d + 24) % 24 })} />
          <T style={{ fontSize: 52, lineHeight: 62, fontFamily: 'Rubik_500Medium' }}>:</T>
          <Step label="Minute" value={a.m} onChange={(d) => save({ ...a, m: (a.m + d * 5 + 60) % 60 })} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {DAY_SHORT.map((n, d) => {
            const on = a.days.includes(d);
            return (
              <Pressable key={d} onPress={() => day(d)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={DAY_NAMES[d]} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.lime : t.surface, borderWidth: 1, borderColor: on ? t.lime : t.input }}>
                <T v="smallStrong" c={on ? t.onLime : t.text}>{n}</T>
              </Pressable>
            );
          })}
        </View>
        <Row title="Alarma este activă" last right={<Switch trackColor={{ false: t.input, true: t.lime }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as any)} accessibilityLabel="Alarma este activă" value={a.on} disabled={!a.days.length} onValueChange={(on) => save({ ...a, on })} />} />
        <T v="small" c={t.muted}>La ora aleasă primești o notificare cu sunet. O atingi și pornește EcoFM. Pentru treziri importante, păstrează și alarma telefonului.</T>
      </ScrollView>
    </View>
  );
}
