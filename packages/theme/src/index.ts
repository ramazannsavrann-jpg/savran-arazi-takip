/**
 * Seçilen tasarım (docs/TASARIM.md): B'nin lacivert üst bandı + C'nin mavi sulama şeritleri.
 * Renk ve ölçüler yalnız buradan alınır.
 */
export const colors = {
  navy: '#102A43',
  blue: '#1769D2',
  lightBlue: '#45B6E8',
  page: '#EAF2F8',
  card: '#FFFFFF',
  text: '#0B1B2B',
  textSecondary: '#334E68',
  bandMuted: '#9FB3C8',
  white: '#FFFFFF',
} as const;

export const darkColors = {
  ...colors,
  page: '#12161B',
  card: '#1C232B',
  text: '#FFFFFF',
  textSecondary: '#C7D3DF',
} as const;

export type ColorPalette = { [K in keyof typeof colors]: string };

export const fontFamily = 'Inter';

/** Yazı ölçüleri: [boyut, kalınlık]. En küçük gövde yazısı 16. */
export const typography = {
  pageTitle: { fontSize: 30, fontWeight: '800' },
  stageTitle: { fontSize: 20, fontWeight: '800' },
  productName: { fontSize: 19, fontWeight: '700' },
  amount: { fontSize: 30, fontWeight: '800' },
  body: { fontSize: 16, fontWeight: '400' },
  secondary: { fontSize: 16, fontWeight: '400' },
  bandLabel: { fontSize: 14, fontWeight: '700', letterSpacing: 1.2 },
  tabLabel: { fontSize: 13, fontWeight: '700' },
  button: { fontSize: 20, fontWeight: '800' },
} as const;

export const sizes = {
  buttonHeight: 62,
  radius: 14,
  cardBorder: 2,
  bandDivider: 3,
  minTouch: 48,
  screenPadding: 20,
} as const;
