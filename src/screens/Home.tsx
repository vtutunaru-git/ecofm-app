import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NEWS_ROOT, SLOGAN } from '../config';
import { getContent, useContent } from '../content';
import { episodes, posts } from '../lib/api';
import { fmtDate } from '../lib/format';
import { fmtMin } from '../lib/schedule';
import { useNav } from '../nav';
import { isActive, usePlayer } from '../player/PlayerContext';
import { PHASE_TEXT } from '../MiniPlayer';
import { radius, space, useTheme } from '../theme';
import { useLoad } from '../useLoad';
import { Btn, Cover, Notice, Pic, PlayMark, PostRow, Section, Skeleton, Stale, T, Wordmark } from '../ui';

const latest = async () => {
  const r = await Promise.allSettled(getContent().podcasts.slice(0, 6).map(async (p) => (await episodes(p)).data[0]));
  const data = r.flatMap((x) => (x.status === 'fulfilled' && x.value ? [x.value] : [])).sort((a, b) => b.date - a.date);
  if (!data.length) throw new Error('gol');
  return { data, stale: false };
};

export default function Home() {
  const t = useTheme();
  const nav = useNav();
  const p = usePlayer();
  const { podcasts, videoShows } = useContent();
  const mainShow = videoShows[0];
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const news = useLoad(() => posts(NEWS_ROOT), []);
  const eps = useLoad(latest, [podcasts]);
  const video = useLoad(() => posts(mainShow.id), [mainShow.id]);
  const [pull, setPull] = useState(false);
  const refresh = useCallback(async () => {
    setPull(true);
    await Promise.all([news.reload(), eps.reload(), video.reload()]);
    setPull(false);
  }, [news.reload, eps.reload, video.reload]);
  const liveOn = p.mode === 'live' && isActive(p.phase);
  const phase = p.mode === 'live' ? p.phase : 'idle';
  const card = Math.min(width * 0.78, 330);
  const [lead, ...rest] = news.data ?? [];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: space.xl }} refreshControl={<RefreshControl refreshing={pull} onRefresh={refresh} tintColor={t.accent} colors={[t.accent]} />}>
      <View style={{ backgroundColor: t.ink, paddingTop: top + space.s, paddingBottom: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.l, paddingRight: 4 }}>
          <View style={{ flex: 1 }} accessible accessibilityLabel="EcoFM"><Wordmark h={19} eco={t.lime} fm={t.onInk} /></View>
          <Btn icon="clock" label="Alarmă" color={t.onInk} onPress={() => nav.navigate('Alarm')} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.l, paddingHorizontal: space.l, paddingTop: space.m }}>
          <PlayMark size={136} phase={phase} onPress={p.toggleLive} label={liveOn ? 'Oprește radioul' : 'Ascultă în direct'} />
          <Pressable style={{ flex: 1, gap: 4 }} onPress={() => nav.navigate('Player')} accessibilityRole="button">
            <T v="smallStrong" c={t.lime}>{p.slot ? `În direct, ${fmtMin(p.slot.start)}–${fmtMin(p.slot.end)}` : 'În direct'}</T>
            <T v="title" c={t.onInk} numberOfLines={2}>{p.slot?.show ?? 'Muzică la EcoFM'}</T>
            <T v="small" c={t.onInkMuted} numberOfLines={2}>
              {(p.mode === 'live' && PHASE_TEXT[p.phase]) || (p.track ? [p.track.artist, p.track.title].filter(Boolean).join(' – ') : SLOGAN)}
            </T>
          </Pressable>
        </View>
        {p.next && <T v="small" c={t.onInkMuted} style={{ paddingHorizontal: space.l, paddingTop: space.l }}>Urmează la {fmtMin(p.next.start)}: <T v="smallStrong" c={t.onInk}>{p.next.show}</T></T>}
      </View>

      <Section title="Ultimele știri" action="Toate știrile" onPress={() => nav.navigate('Tabs', { screen: 'Stiri' } as any)} />
      {news.stale && <Stale />}
      {lead ? (
        <>
          <Pressable onPress={() => nav.navigate('Article', { post: lead })} accessibilityRole="button" style={{ paddingHorizontal: space.l, paddingBottom: space.s, gap: space.s }}>
            <Pic src={lead.image} style={{ width: '100%', aspectRatio: 16 / 9, height: undefined, borderRadius: radius.m }} />
            <T v="title">{lead.title}</T>
            <T v="small" c={t.muted}>{fmtDate(lead.date)}</T>
          </Pressable>
          {rest.slice(0, 4).map((x) => <PostRow key={x.id} p={x} onPress={() => nav.navigate('Article', { post: x })} />)}
        </>
      ) : news.error ? (
        <Notice icon="wifi-off" title="Știrile nu s-au încărcat" text="Verifică internetul și încearcă din nou." action="Reîncearcă" onPress={news.reload} />
      ) : <Skeleton n={3} />}

      {!!eps.data?.length && (
        <>
          <Section title="Podcasturi noi" action="Toate" onPress={() => nav.navigate('Tabs', { screen: 'Podcasturi' } as any)} />
          <FlatList horizontal data={eps.data} keyExtractor={(e) => e.id} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.l, gap: space.m }}
            renderItem={({ item: e }) => {
              const show = podcasts.find((x) => x.id === e.showId);
              if (!show) return null;
              return (
                <Pressable style={{ width: 156, gap: space.s }} accessibilityRole="button" onPress={() => nav.navigate('Podcast', { id: e.showId })}>
                  <Cover id={e.showId} uri={show.image} size={156} />
                  <T v="label" numberOfLines={3}>{e.title}</T>
                  <T v="small" c={t.muted}>{fmtDate(e.date)}</T>
                </Pressable>
              );
            }} />
        </>
      )}

      {!!video.data?.length && (
        <>
          <Section title={mainShow.name} action="Toate edițiile" onPress={() => nav.navigate('Videos', mainShow)} />
          <FlatList horizontal data={video.data.slice(0, 6)} keyExtractor={(e) => String(e.id)} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.l, gap: space.m }}
            renderItem={({ item: v }) => (
              <Pressable style={{ width: card, gap: space.s }} accessibilityRole="button" onPress={() => nav.navigate('Article', { post: v })}>
                <Pic src={v.image} style={{ width: card, height: (card * 9) / 16, borderRadius: radius.m }} />
                <T v="label" numberOfLines={2}>{v.title}</T>
              </Pressable>
            )} />
        </>
      )}
    </ScrollView>
  );
}
