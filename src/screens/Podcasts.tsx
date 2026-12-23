import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useContent } from '../content';
import { episodes } from '../lib/api';
import { fmtDate, fmtTime, minutes } from '../lib/format';
import type { Episode } from '../lib/rss';
import { MiniPlayer } from '../MiniPlayer';
import { useNav } from '../nav';
import { isActive, usePlayer } from '../player/PlayerContext';
import { useStore } from '../store';
import { radius, space, useTheme } from '../theme';
import { useLoad } from '../useLoad';
import { Btn, Cover, Header, Notice, PlayGlyph, Row, Section, Skeleton, Stale, T } from '../ui';

export function Podcasts() {
  const t = useTheme();
  const { podcasts, videoShows } = useContent();
  const nav = useNav();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: space.xl }}>
      <Header title="Podcasturi" />
      {podcasts.map((p) => (
        <Pressable key={p.id} onPress={() => nav.navigate('Podcast', { id: p.id })} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.l, paddingHorizontal: space.l, paddingVertical: space.s, opacity: pressed ? 0.6 : 1 })}>
          <Cover id={p.id} uri={p.image} size={76} />
          <T v="heading" style={{ flex: 1 }}>{p.title}</T>
        </Pressable>
      ))}
      <Section title="Emisiuni video" />
      <View style={{ paddingHorizontal: space.l }}>
        {videoShows.map((s, i) => <Row key={s.id} icon="youtube" title={s.name} last={i === videoShows.length - 1} onPress={() => nav.navigate('Videos', s)} />)}
      </View>
    </ScrollView>
  );
}

function EpisodeRow({ e }: { e: Episode }) {
  const t = useTheme();
  const p = usePlayer();
  const { positions } = useStore();
  const mine = p.mode === 'episode' && p.episode?.id === e.id;
  const on = mine && isActive(p.phase);
  const at = mine ? p.position : positions[e.id] ?? 0;
  const left = e.duration ? Math.max(1, Math.round((e.duration - at) / 60)) : 0;
  return (
    <Pressable onPress={() => (mine ? p.toggle() : p.playEpisode(e))} accessibilityRole="button" accessibilityLabel={`${on ? 'Pauză' : 'Ascultă'}: ${e.title}`}
      style={({ pressed }) => ({ flexDirection: 'row', gap: space.m, paddingHorizontal: space.l, paddingVertical: space.m, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: on ? t.lime : t.tint, alignItems: 'center', justifyContent: 'center' }}><PlayGlyph on={on} size={18} color={on ? t.onLime : t.accent} /></View>
      <View style={{ flex: 1, gap: 4 }}>
        <T v="label">{e.title}</T>
        <T v="small" c={t.muted}>{[fmtDate(e.date), left && (at > 5 ? `au rămas ${minutes(left)}` : fmtTime(e.duration))].filter(Boolean).join(', ')}</T>
        {at > 5 && e.duration > 0 && <View style={{ height: 4, borderRadius: 2, backgroundColor: t.border, marginTop: 4 }}><View style={{ height: 4, borderRadius: 2, backgroundColor: t.lime, width: `${Math.min(100, (at / e.duration) * 100)}%` }} /></View>}
      </View>
    </Pressable>
  );
}

export function Podcast({ route }: any) {
  const { podcasts } = useContent();
  const [show] = useState(() => podcasts.find((x) => x.id === route.params.id) ?? podcasts[0]);
  const t = useTheme();
  const nav = useNav();
  const { bottom } = useSafeAreaInsets();
  const { data, error, stale, loading, reload } = useLoad(() => episodes(show), [show.id]);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Header left={<Btn icon="arrow-left" label="Înapoi" onPress={nav.goBack} />}
        right={<Btn icon="share-2" label="Distribuie" onPress={() => Share.share({ message: `${show.title}, la EcoFM\nhttps://ecofm.md/category/radio/podcasturi/` }).catch(() => {})} />} />
      <FlatList data={data ?? []} keyExtractor={(e) => e.id} style={{ flex: 1 }} refreshing={loading && !!data} onRefresh={reload}
        ListHeaderComponent={
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.l, padding: space.l, paddingTop: 0 }}>
              <Cover id={show.id} uri={show.image} size={120} />
              <View style={{ flex: 1, gap: space.xs }}>
                <T v="title" accessibilityRole="header">{show.title}</T>
                {!!data?.length && <T v="small" c={t.muted}>{data.length === 1 ? 'Un episod' : `${data.length}${data.length >= 20 && (data.length % 100 >= 20 || data.length % 100 === 0) ? ' de' : ''} episoade`}</T>}
              </View>
            </View>
            {stale && <Stale />}
          </View>
        }
        renderItem={({ item }) => <EpisodeRow e={item} />}
        ListEmptyComponent={loading ? <Skeleton /> : error ? <Notice icon="wifi-off" title="Episoadele nu s-au încărcat" text="Verifică internetul și încearcă din nou." action="Reîncearcă" onPress={reload} /> : <Notice icon="mic" title="Primul episod apare în curând" />} />
      <MiniPlayer />
      <View style={{ height: bottom, backgroundColor: t.ink, borderRadius: radius.s * 0 }} />
    </View>
  );
}
