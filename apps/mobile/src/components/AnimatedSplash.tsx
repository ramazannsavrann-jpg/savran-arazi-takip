import { tr } from '@savran/i18n';
import { colors, fontFamily } from '@savran/theme';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, View } from 'react-native';
import plantImg from '../../assets/splash/plant.png';
import rootsImg from '../../assets/splash/roots.png';
import soilImg from '../../assets/splash/soil.png';

/**
 * Hareketli açılış (Ramazan'ın onayladığı örnek, 2026-12-12): beyaz zemin; mevcut logo parçalara ayrılır.
 * Tohum düşer → toprak çizgisi ortadan açılır → devre kökleri aşağı uzar, uçlar açık mavi ışır →
 * gövde yükselir, iki yaprak açılır → "Savran Arazi Takip" yazısı. ~2 sn; uygulama arkada yüklenir.
 * Hareket azaltma açıksa gösterilmez. Video değil, uygulama içi animasyon.
 */
const SRC = 1024; // logo kaynağı (px)
const SIZE = 230; // ekranda logo genişliği
const k = SIZE / SRC;

const PLANT = { y0: 40, y1: 560, img: plantImg };
const SOIL = { y0: 535, y1: 640, img: soilImg };
const ROOTS = { y0: 588, y1: 905, img: rootsImg };
/** Kök uçlarının (devre halkalarının) merkezleri, kaynak px. */
const TIPS: [number, number][] = [
  [245, 688],
  [308, 752],
  [368, 812],
  [408, 856],
  [488, 800],
  [565, 868],
  [628, 826],
  [656, 750],
  [716, 688],
];

export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const seed = useState(() => new Animated.Value(0))[0];
  const soil = useState(() => new Animated.Value(0))[0];
  const roots = useState(() => new Animated.Value(0))[0];
  const glow = useState(() => new Animated.Value(0))[0];
  const plant = useState(() => new Animated.Value(0))[0];
  const title = useState(() => new Animated.Value(0))[0];
  const fade = useState(() => new Animated.Value(1))[0];
  const [skip, setSkip] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (!alive) return;
        if (reduce) {
          setSkip(true);
          onDone();
          return;
        }
        const t = (v: Animated.Value, duration: number, easing = Easing.out(Easing.cubic)) =>
          Animated.timing(v, { toValue: 1, duration, easing, useNativeDriver: false });
        Animated.sequence([
          t(seed, 300, Easing.in(Easing.quad)),
          t(soil, 250),
          Animated.parallel([t(roots, 450), Animated.sequence([Animated.delay(250), t(glow, 300)])]),
          t(plant, 450),
          t(title, 250),
          Animated.delay(250),
          Animated.timing(fade, { toValue: 0, duration: 250, useNativeDriver: false }),
        ]).start(() => alive && onDone());
      })
      .catch(() => onDone());
    return () => {
      alive = false;
    };
  }, [seed, soil, roots, glow, plant, title, fade, onDone]);

  if (skip) return null;

  const box = (r: { y0: number; y1: number }) => ({ top: r.y0 * k, height: (r.y1 - r.y0) * k });
  const soilBox = box(SOIL);
  const rootsBox = box(ROOTS);
  const plantBox = box(PLANT);
  const soilY = 560 * k;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.wrap, { opacity: fade }]} pointerEvents="none">
      <View style={{ width: SIZE, height: 920 * k }} accessible accessibilityLabel={tr.appName}>
        {/* Toprak: ortadan iki yana açılır */}
        <Animated.View
          style={[
            s.clip,
            {
              top: soilBox.top,
              height: soilBox.height,
              left: soil.interpolate({ inputRange: [0, 1], outputRange: [SIZE / 2, 0] }),
              width: soil.interpolate({ inputRange: [0, 1], outputRange: [0, SIZE] }),
            },
          ]}
        >
          <Animated.Image
            source={SOIL.img}
            style={{
              position: 'absolute',
              width: SIZE,
              height: soilBox.height,
              left: soil.interpolate({ inputRange: [0, 1], outputRange: [-SIZE / 2, 0] }),
            }}
          />
        </Animated.View>
        {/* Kökler: yukarıdan aşağı uzar */}
        <Animated.View
          style={[
            s.clip,
            {
              top: rootsBox.top,
              left: 0,
              width: SIZE,
              height: roots.interpolate({ inputRange: [0, 1], outputRange: [0, rootsBox.height] }),
            },
          ]}
        >
          <Image source={ROOTS.img} style={{ width: SIZE, height: rootsBox.height }} />
        </Animated.View>
        {/* Kök uçları açık mavi ışır */}
        {TIPS.map(([x, y]) => (
          <Animated.View
            key={`${x}-${y}`}
            style={[
              s.tip,
              {
                left: x * k - 7,
                top: y * k - 7,
                opacity: glow.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 0.55] }),
                transform: [
                  { scale: glow.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.4, 1.4, 1] }) },
                ],
              },
            ]}
          />
        ))}
        {/* Gövde ve yapraklar: topraktan yukarı yükselir */}
        <Animated.View
          style={[
            s.clip,
            {
              left: 0,
              width: SIZE,
              top: plant.interpolate({
                inputRange: [0, 1],
                outputRange: [plantBox.top + plantBox.height, plantBox.top],
              }),
              height: plant.interpolate({ inputRange: [0, 1], outputRange: [0, plantBox.height] }),
            },
          ]}
        >
          <Animated.Image
            source={PLANT.img}
            style={{
              position: 'absolute',
              width: SIZE,
              height: plantBox.height,
              bottom: 0,
            }}
          />
        </Animated.View>
        {/* Tohum: yukarıdan toprağa düşer, toprak açılınca kaybolur */}
        <Animated.View
          style={[
            s.seed,
            {
              left: SIZE / 2 - 6,
              top: seed.interpolate({ inputRange: [0, 1], outputRange: [0, soilY - 10] }),
              opacity: soil.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
            },
          ]}
        />
      </View>
      <Animated.Text
        style={[
          s.title,
          {
            opacity: title,
            transform: [{ translateY: title.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
          },
        ]}
      >
        {tr.appName}
      </Animated.Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    elevation: 1000,
  },
  clip: { position: 'absolute', overflow: 'hidden' },
  tip: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#45B6E8',
    shadowColor: '#45B6E8',
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  seed: { position: 'absolute', width: 12, height: 16, borderRadius: 8, backgroundColor: '#102A43' },
  title: { fontFamily, fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 18 },
});
