import React from 'react';
import { Pressable, View } from 'react-native';
import { useNav } from './nav';
import { isActive, Phase, usePlayer } from './player/PlayerContext';
import { space, useTheme } from './theme';
import { Icon, PlayMark, T } from './ui';

export const PHASE_TEXT: Partial<Record<Phase, string>> = {
  connecting: 'Se conectează…',
  reconnecting: 'Semnal slab. Revenim imediat…',
  offline: 'Fără internet. Pornim singuri când revine.',
  error: 'Nu s-a putut reda. Atinge ca să reîncerci.',
};

export function MiniPlayer() {
  const t = useTheme();
  const nav = useNav();
  const p = usePlayer();
  const live = p.mode === 'live';
  const title = live ? p.slot?.show ?? 'EcoFM în direct' : p.episode?.title ?? '';
  const track = p.track ? [p.track.artist, p.track.title].filter(Boolean).join(' – ') : 'EcoFM în direct';
  const sub = PHASE_TEXT[p.phase] ?? (live ? track : 'Podcast');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.ink, minHeight: 64, paddingLeft: space.m, borderTopWidth: 1, borderTopColor: t.inkSurface }}>
      <PlayMark size={52} phase={p.phase} onPress={p.toggle} label={isActive(p.phase) ? 'Pauză' : live ? 'Ascultă în direct' : 'Continuă'} />
      <Pressable onPress={() => nav.navigate('Player')} accessibilityRole="button" accessibilityLabel={`${title}. ${sub}. Deschide playerul`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.m, alignSelf: 'stretch' }}>
        <View style={{ flex: 1 }}>
          <T v="label" c={t.onInk} numberOfLines={1}>{title}</T>
          <T v="small" c={t.onInkMuted} numberOfLines={1}>{sub}</T>
        </View>
        <Icon name="chevron-up" color={t.onInkMuted} />
      </Pressable>
    </View>
  );
}
