import { createNavigationContainerRef, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { Post } from './lib/api';

export type Stack = {
  Tabs: undefined;
  Article: { post?: Post; id?: number };
  Podcast: { id: string };
  Videos: { id: number; name: string };
  Player: undefined;
  Alarm: undefined;
  Saved: undefined;
  Search: undefined;
  Frequencies: undefined;
};
export const navRef = createNavigationContainerRef<Stack>();
export const useNav = () => useNavigation<NativeStackNavigationProp<Stack>>();
