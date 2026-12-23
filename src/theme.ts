import { useColorScheme } from 'react-native';
import { useStore } from './store';

const brand = { lime: '#6CCD00', onLime: '#10150F', ink: '#101512', inkSurface: '#1B221D', onInk: '#F0F4EE', onInkMuted: '#A3B0A5' };

export const light = {
  ...brand, bg: '#F2F5F0', surface: '#FFFFFF', border: '#DCE3D9', input: '#7C897E',
  text: '#141A16', muted: '#56635A', accent: '#356E00', tint: '#E3F2D0', danger: '#B3261E',
};
export type Theme = typeof light;
export const dark: Theme = {
  ...brand, bg: '#0C100D', surface: '#171D19', border: '#2A332D', input: '#74827A',
  text: '#EEF3EC', muted: '#A3B0A5', accent: '#8FE02E', tint: '#24331A', danger: '#FFB4AB',
};
/** Alegerea din Setări; „auto” urmează telefonul. */
export function useScheme(): 'light' | 'dark' {
  const phone = useColorScheme();
  const { look } = useStore();
  return look === 'light' || look === 'dark' ? look : phone === 'dark' ? 'dark' : 'light';
}
export const useTheme = (): Theme => (useScheme() === 'dark' ? dark : light);

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 40 };
export const radius = { s: 6, m: 12, full: 999 };
export const font = { r: 'Rubik_400Regular', m: 'Rubik_500Medium', b: 'Rubik_700Bold' };
/** [mărime, înălțimea rândului, greutate] */
export const type = {
  display: [28, 33, font.b], title: [21, 27, font.b], heading: [17, 23, font.b], body: [16, 25, font.r],
  label: [15, 20, font.m], small: [13, 18, font.r], smallStrong: [13, 18, font.m],
} as const;
