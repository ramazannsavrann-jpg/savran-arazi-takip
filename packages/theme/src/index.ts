/**
 * Yeni tasarım (KARARLAR 56, 2026-12-09): sade ve aydınlık — açık zemin, beyaz yüzey + ince gölge, lacivert yazı,
 * tek vurgu mavi. Renk ve ölçüler yalnız buradan alınır.
 */
export const colors = {
  navy: '#102A43',
  blue: '#1769D2',
  /** Seçili sekme / hafif mavi zemin. */
  blueSoft: '#E8F1FD',
  lightBlue: '#45B6E8',
  page: '#F4F6F9',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#5B6B7D',
  bandMuted: '#9FB3C8',
  white: '#FFFFFF',
  /** İnce kart çizgisi. */
  line: '#E5E9EF',
  /** Kutu / düğme kenarı (eski kalın lacivert çerçevenin yerine). */
  border: '#CBD5E1',
  /** Hafif gri yüzey (ikon kutusu, seçilmemiş bölmeli düğme). */
  muted: '#EEF2F6',
  /** Bilgi var / uygun: yeşil kutu (İlaç Bilgisi bombus satırı). */
  okBg: '#ECFDF3',
  okLine: '#A6E3BF',
  okText: '#05603A',
  warnBg: '#FFF4E5',
  warnLine: '#F3C38B',
  warnText: '#B54708',
  /** Yararlı böcek "Sıkılmaz": kırmızı hap (İlaç Bilgisi, biber). */
  noBg: '#FEF3F2',
  noLine: '#FDA29B',
  noText: '#B42318',
  /** Vazgeç / iptal düğmeleri: koyu kırmızı, kalın yazı (Ramazan, 2026-12-14). */
  danger: '#9A1B12',
  /** Çok sulama uyarısı: koyu turuncu zemin, beyaz yazı (Ramazan, 2026-12-09). */
  alert: '#C2410C',
} as const;

/** Giriş ekranındaki üç düğme: bayi mavi, çalışan mor, çiftçi yeşil (hepsinde beyaz yazı yüksek kontrastlı). */
export const entryColors = { dealer: '#1769D2', employee: '#6D3FC0', farmer: '#0E7A4F' } as const;

/**
 * Sulama şerit renkleri (Ramazan: her sulama ayrı renk, ayırt edilsin). Sırayla kullanılır, 6'dan sonra başa döner.
 * Hepsi beyaz yazıyla yüksek kontrastlı; turuncu uyarı rengiyle karışmasın diye turuncu yok.
 */
export const stageColors = ['#1769D2', '#0E7A4F', '#6D3FC0', '#0F6E7A', '#A3174B', '#5B4636'] as const;
export const stageColor = (stageNo: number) => stageColors[(Math.max(1, stageNo) - 1) % stageColors.length]!;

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
  pageTitle: { fontSize: 28, fontWeight: '800' },
  stageTitle: { fontSize: 20, fontWeight: '800' },
  productName: { fontSize: 19, fontWeight: '700' },
  amount: { fontSize: 30, fontWeight: '800' },
  body: { fontSize: 16, fontWeight: '400' },
  secondary: { fontSize: 16, fontWeight: '400' },
  bandLabel: { fontSize: 14, fontWeight: '600', letterSpacing: 0 },
  tabLabel: { fontSize: 13, fontWeight: '700' },
  button: { fontSize: 20, fontWeight: '800' },
} as const;

export const sizes = {
  buttonHeight: 56,
  radius: 16,
  radiusLg: 20,
  cardBorder: 1.5,
  bandDivider: 3,
  minTouch: 48,
  screenPadding: 20,
} as const;

/** Kart gölgesi (Android elevation + iOS/web gölge). */
export const shadow = {
  shadowColor: '#0F172A',
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
} as const;
