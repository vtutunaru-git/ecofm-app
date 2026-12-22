import { Rubik_400Regular } from '@expo-google-fonts/rubik/400Regular';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import Feather from '@expo/vector-icons/Feather';
import { BottomTabBar, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MiniPlayer } from './src/MiniPlayer';
import { navRef, Stack as S } from './src/nav';
import { listen } from './src/notify';
import { PlayerProvider, usePlayer } from './src/player/PlayerContext';
import Article from './src/screens/Article';
import Home from './src/screens/Home';
import { Alarm, Frequencies, More } from './src/screens/More';
import { News, Saved, Search, Videos } from './src/screens/News';
import Player from './src/screens/Player';
import { Podcast, Podcasts } from './src/screens/Podcasts';
import Program from './src/screens/Program';
import { font, useTheme } from './src/theme';
import { Icon, IconName } from './src/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});
const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<S>();
const TABS: [string, string, IconName, React.ComponentType<any>][] = [
  ['Acasa', 'Acasă', 'home', Home], ['Stiri', 'Știri', 'file-text', News], ['Podcasturi', 'Podcast', 'mic', Podcasts],
  ['Program', 'Program', 'calendar', Program], ['MaiMult', 'Mai mult', 'menu', More],
];

function Tabs() {
  const { bottom } = useSafeAreaInsets();
  const t = useTheme();
  return (
    <Tab.Navigator tabBar={(p) => <><MiniPlayer /><BottomTabBar {...p} /></>}
      screenOptions={{ headerShown: false, tabBarActiveTintColor: t.accent, tabBarInactiveTintColor: t.muted, tabBarLabelStyle: { fontFamily: font.m, fontSize: 12, lineHeight: 16 }, tabBarStyle: { height: 58 + bottom, paddingTop: 4, backgroundColor: t.surface, borderTopWidth: 0, elevation: 0 }, tabBarLabelPosition: 'below-icon' }}>
      {TABS.map(([name, title, icon, C]) => <Tab.Screen key={name} name={name} component={C} options={{ title, tabBarIcon: ({ color }) => <Icon name={icon} color={color} /> }} />)}
    </Tab.Navigator>
  );
}

function Shell() {
  const t = useTheme();
  const scheme = useColorScheme();
  const { playLive } = usePlayer();
  const play = useRef(playLive);
  play.current = playLive;
  const [nav, setNav] = useState(false);
  const [route, setRoute] = useState('Acasa');
  useEffect(() => {
    if (!nav) return;
    return listen({ live: () => { play.current(); navRef.navigate('Player'); }, post: (id) => navRef.navigate('Article', { id }) });
  }, [nav]);
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const inkTop = route === 'Acasa' || route === 'Player';
  return (
    <NavigationContainer ref={navRef} onReady={() => setNav(true)} onStateChange={() => setRoute(navRef.getCurrentRoute()?.name ?? '')} documentTitle={{ formatter: () => 'EcoFM' }}
      theme={{ ...base, colors: { ...base.colors, background: t.bg, card: t.surface, primary: t.accent, text: t.text, border: t.border } }}>
      <StatusBar style={inkTop || scheme === 'dark' ? 'light' : 'dark'} />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Article" component={Article} getId={({ params }) => String(params?.post?.id ?? params?.id)} />
        <Stack.Screen name="Podcast" component={Podcast} />
        <Stack.Screen name="Videos" component={Videos} />
        <Stack.Screen name="Search" component={Search} />
        <Stack.Screen name="Saved" component={Saved} />
        <Stack.Screen name="Alarm" component={Alarm} />
        <Stack.Screen name="Frequencies" component={Frequencies} />
        <Stack.Screen name="Player" component={Player} options={{ animation: 'slide_from_bottom' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [ok, err] = useFonts({ Rubik_400Regular, Rubik_500Medium, Rubik_700Bold, ...Feather.font });
  useEffect(() => {
    if (ok || err) SplashScreen.hideAsync().catch(() => {});
  }, [ok, err]);
  if (!ok && !err) return null;
  return <SafeAreaProvider><PlayerProvider><Shell /></PlayerProvider></SafeAreaProvider>;
}
