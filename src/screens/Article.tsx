import React, { useMemo } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, View } from 'react-native';
import { useContent } from '../content';
import { NEWS_ROOT } from '../config';
import { post as fetchPost, Post } from '../lib/api';
import { fmtDate } from '../lib/format';
import { Block, parseHtml, Span, youtubeId } from '../lib/html';
import { MiniPlayer } from '../MiniPlayer';
import { useNav } from '../nav';
import { toggleSaved, useStore } from '../store';
import { font, radius, space, useTheme } from '../theme';
import { toast } from '../toast';
import { useLoad } from '../useLoad';
import { Btn, Header, Icon, Notice, Pic, PlayGlyph, T } from '../ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const open = (u: string) => Linking.openURL(u).catch(() => {});

function Rich({ spans, v = 'body' }: { spans: Span[]; v?: 'body' | 'title' }) {
  const t = useTheme();
  return (
    <T v={v} selectable>
      {spans.map((s, i) => (
        <T key={i} v={v} c={s.href ? t.accent : undefined} onPress={s.href ? () => open(s.href!) : undefined} accessibilityRole={s.href ? 'link' : undefined}
          style={[s.bold && { fontFamily: font.b }, s.italic && { fontStyle: 'italic' }, s.href && { textDecorationLine: 'underline' }]}>{s.text}</T>
      ))}
    </T>
  );
}

function BlockView({ b, image }: { b: Block; image?: string | number }) {
  const t = useTheme();
  switch (b.type) {
    case 'h': return <View style={{ paddingTop: space.s }}><Rich spans={b.spans} v="title" /></View>;
    case 'p': return <Rich spans={b.spans} />;
    case 'li': return <View style={{ flexDirection: 'row', gap: space.m }}><T c={t.accent}>•</T><View style={{ flex: 1 }}><Rich spans={b.spans} /></View></View>;
    case 'quote': return <View style={{ backgroundColor: t.tint, padding: space.l, borderRadius: radius.m }}><Rich spans={b.spans} /></View>;
    case 'img': return (
      <View style={{ gap: space.xs }}>
        <Pic src={b.src} style={{ width: '100%', aspectRatio: 3 / 2, height: undefined, borderRadius: radius.m }} label={b.caption} />
        {!!b.caption && <T v="small" c={t.muted}>{b.caption}</T>}
      </View>
    );
    case 'embed': {
      const yt = youtubeId(b.url);
      if (yt) return (
        <Pressable onPress={() => open(`https://www.youtube.com/watch?v=${yt}`)} accessibilityRole="button" accessibilityLabel="Vezi ediția pe YouTube">
          <Pic src={image ?? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} style={{ width: '100%', aspectRatio: 16 / 9, height: undefined, borderRadius: radius.m }} />
          <View style={{ position: 'absolute', left: space.m, bottom: space.m, flexDirection: 'row', alignItems: 'center', gap: space.s, backgroundColor: t.lime, borderRadius: radius.full, paddingHorizontal: space.l, minHeight: 44 }}>
            <PlayGlyph on={false} size={14} color={t.onLime} /><T v="label" c={t.onLime}>Vezi pe YouTube</T>
          </View>
        </Pressable>
      );
      return (
        <Pressable onPress={() => open(b.url)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.l, borderRadius: radius.m, backgroundColor: t.tint }}>
          <Icon name={b.kind === 'audio' ? 'headphones' : 'external-link'} color={t.accent} /><T v="label" style={{ flex: 1 }}>{b.kind === 'audio' ? 'Ascultă episodul' : 'Deschide conținutul'}</T>
        </Pressable>
      );
    }
  }
}

export default function Article({ route }: any) {
  const given: Post | undefined = route.params?.post;
  const id: number = given?.id ?? route.params?.id;
  const t = useTheme();
  const nav = useNav();
  const { saved } = useStore();
  const { newsCategories, videoShows } = useContent();
  const { bottom } = useSafeAreaInsets();
  const { data: p, error, reload } = useLoad<Post>(async () => ({ data: given ?? (await fetchPost(id)), stale: false }), [id]);
  const blocks = useMemo(() => (p ? parseHtml(p.html) : []), [p]);
  const isSaved = saved.some((x) => x.id === id);
  const videoFirst = blocks[0]?.type === 'embed' && blocks[0].kind === 'youtube';
  const cat = [...newsCategories, ...videoShows].filter((c) => c.id !== NEWS_ROOT && p?.categories.includes(c.id)).pop();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Header left={<Btn icon="arrow-left" label="Înapoi" onPress={nav.goBack} />}
        right={p && <View style={{ flexDirection: 'row' }}>
          <Btn icon="bookmark" label={isSaved ? 'Scoate din salvate' : 'Salvează'} active={isSaved} onPress={() => { toggleSaved(p); toast(isSaved ? 'Articolul a fost scos din salvate' : 'Articol salvat. Îl găsești la Mai mult, și fără internet.'); }} />
          <Btn icon="share-2" label="Distribuie" onPress={() => Share.share({ message: `${p.title}\n${p.link}` }).catch(() => {})} />
        </View>} />
      {p ? (
        <ScrollView contentContainerStyle={{ padding: space.l, paddingTop: space.s, gap: space.l, paddingBottom: space.xxl }}>
          <View style={{ gap: space.s }}>
            <T v="display" accessibilityRole="header">{p.title}</T>
            <T v="small" c={t.muted}>{['Publicat de EcoFM', cat?.name, fmtDate(p.date)].filter(Boolean).join(', ')}</T>
          </View>
          {!videoFirst && p.image && <Pic src={p.image} style={{ width: '100%', aspectRatio: 16 / 9, height: undefined, borderRadius: radius.m }} />}
          {blocks.map((b, i) => <BlockView key={i} b={b} image={videoFirst && i === 0 ? p.image : undefined} />)}
          <Pressable onPress={() => open(p.link)} accessibilityRole="link" style={{ minHeight: 48, justifyContent: 'center' }}><T v="label" c={t.accent}>Citește pe ecofm.md</T></Pressable>
        </ScrollView>
      ) : error ? <View style={{ flex: 1 }}><Notice icon="wifi-off" title="Articolul nu s-a încărcat" action="Reîncearcă" onPress={reload} /></View>
        : <ActivityIndicator color={t.accent} style={{ flex: 1 }} />}
      <MiniPlayer />
      <View style={{ height: bottom, backgroundColor: t.ink }} />
    </View>
  );
}
