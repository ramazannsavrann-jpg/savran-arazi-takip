import { cropKind, splitCrops, type CropKind } from '@savran/shared';
import { colors, fontFamily } from '@savran/theme';
import { useId, type ReactElement } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { Text } from '@/components/Text';

/** Ürün resimleri (tasarim-onerileri dalındaki SVG'ler). Hep ürün adıyla birlikte kullanılır; tek başına anlam taşımaz. */
const ART: Record<CropKind, (id: string) => ReactElement> = {
  tomato: (id) => (
    <>
      <Defs>
        <RadialGradient id={id} cx="0.34" cy="0.28" r="0.85">
          <Stop offset="0" stopColor="#FF8A66" />
          <Stop offset="0.42" stopColor="#E4402B" />
          <Stop offset="1" stopColor="#A81E17" />
        </RadialGradient>
      </Defs>
      <Circle cx="43" cy="33" r="14.5" fill="#B5281C" />
      <Path d="M43 19c2-5 1-8-2-11" stroke="#2E8240" strokeWidth="3" strokeLinecap="round" fill="none" />
      <G transform="translate(43 21) scale(.72)">
        <Path
          d="M0 0C-2-4-7-6-12-4c4 0 6 2 8 4-4 0-7 2-9 6 3-2 6-3 9-2-1 3-1 6 1 9 0-3 1-6 3-7 2 2 4 5 4 8 2-3 2-7 0-9 3-1 6 0 9 2-2-4-5-6-9-6 2-3 5-4 8-4-5-2-10-1-12 3z"
          fill="#2E8240"
        />
      </G>
      <Ellipse cx="25" cy="39" rx="19" ry="17.5" fill={`url(#${id})`} />
      <Path d="M25 23c0-6 3-10 8-13" stroke="#2E8240" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <G transform="translate(25 24)">
        <Path
          d="M0 0C-2-4-7-6-12-4c4 0 6 2 8 4-4 0-7 2-9 6 3-2 6-3 9-2-1 3-1 6 1 9 0-3 1-6 3-7 2 2 4 5 4 8 2-3 2-7 0-9 3-1 6 0 9 2-2-4-5-6-9-6 2-3 5-4 8-4-5-2-10-1-12 3z"
          fill="#2E8240"
        />
      </G>
      <Path
        d="M11 38c.5-4 2.5-7 5.5-8.5"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
  pepper: (id) => (
    <>
      <Defs>
        <LinearGradient id={id} x1="0.1" y1="0" x2="0.9" y2="1">
          <Stop offset="0" stopColor="#B9E35B" />
          <Stop offset="0.45" stopColor="#74B22A" />
          <Stop offset="1" stopColor="#3C7A1C" />
        </LinearGradient>
      </Defs>
      <Path
        d="M37 20c9-2 16 3 16 12 0 12-14 24-37 27-3 .4-4-3.2-1.2-4.4C27 49.5 30 43 27 36c-3-7 1-14 10-16z"
        fill={`url(#${id})`}
      />
      <Path d="M44 24c5 8-1 20-17 29 15-5 24-15 23-23-.4-3.5-3-6-6-6z" fill="#3C7A1C" fillOpacity=".45" />
      <Path
        d="M33 27c-1.5 2.5-1.5 5 0 8"
        stroke="#FFFFFF"
        strokeOpacity="0.6"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <Path d="M31 22c3-4 12-6 17-1-3 1-5 1-7 3-3-2-6-2-10-2z" fill="#2F6E22" />
      <Path d="M39 20c0-6 3-10 9-12" stroke="#2F6E22" strokeWidth="4.2" strokeLinecap="round" fill="none" />
    </>
  ),
  cucumber: (id) => (
    <>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5DB36B" />
          <Stop offset="0.45" stopColor="#2C7D45" />
          <Stop offset="1" stopColor="#14532D" />
        </LinearGradient>
      </Defs>
      <G transform="rotate(-38 32 32)">
        <Rect x="3" y="20" width="56" height="20" rx="10" fill={`url(#${id})`} />
        <Path
          d="M12 25.5h30M16 33h30"
          stroke="#A9DDB0"
          strokeOpacity="0.55"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray="9 5"
        />
        <Path d="M59 30h5" stroke="#86A93C" strokeWidth="4" strokeLinecap="round" />
      </G>
      <Circle cx="44" cy="46" r="13.5" fill="#1F6B3A" />
      <Circle cx="44" cy="46" r="11.3" fill="#DDF3C4" />
      <Circle cx="44" cy="46" r="7" fill="#B9E29A" />
      <G fill="#F7FCE9">
        <Ellipse cx="44" cy="41.5" rx="1.3" ry="2.4" />
        <Ellipse cx="44" cy="50.5" rx="1.3" ry="2.4" />
        <Ellipse cx="39.5" cy="46" rx="2.4" ry="1.3" />
        <Ellipse cx="48.5" cy="46" rx="2.4" ry="1.3" />
      </G>
    </>
  ),
  eggplant: (id) => (
    <>
      <Defs>
        <RadialGradient id={id} cx="0.32" cy="0.3" r="0.85">
          <Stop offset="0" stopColor="#A583DE" />
          <Stop offset="0.4" stopColor="#5E3799" />
          <Stop offset="1" stopColor="#331A5E" />
        </RadialGradient>
      </Defs>
      <Path
        d="M42 19c9 4 14 14 10 25-5 13-19 18-31 14C8 53.5 5 43 12 36c7-6 14-6 18-12 3-4.5 7-7 12-5z"
        fill={`url(#${id})`}
      />
      <Path
        d="M15 43c1-4 5-6 10-7.5"
        stroke="#FFFFFF"
        strokeOpacity="0.6"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />
      <Path d="M31 23c-1-8 5-14 13-13 8 .8 13 7 12 15-4-3-8-2.5-11 1-4-4-9-5-14-3z" fill="#3B8A4A" />
      <Path d="M47 12c0-4 2-7 6-8" stroke="#2B6B39" strokeWidth="4.2" strokeLinecap="round" fill="none" />
    </>
  ),
  zucchini: (id) => (
    <>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#D6EC9C" />
          <Stop offset="0.5" stopColor="#9CC655" />
          <Stop offset="1" stopColor="#668F2B" />
        </LinearGradient>
      </Defs>
      <G transform="rotate(-38 32 32)">
        <Path
          d="M14 19c12 0 24 2 38 6 4 1.2 6 3.5 6 7s-2 5.8-6 7c-14 4-26 6-38 6C6 45 1 40 1 32s5-13 13-13z"
          fill={`url(#${id})`}
        />
        <Path
          d="M12 25c11-1 22 .6 34 3.5"
          stroke="#F3FBDD"
          strokeOpacity="0.75"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <Path d="M57 32h6" stroke="#4F7A2C" strokeWidth="7" strokeLinecap="round" />
      </G>
    </>
  ),
  bean: (id) => (
    <>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#8FD36B" />
          <Stop offset="1" stopColor="#3B8A3A" />
        </LinearGradient>
      </Defs>
      <Path
        d="M9 50C11 30 24 13 46 9c3.2-.5 4.3 3 1.7 4.6C31 23 21 34 15 51c-1.6 3.5-6.4 2.5-6-1z"
        fill="#2F7D3B"
      />
      <Path
        d="M20 56c5-19 17-31 34-36 3-.8 4.3 2.7 1.8 4.4C43 33 34 43 26 57.5c-1.8 3.2-6.9 2.2-6-1.5z"
        fill={`url(#${id})`}
      />
      <G fill="#D7F2BE" fillOpacity=".85">
        <Circle cx="30" cy="46" r="2.6" />
        <Circle cx="37" cy="37.5" r="2.6" />
        <Circle cx="45.5" cy="30" r="2.6" />
      </G>
      <Path d="M47 9l5-4" stroke="#2F6E22" strokeWidth="3.4" strokeLinecap="round" />
    </>
  ),
  other: (id) => (
    <>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#6CC06A" />
          <Stop offset="1" stopColor="#1F6E3C" />
        </LinearGradient>
      </Defs>
      <Path d="M31 58c0-9 0-14 1-22" stroke="#1F6E3C" strokeWidth="4" strokeLinecap="round" fill="none" />
      <Path d="M31 41C16 41 8 32 7 18c14 0 23 7 24 23z" fill="#2E8240" />
      <Path d="M31 36C31 20 41 10 58 9c0 17-10 27-27 27z" fill={`url(#${id})`} />
      <Path
        d="M13 23c6 3 12 8 16 15M52 14c-8 4-15 11-19 19"
        stroke="#C9EBC0"
        strokeOpacity="0.7"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
};
const BG: Record<CropKind, string> = {
  tomato: '#FFDCD3',
  pepper: '#E9F5C9',
  cucumber: '#D3EEDA',
  eggplant: '#E6DAF6',
  zucchini: '#EEF5D3',
  bean: '#DDF3D6',
  other: '#D8EFDC',
};

export function CropArt({ kind, size }: { kind: CropKind; size: number }) {
  const id = `urun${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessible={false}>
      {ART[kind](id)}
    </Svg>
  );
}

/** Renkli zeminde ürün resmi; arazide birden çok ürün varsa ilkinin resmi ve "+1". */
export function CropBox({
  crop,
  size = 48,
  style,
}: {
  crop: string | null | undefined;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const crops = splitCrops(crop);
  const kind = cropKind(crops[0]);
  return (
    <View style={[s.box, { backgroundColor: BG[kind] }, style]}>
      <CropArt kind={kind} size={size} />
      {crops.length > 1 ? (
        <View style={[s.more, size < 40 && { right: -4, bottom: -6 }]}>
          <Text style={s.moreText}>+{crops.length - 1}</Text>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  more: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
    backgroundColor: colors.navy,
  },
  moreText: { fontFamily, fontSize: 13, fontWeight: '800', color: colors.white },
});
