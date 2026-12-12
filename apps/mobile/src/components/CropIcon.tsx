import { PESTICIDE_CROP_EMOJI, type PesticideCropGroup } from '@savran/shared';
import { StyleSheet } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { Text } from '@/components/Text';

/**
 * Bitki düğmesindeki küçük renkli simge (Ramazan'ın isteği, 2026-12-12; TASARIM'daki "emoji yok"
 * kuralının bilinçli istisnası, yalnız İlaç Bilgisi bitki düğmeleri ve bombus kutusu).
 * Kabak için standart emoji yok: küçük yeşil kabak çizimi.
 */
export function CropIcon({ crop, size = 20 }: { crop: PesticideCropGroup; size?: number }) {
  const emoji = PESTICIDE_CROP_EMOJI[crop];
  if (emoji) {
    return (
      <Text style={[s.emoji, { fontSize: size, lineHeight: size + 4 }]} accessible={false}>
        {emoji}
      </Text>
    );
  }
  return <ZucchiniIcon size={size} />;
}

export function ZucchiniIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Ellipse cx={12} cy={13} rx={10} ry={5.2} fill="#3F8F3A" transform="rotate(-35 12 13)" />
      <Path d="M6 17.5 C9 15 14 11 18.5 8" stroke="#A7D48B" strokeWidth={1.6} strokeLinecap="round" fill="none" />
      <Path d="M18.4 6.2 L21 3.5" stroke="#6B4F2A" strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

const s = StyleSheet.create({ emoji: { includeFontPadding: false } });
