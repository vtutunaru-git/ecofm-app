import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, TextInput, View } from 'react-native';
import { NEWS_ROOT } from '../config';
import { useContent } from '../content';
import { PAGE, Post, posts } from '../lib/api';
import { useNav } from '../nav';
import { useStore } from '../store';
import { font, radius, space, useTheme } from '../theme';
import { Btn, Chip, Header, Notice, PostRow, Skeleton, Stale } from '../ui';

function Feed({ cat, q = '', head, empty }: { cat: number; q?: string; head?: React.ReactElement; empty: string }) {
  const t = useTheme();
  const nav = useNav();
  const [list, setList] = useState<Post[]>();
  const [state, setState] = useState<'load' | 'more' | 'ok' | 'end' | 'err'>('load');
  const [stale, setStale] = useState(false);
  const [pull, setPull] = useState(false);
  const page = useRef(1);
  const run = useRef(0);

  const first = useCallback(async () => {
    const id = ++run.current;
    page.current = 1;
    try {
      const r = await posts(cat, 1, q);
      if (id !== run.current) return;
      setList(r.data);
      setStale(r.stale);
      setState(r.data.length < PAGE || r.stale ? 'end' : 'ok');
    } catch {
      if (id === run.current) setState('err');
    }
  }, [cat, q]);
  useEffect(() => {
    setList(undefined);
    setStale(false);
    setState('load');
    first();
    return () => void run.current++;
  }, [first]);

  const more = async () => {
    if (state !== 'ok') return;
    const id = run.current;
    setState('more');
    try {
      const r = await posts(cat, page.current + 1, q);
      if (id !== run.current) return;
      page.current++;
      setList((l) => [...(l ?? []), ...r.data.filter((x) => !l?.some((y) => y.id === x.id))]);
      setState(r.data.length < PAGE ? 'end' : 'ok');
    } catch {
      // WordPress răspunde cu eroare după ultima pagină.
      if (id === run.current) setState('end');
    }
  };

  return (
    <FlatList data={list ?? []} keyExtractor={(p) => String(p.id)} keyboardShouldPersistTaps="handled" style={{ flex: 1 }}
      ListHeaderComponent={<>{head}{stale && <Stale />}</>}
      renderItem={({ item }) => <PostRow p={item} onPress={() => nav.navigate('Article', { post: item })} />}
      onEndReached={more} onEndReachedThreshold={0.6}
      refreshing={pull} onRefresh={async () => { setPull(true); await first(); setPull(false); }}
      ListEmptyComponent={state === 'load' ? <Skeleton /> : state === 'err'
        ? <Notice icon="wifi-off" title="Lista nu s-a încărcat" text="Verifică internetul și încearcă din nou." action="Reîncearcă" onPress={() => { setState('load'); first(); }} />
        : <Notice icon="inbox" title={empty} />}
      ListFooterComponent={state === 'more' ? <ActivityIndicator color={t.accent} style={{ margin: space.xl }} /> : <View style={{ height: space.xl }} />} />
  );
}

export function News() {
  const t = useTheme();
  const nav = useNav();
  const { newsCategories } = useContent();
  const [cat, setCat] = useState(NEWS_ROOT);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Header title="Știri" right={<Btn icon="search" label="Caută" onPress={() => nav.navigate('Search')} />} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.l, paddingVertical: space.s, gap: space.s }}>
          {newsCategories.map((c) => <Chip key={c.id} label={c.name} on={c.id === cat} onPress={() => setCat(c.id)} />)}
        </ScrollView>
      </View>
      <Feed key={cat} cat={cat} empty="Încă nu sunt știri aici" />
    </View>
  );
}

export function Search() {
  const t = useTheme();
  const nav = useNav();
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setQ(text.trim()), 450);
    return () => clearTimeout(id);
  }, [text]);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Header title="Caută în știri" left={<Btn icon="arrow-left" label="Înapoi" onPress={nav.goBack} />} />
      <TextInput value={text} onChangeText={setText} autoFocus returnKeyType="search" placeholder="Un subiect, un loc, un nume" placeholderTextColor={t.muted} accessibilityLabel="Caută în știri"
        style={{ margin: space.l, marginTop: space.s, minHeight: 48, paddingHorizontal: space.l, borderRadius: radius.m, borderWidth: 1, borderColor: t.input, backgroundColor: t.surface, color: t.text, fontFamily: font.r, fontSize: 16 }} />
      {q.length > 1 ? <Feed cat={NEWS_ROOT} q={q} empty="Nu am găsit nimic. Încearcă alt cuvânt." /> : <Notice icon="search" title="Scrie cel puțin două litere" />}
    </View>
  );
}

export function Videos({ route }: any) {
  const t = useTheme();
  const nav = useNav();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Header title={route.params.name} left={<Btn icon="arrow-left" label="Înapoi" onPress={nav.goBack} />} />
      <Feed cat={route.params.id} empty="Edițiile apar aici după publicare" />
    </View>
  );
}

export function Saved() {
  const t = useTheme();
  const nav = useNav();
  const { saved } = useStore();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Header title="Articole salvate" left={<Btn icon="arrow-left" label="Înapoi" onPress={nav.goBack} />} />
      <FlatList data={saved} keyExtractor={(p) => String(p.id)} renderItem={({ item }) => <PostRow p={item} onPress={() => nav.navigate('Article', { post: item })} />}
        ListEmptyComponent={<Notice icon="bookmark" title="Încă nu ai salvat nimic" text="Atinge semnul de carte dintr-un articol și îl găsești aici, și fără internet." />} />
    </View>
  );
}
