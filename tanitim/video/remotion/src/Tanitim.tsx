// Savran Arazi Takip tanıtımı: gerçek uygulama ekranları telefon çerçevesinde, kelime kelime altyazı, sesle eşlenmiş sahneler.
import React from 'react';
import {AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import {loadFont} from '@remotion/fonts';

for (const [w, f] of [
  ['500', 'Inter-Medium.otf'],
  ['600', 'Inter-SemiBold.otf'],
  ['700', 'Inter-Bold.otf'],
  ['800', 'Inter-ExtraBold.otf'],
  ['900', 'Inter-Black.otf'],
] as const) {
  loadFont({family: 'Inter', url: staticFile(f), weight: w});
}

const FONT = 'Inter, sans-serif';
// Instagram hikâyesi güvenli alanı: üstte ~250, altta ~280 px arayüz payı
const UST_Y = 250;
const BASLIK_Y = 350;
const TEL_H = 1100;
const ALTYAZI_Y = 1470;
const NAVY = '#0B2A5B';
const MAVI = '#1E63D6';
const yumusak = Easing.bezier(0.16, 1, 0.3, 1);
const ac = (frame: number, bas: number, sure = 12) =>
  interpolate(frame, [bas, bas + sure], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: yumusak});

type Kelime = {w: string; s: number; e: number; c: number};
type Bildirim = {baslik: string; metin: string};
type Sahne = {ekran: string; baslik: string; odak?: [number, number]; bas: number; bildirim?: Bildirim};
type Ayar = {sahneler: Sahne[]; sure: number; kapak: {baslik: string; ekran: string}};
export type TanitimProps = {ayar?: Ayar; kel?: Kelime[]};

const Zemin: React.FC = () => {
  const frame = useCurrentFrame();
  const n = 0.5 + 0.12 * Math.sin(frame / 45);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 90% 8%, rgba(80,160,255,${n}) 0%, rgba(80,160,255,0) 45%), linear-gradient(180deg, #EEF5FF 0%, #CFE2FF 100%)`,
      }}
    />
  );
};

const Ust: React.FC = () => (
  <div style={{position: 'absolute', left: 80, top: UST_Y, display: 'flex', alignItems: 'center', gap: 18, fontFamily: FONT}}>
    <Img src={staticFile('logo.png')} style={{width: 84, height: 84, borderRadius: 20}} />
    <div>
      <div style={{fontWeight: 800, fontSize: 34, color: NAVY}}>Savran Arazi Takip</div>
      <div style={{fontWeight: 500, fontSize: 24, color: '#46597A'}}>Gübreleme Planlaması</div>
    </div>
  </div>
);

// Telefon: ekran görüntüsü (1170x2532) çerçevede; odak [y oranı, büyütme] ile yavaşça yakınlaşır
const Telefon: React.FC<{ekran: string; odak?: [number, number]; frame: number; sure: number; top: number; children?: React.ReactNode}> = ({ekran, odak, frame, sure, top, children}) => {
  const h = TEL_H;
  const w = Math.round((h * 1170) / 2532);
  const [oy, buyuk] = odak ?? [0.4, 1.06];
  const z = interpolate(frame, [8, Math.max(30, sure - 10)], [1, buyuk], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  return (
    <div
      style={{
        position: 'absolute',
        left: (1080 - w - 36) / 2,
        top,
        width: w + 36,
        height: h + 36,
        borderRadius: 70,
        background: '#101828',
        boxShadow: '0 40px 80px rgba(11,42,91,0.35)',
        padding: 18,
      }}
    >
      <div style={{width: w, height: h, borderRadius: 54, overflow: 'hidden', background: '#fff', position: 'relative'}}>
        {children ?? <Img src={staticFile(`ekran/${ekran}.png`)} style={{width: w, height: h, transform: `scale(${z})`, transformOrigin: `50% ${oy * 100}%`}} />}
      </div>
    </div>
  );
};

// Çiftçinin telefonu: kilit ekranı ve üstten kayan push bildirimi (metin uygulamanın gerçek bildirim metni)
const KilitEkrani: React.FC<{b: Bildirim; frame: number}> = ({b, frame}) => {
  const {fps} = useVideoConfig();
  const g = spring({frame: frame - 14, fps, config: {damping: 14, stiffness: 120}});
  const titre = frame >= 14 && frame < 30 ? Math.sin(frame * 2.2) * 4 : 0;
  return (
    <AbsoluteFill style={{background: 'linear-gradient(170deg, #1F4D3A 0%, #2E7D5B 45%, #9CC9A8 100%)', fontFamily: FONT, alignItems: 'center', translate: `${titre}px 0px`}}>
      <div style={{marginTop: 120, color: 'rgba(255,255,255,0.9)', fontWeight: 500, fontSize: 24}}>11 Aralık Cuma</div>
      <div style={{color: '#fff', fontWeight: 700, fontSize: 112, letterSpacing: -2, lineHeight: 1.05}}>09:47</div>
      <div
        style={{
          position: 'absolute',
          top: 330,
          left: 22,
          right: 22,
          borderRadius: 30,
          padding: '20px 22px',
          background: 'rgba(255,255,255,0.93)',
          boxShadow: '0 18px 40px rgba(0,0,0,0.28)',
          translate: `0px ${(1 - g) * -260}px`,
          opacity: interpolate(g, [0, 0.4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
          <Img src={staticFile('logo.png')} style={{width: 44, height: 44, borderRadius: 11}} />
          <div style={{flex: 1, fontWeight: 600, fontSize: 21, color: '#5B6475', letterSpacing: 0.3}}>SAVRAN ARAZİ TAKİP</div>
          <div style={{fontWeight: 500, fontSize: 20, color: '#7A8394'}}>şimdi</div>
        </div>
        <div style={{marginTop: 12, fontWeight: 800, fontSize: 28, color: '#101828'}}>{b.baslik}</div>
        <div style={{marginTop: 4, fontWeight: 500, fontSize: 26, color: '#232B3A', lineHeight: 1.3}}>{b.metin}</div>
      </div>
    </AbsoluteFill>
  );
};

const SahneGorunum: React.FC<{s: Sahne; sure: number; gecis: boolean}> = ({s, sure, gecis}) => {
  const frame = useCurrentFrame();
  const giris = gecis ? ac(frame, 0, 12) : 1;
  const cikis = gecis ? interpolate(frame, [sure - 6, sure], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
  const bt = ac(frame, gecis ? 3 : 0, 12);
  return (
    <AbsoluteFill style={{opacity: Math.min(giris, cikis)}}>
      <div
        style={{
          position: 'absolute',
          left: 80,
          top: BASLIK_Y,
          width: 920,
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 62,
          lineHeight: 1.12,
          letterSpacing: -1.2,
          color: NAVY,
          opacity: bt,
          translate: `0px ${(1 - bt) * 24}px`,
        }}
      >
        {s.baslik}
      </div>
      <div style={{translate: `0px ${(1 - giris) * 60}px`}}>
        <Telefon ekran={s.ekran} odak={s.odak} frame={frame} sure={sure} top={s.baslik.length > 26 ? 530 : 460}>
          {s.bildirim ? <KilitEkrani b={s.bildirim} frame={frame} /> : undefined}
        </Telefon>
      </div>
    </AbsoluteFill>
  );
};

type Grup = {k: Kelime[]; s: number; e: number};
const grupla = (kel: Kelime[]): Grup[] => {
  const g: Grup[] = [];
  let cur: Kelime[] = [];
  for (const k of kel) {
    cur.push(k);
    const son = /[,?:!;]$/.test(k.w) || (/\.$/.test(k.w) && !/^\d+\.$/.test(k.w));
    if (son || cur.length >= 4) {
      g.push({k: cur, s: cur[0].s, e: cur[cur.length - 1].e});
      cur = [];
    }
  }
  if (cur.length) g.push({k: cur, s: cur[0].s, e: cur[cur.length - 1].e});
  return g;
};

const Altyazi: React.FC<{kel: Kelime[]}> = ({kel}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const gruplar = React.useMemo(() => grupla(kel), [kel]);
  const t = frame / fps;
  const idx = gruplar.findIndex((g, i) => t >= g.s - 0.05 && t < (gruplar[i + 1]?.s ?? g.e + 0.6) - 0.05);
  if (idx < 0) return null;
  const g = gruplar[idx];
  const giris = interpolate(t, [g.s - 0.05, g.s + 0.12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: yumusak});
  return (
    <div style={{position: 'absolute', left: 80, width: 920, top: ALTYAZI_Y, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div
        style={{
          background: 'rgba(11,26,52,0.92)',
          borderRadius: 26,
          padding: '16px 28px',
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 50,
          lineHeight: 1.15,
          textAlign: 'center',
          scale: interpolate(giris, [0, 1], [0.92, 1]),
          opacity: giris,
        }}
      >
        {g.k.map((k, i) => {
          const aktif = t >= k.s - 0.03;
          return (
            <span key={i} style={{color: aktif ? '#8CC4FF' : '#FFFFFF', opacity: aktif ? 1 : 0.75, whiteSpace: 'nowrap'}}>
              {k.w}
              {i < g.k.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const Kapanis: React.FC = () => {
  const frame = useCurrentFrame();
  const a = ac(frame, 0, 14);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily: FONT, opacity: a}}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', translate: `0px ${(1 - a) * 40 - 120}px`}}>
        <Img src={staticFile('logo.png')} style={{width: 260, height: 260, borderRadius: 58, boxShadow: '0 24px 60px rgba(11,42,91,0.25)'}} />
        <div style={{fontWeight: 900, fontSize: 76, color: NAVY, marginTop: 20, letterSpacing: -1.5}}>Savran Arazi Takip</div>
        <div style={{fontWeight: 700, fontSize: 40, color: MAVI, marginTop: 14}}>Gübreleme Planlaması</div>
        <div style={{fontWeight: 500, fontSize: 32, color: '#46597A', marginTop: 26, textAlign: 'center', lineHeight: 1.35}}>
          Bayi ve çiftçi için
          <br />
          sera ziyaretinden gübreleme planına
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Tanitim: React.FC<TanitimProps> = ({ayar, kel}) => {
  const {fps} = useVideoConfig();
  const sonKonusma = kel![kel!.length - 1].e;
  const kapanisBas = Math.round((sonKonusma + 0.4) * fps);
  return (
    <AbsoluteFill>
      <Zemin />
      <Sequence durationInFrames={kapanisBas} name="Üst bilgi">
        <Ust />
      </Sequence>
      {ayar!.sahneler.map((s, i) => {
        const bas = Math.round(s.bas * fps);
        const son = i + 1 < ayar!.sahneler.length ? Math.round(ayar!.sahneler[i + 1].bas * fps) : kapanisBas;
        return (
          <Sequence key={i} name={`${i + 1}. ${s.ekran}`} from={bas} durationInFrames={son - bas}>
            <SahneGorunum s={s} sure={son - bas} gecis={i > 0} />
          </Sequence>
        );
      })}
      <Sequence from={kapanisBas} name="Kapanış">
        <Kapanis />
      </Sequence>
      <Altyazi kel={kel!} />
      <Sequence from={0} durationInFrames={1} name="Kapak karesi">
        <Kapak ayar={ayar} kel={kel} />
      </Sequence>
      <Audio src={staticFile('ses.wav')} />
    </AbsoluteFill>
  );
};

// Kapak: ilk kare ve küçük resim (altyazısız)
export const Kapak: React.FC<TanitimProps> = ({ayar}) => (
  <AbsoluteFill>
    <Zemin />
    <Ust />
    <div style={{position: 'absolute', left: 80, top: BASLIK_Y, width: 920, fontFamily: FONT, fontWeight: 900, fontSize: 76, lineHeight: 1.08, letterSpacing: -1.6, color: NAVY}}>
      {ayar!.kapak.baslik}
    </div>
    <Telefon ekran={ayar!.kapak.ekran} odak={[0.4, 1]} frame={0} sure={60} top={570} />
  </AbsoluteFill>
);
