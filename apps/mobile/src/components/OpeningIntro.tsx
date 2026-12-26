import { tr } from '@savran/i18n';
import { formatNumberTr, productLabel } from '@savran/shared';
import { colors, stageColor } from '@savran/theme';
import { useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import logo from '../../assets/logo-sade.png';

/**
 * İlk açılıştaki kısa tanıtım (Ramazan, 2026-12-26; KARARLAR 119): Plan · Çiftçi · Ziyaret. Örnek ekran resim değil,
 * çizimdir: her dilde kendi yazısıyla görünür ve otomatik güncellemeyle gider (assets değişirse güncelleme yayınlanmaz).
 */
export function OpeningIntro() {
  const t = tr.roleSelect.intro;
  const [index, setIndex] = useState(0);
  const tab = t.tabs[index]!;
  return (
    <View style={styles.box}>
      <View style={styles.brand}>
        <View style={styles.logoBox}>
          <Image source={logo} style={styles.logo} accessibilityIgnoresInvertColors />
        </View>
        <Text style={styles.name}>{tr.appName}</Text>
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {tab.title}
      </Text>
      <Text style={styles.text}>{tab.text}</Text>
      <View style={styles.tabs} accessibilityRole="tablist">
        {t.tabs.map((x, i) => (
          <Pressable
            key={x.tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: i === index }}
            aria-selected={i === index}
            onPress={() => setIndex(i)}
            style={[styles.tab, i === index && styles.tabOn]}
          >
            <Text style={styles.tabText} numberOfLines={1} adjustsFontSizeToFit>
              {x.tab}
            </Text>
          </Pressable>
        ))}
      </View>
      {/* Örnek ekran: kalan yere sığdığı kadar görünür; küçük ekranda ve büyük yazıda yerini düğmelere bırakır. */}
      <View
        style={styles.previewSpace}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={styles.preview}>
          {index === 0 ? <PlanSample /> : index === 1 ? <FarmerSample /> : <VisitSample />}
        </View>
      </View>
    </View>
  );
}

function Stage({ no, rows }: { no: number; rows: [string, string][] }) {
  return (
    <View style={[styles.stage, { borderLeftColor: stageColor(no) }]}>
      <Text style={[styles.stageTitle, { color: stageColor(no) }]}>{tr.plan.stage(no)}</Text>
      {rows.map(([name, amount]) => (
        <View key={name} style={styles.row}>
          <Text style={styles.product} numberOfLines={1}>
            {productLabel(name)}
          </Text>
          <Text style={styles.amount}>{amount}</Text>
        </View>
      ))}
    </View>
  );
}

const Card = ({ children }: { children: ReactNode }) => <View style={styles.card}>{children}</View>;

function PlanSample() {
  return (
    <Card>
      <Stage
        no={1}
        rows={[
          ['18-18-18', '2 KG'],
          ['Humik asit', '1 L'],
        ]}
      />
      <Stage no={2} rows={[['16-8-24', `${formatNumberTr(2.5)} KG`]]} />
      <Stage no={3} rows={[['Potasyum nitrat', `${formatNumberTr(1.5)} KG`]]} />
    </Card>
  );
}

function FarmerSample() {
  const t = tr.roleSelect.intro;
  return (
    <>
      <View style={styles.arrived}>
        <Text style={styles.arrivedText}>{t.arrived}</Text>
      </View>
      <Card>
        <Text style={styles.field}>{t.field}</Text>
        <Stage
          no={1}
          rows={[
            ['18-18-18', '2 KG'],
            ['Humik asit', '1 L'],
          ]}
        />
        <Stage no={2} rows={[['16-8-24', `${formatNumberTr(2.5)} KG`]]} />
      </Card>
    </>
  );
}

const VISITS = [
  { days: null, bg: '#111827', fg: '#FFFFFF' },
  { days: 30, bg: '#C9281C', fg: '#FFFFFF' },
  { days: 8, bg: '#F2C12E', fg: '#0B1B2B' },
] as const;

function VisitSample() {
  const t = tr.roleSelect.intro;
  return (
    <>
      {VISITS.map((v, i) => (
        <View key={v.bg} style={styles.visit}>
          <View style={[styles.visitDays, { backgroundColor: v.bg }]}>
            <Text style={[styles.visitNo, { color: v.fg }]} numberOfLines={1} adjustsFontSizeToFit>
              {v.days ?? t.never}
            </Text>
            {v.days ? <Text style={[styles.visitUnit, { color: v.fg }]}>{t.days}</Text> : null}
          </View>
          <View style={styles.visitInfo}>
            <Text style={styles.product} numberOfLines={1}>
              {t.farmers[i]}
            </Text>
            <Text style={styles.crop} numberOfLines={1}>
              {t.crops[i]}
            </Text>
          </View>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  box: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: { backgroundColor: colors.white, borderRadius: 10, padding: 4 },
  logo: { width: 32, height: 32 },
  name: { flex: 1, color: colors.white, fontSize: 17, fontWeight: '700' },
  title: { marginTop: 16, color: colors.white, fontSize: 27, lineHeight: 33, fontWeight: '800' },
  text: { marginTop: 8, minHeight: 44, color: '#C9D8E6', fontSize: 16, lineHeight: 22 },
  tabs: { flexDirection: 'row', gap: 6, marginTop: 10 },
  tab: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#3A5470',
  },
  tabOn: { borderBottomColor: colors.lightBlue },
  tabText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  previewSpace: { flexGrow: 1, flexBasis: 0, minHeight: 16, overflow: 'hidden' },
  preview: {
    position: 'absolute',
    top: 16,
    left: 14,
    right: 14,
    padding: 14,
    paddingBottom: 40,
    minHeight: '100%',
    gap: 10,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: colors.page,
  },
  card: { gap: 12, padding: 14, borderRadius: 14, backgroundColor: colors.card },
  stage: { borderLeftWidth: 4, paddingLeft: 12, gap: 4 },
  stageTitle: { fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  product: { flexShrink: 1, color: colors.text, fontSize: 16, fontWeight: '700' },
  amount: { color: colors.text, fontSize: 21, fontWeight: '800' },
  field: { color: colors.text, fontSize: 18, fontWeight: '800' },
  arrived: { padding: 14, borderRadius: 14, backgroundColor: colors.navy },
  arrivedText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  visit: { flexDirection: 'row', overflow: 'hidden', borderRadius: 14, backgroundColor: colors.card },
  visitDays: { width: 78, minHeight: 64, alignItems: 'center', justifyContent: 'center', padding: 6 },
  visitNo: { fontSize: 22, fontWeight: '800' },
  visitUnit: { fontSize: 13, fontWeight: '700' },
  visitInfo: { flex: 1, justifyContent: 'center', paddingHorizontal: 14 },
  crop: { color: colors.textSecondary, fontSize: 15 },
});
