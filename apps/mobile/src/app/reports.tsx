import { tr } from '@savran/i18n';
import {
  buildReport,
  buildReportText,
  daysBetween,
  formatDateTr,
  formatNumberTr,
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  istanbulToday,
  reportRange,
  type Report,
  type ReportData,
  type ReportField,
  type ReportPeriod,
  type ReportPlan,
} from '@savran/shared';
import { getDealerReport } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BackHandler, FlatList, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Chip, Chips } from '@/components/Chip';
import { DatePick } from '@/components/DatePick';
import { Notice } from '@/components/form';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { BigButton, Body, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { useLatest } from '@/lib/latest';
import { getSupabase } from '@/lib/supabase';
import { openWhatsApp } from '@/lib/whatsapp';

const t = tr.reports;

/** Açık ayrıntı listesi; product/crop/person sıra numarasıyla değil adıyla tutulur (veri yenilenince kaymasın). */
type Detail =
  | { kind: 'visits' | 'unvisited' | 'written' | 'sent' | 'cancelled' | 'products' }
  | { kind: 'person'; id: string | null }
  | { kind: 'product'; name: string }
  | { kind: 'crop'; crop: string | null };
type DetailRow = { key: string; title: string; line: string; meta?: string; onPress?: () => void };

/**
 * Diğer → Raporlar (Ramazan, 2026-12-15; KARARLAR 76): tarih + kişi seçilir, sade sayılar; her satır dokununca
 * ayrıntı listesi. Sahip ve bütün çalışanlar görür. Grafik ve toplam gübre miktarı yok.
 */
export default function ReportsScreen() {
  const { session, membership } = useMyDealer();
  const dealerId = membership?.dealerId;
  const today = istanbulToday();
  const [period, setPeriod] = useState<ReportPeriod>('week');
  const [range, setRange] = useState<[string, string]>([today, today]);
  const [person, setPerson] = useState<string | null>(null);
  const [stack, setStack] = useState<Detail[]>([]);
  const detail = stack.at(-1);

  const [from, to] = period === 'range' ? range : reportRange(period, today);
  const valid = from <= to && daysBetween(from, to) <= 366;

  const { data, failed } = useReportData(dealerId, from, to, valid);
  useBackStack(stack.length, () => setStack((x) => x.slice(0, -1)));

  const report = useMemo(() => (data && valid ? buildReport(data, person) : null), [data, person, valid]);

  if (session === undefined || membership === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (!membership) return <Redirect href="/dealer-pending" />;

  const personName = (id: string | null) =>
    (id ? data?.people.find((p) => p.id === id)?.name : null) ?? tr.plan.deletedUser;
  const periodText = from === to ? formatDateTr(from) : `${formatDateTr(from)} – ${formatDateTr(to)}`;
  const push = (d: Detail) => setStack((s) => [...s, d]);

  if (detail && report)
    return (
      <DetailList
        dealerName={membership.dealerName}
        periodText={person ? `${periodText} · ${personName(person)}` : periodText}
        detail={detail}
        report={report}
        personName={personName}
        personSelected={person}
        onBack={() => setStack((s) => s.slice(0, -1))}
        onOpen={push}
      />
    );

  const share = () => {
    if (!report) return;
    void openWhatsApp(
      buildReportText(
        report,
        {
          dealerName: membership.dealerName,
          period: periodText,
          person: person ? personName(person) : null,
        },
        t,
        (n) => formatNumberTr(n),
      ),
    );
  };
  // Kişi seçimi: aktif çalışanlar + bu tarihlerde kaydı olan eskiler. Tek kişilik bayide gösterilmez.
  const people = (data?.people ?? []).filter(
    (p) =>
      p.active ||
      data!.visits.some((v) => v.by === p.id) ||
      data!.plans.some((x) => x.by === p.id || x.cancelledBy === p.id),
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={membership.dealerName}
        title={t.title}
        subtitle={periodText}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/dealer/plans'))}
      />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 14, paddingBottom: 48 }}>
        <Chips>
          {(['today', 'week', 'month', 'range'] as const).map((p) => (
            <Chip key={p} label={t.periods[p]} on={period === p} onPress={() => setPeriod(p)} />
          ))}
        </Chips>
        {period === 'range' ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <DateButton label={t.from} value={range[0]} max={today} onPick={(d) => setRange([d, range[1]])} />
            <DateButton label={t.to} value={range[1]} max={today} onPick={(d) => setRange([range[0], d])} />
          </View>
        ) : null}
        {people.length > 1 ? (
          <Chips>
            <Chip label={t.everyone} on={person === null} onPress={() => setPerson(null)} />
            {people.map((p) => (
              <Chip key={p.id} label={p.name ?? '—'} on={person === p.id} onPress={() => setPerson(p.id)} />
            ))}
          </Chips>
        ) : null}
        {!valid ? <Notice kind="error">{t.rangeInvalid}</Notice> : null}
        {failed ? <Notice kind="error">{t.failed}</Notice> : null}
        {!report && valid && !failed ? <Body>{tr.common.loading}</Body> : null}
        {report ? (
          <>
            <Card title={t.visits}>
              <Line
                label={t.visitedFarmers}
                n={report.visitedFarmers}
                onPress={() => push({ kind: 'visits' })}
              />
              <Line
                label={t.visitedFields}
                n={report.visitedFields}
                onPress={() => push({ kind: 'visits' })}
              />
              <Line
                label={t.unvisited}
                n={report.unvisited.length}
                onPress={() => push({ kind: 'unvisited' })}
              />
            </Card>
            <Card title={t.plans}>
              <Line label={t.written} n={report.written.length} onPress={() => push({ kind: 'written' })} />
              <Line label={t.sent} n={report.sent.length} onPress={() => push({ kind: 'sent' })} />
              <Line
                label={t.cancelled}
                n={report.cancelled.length}
                onPress={() => push({ kind: 'cancelled' })}
              />
            </Card>
            {person === null && report.byPerson.length > 0 ? (
              <Card title={t.byPerson}>
                {report.byPerson.map((p) => (
                  <Line
                    key={p.id ?? 'silinmis'}
                    label={personName(p.id)}
                    value={t.planCount(p.plans.length)}
                    onPress={() => push({ kind: 'person', id: p.id })}
                  />
                ))}
              </Card>
            ) : null}
            {report.products.length > 0 ? (
              <Card title={t.products}>
                {report.products.slice(0, 5).map((p) => (
                  <Line
                    key={p.name}
                    label={p.name}
                    value={t.inPlans(p.plans.length)}
                    onPress={() => push({ kind: 'product', name: p.name })}
                  />
                ))}
                {report.products.length > 5 ? (
                  <Line
                    label={t.showAll(report.products.length)}
                    value=""
                    onPress={() => push({ kind: 'products' })}
                  />
                ) : null}
              </Card>
            ) : null}
            {report.crops.length > 0 ? (
              <Card title={t.crops} hint={person ? t.cropsHint : undefined}>
                {report.crops.map((c) => (
                  <Line
                    key={c.crop ?? '-'}
                    label={c.crop ?? t.noCrop}
                    value={t.cropLine(c.fields.length, formatNumberTr(c.area))}
                    onPress={() => push({ kind: 'crop', crop: c.crop })}
                  />
                ))}
              </Card>
            ) : null}
            <BigButton title={t.share} onPress={share} />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

/** Seçilen aralığın raporu; ekrana her dönüşte yenilenir. Yeni aralık gelene kadar eski sayılar gösterilmez. */
function useReportData(dealerId: string | undefined, from: string, to: string, valid: boolean) {
  const [loaded, setLoaded] = useState<{ key: string; data: ReportData | null } | null>(null);
  const key = `${dealerId}:${from}:${to}`;
  const latest = useLatest();
  const load = useCallback(() => {
    if (!dealerId || !valid) return;
    latest(getDealerReport(getSupabase(), dealerId, from, to))
      .then((data) => setLoaded({ key, data }))
      .catch(() => setLoaded({ key, data: null }));
  }, [dealerId, from, to, valid, key, latest]);
  useFocusEffect(load);
  const current = loaded?.key === key ? loaded : null;
  return { data: current?.data ?? null, failed: current !== null && current.data === null };
}

/** Telefonun geri tuşu: ayrıntıdan rapora döner, rapordan çıkar. */
function useBackStack(depth: number, pop: () => void) {
  const focused = useIsFocused();
  useEffect(() => {
    if (Platform.OS === 'web' || !focused || depth === 0) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      pop();
      return true;
    });
    return () => sub.remove();
  });
}

function DetailList({
  dealerName,
  periodText,
  detail,
  report,
  personName,
  personSelected,
  onBack,
  onOpen,
}: {
  dealerName: string;
  periodText: string;
  detail: Detail;
  report: Report;
  personName: (id: string | null) => string;
  personSelected: string | null;
  onBack: () => void;
  onOpen: (d: Detail) => void;
}) {
  const openField = (id: string) => router.push({ pathname: '/fields/[id]', params: { id } });
  const planRow = (p: ReportPlan): DetailRow => ({
    key: p.id,
    title: p.farmer ?? t.guest,
    line: [p.field ?? (p.guest ? t.guest : null), formatTrDateOfTimestamp(p.at)].filter(Boolean).join(' · '),
    meta: tr.plan.writtenBy(personName(p.by)),
    onPress: () => router.push({ pathname: '/plans/[id]', params: { id: p.id } }),
  });
  const fieldRow = (f: ReportField): DetailRow => ({
    key: f.id,
    title: f.farmer,
    line: [f.name, f.crop, f.area ? tr.whatsapp.area(formatNumberTr(f.area)) : null]
      .filter(Boolean)
      .join(' · '),
    meta: f.lastVisit ? t.lastVisit(formatTrDateOfTimestamp(f.lastVisit)) : t.never,
    onPress: () => openField(f.id),
  });

  let title = '';
  let hint: string | null = null;
  let rows: DetailRow[] = [];
  switch (detail.kind) {
    case 'visits':
      title = t.visits;
      rows = report.visits.map((v, i) => ({
        key: `${v.field.id}-${i}`,
        title: v.field.farmer,
        line: `${v.field.name} · ${formatTrDateOfTimestamp(v.at)} ${formatTrTimeOfTimestamp(v.at)}`,
        meta: tr.visits.by(personName(v.by)),
        onPress: () => openField(v.field.id),
      }));
      break;
    case 'unvisited':
      title = t.unvisited;
      hint = personSelected ? t.unvisitedHint(personName(personSelected)) : null;
      rows = report.unvisited.map(fieldRow);
      break;
    case 'written':
    case 'sent':
    case 'cancelled':
      title = t.plansTitle(t[detail.kind]);
      rows = report[detail.kind].map(planRow);
      break;
    case 'person':
      title = personName(detail.id);
      rows = (report.byPerson.find((p) => p.id === detail.id)?.plans ?? []).map(planRow);
      break;
    case 'products':
      title = t.products;
      rows = report.products.map((p) => ({
        key: p.name,
        title: p.name,
        line: t.inPlans(p.plans.length),
        onPress: () => onOpen({ kind: 'product', name: p.name }),
      }));
      break;
    case 'product':
      title = detail.name;
      rows = (report.products.find((p) => p.name === detail.name)?.plans ?? []).map(planRow);
      break;
    case 'crop':
      title = detail.crop ?? t.noCrop;
      rows = (report.crops.find((c) => c.crop === detail.crop)?.fields ?? []).map(fieldRow);
      break;
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={dealerName} title={title} subtitle={periodText} onBack={onBack} />
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        ListHeaderComponent={hint ? <Notice kind="info">{hint}</Notice> : undefined}
        ListEmptyComponent={<Body>{t.none}</Body>}
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 10, paddingBottom: 48 }}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={[item.title, item.line, item.meta].filter(Boolean).join(', ')}
            onPress={item.onPress}
            style={({ pressed }) => [s.row, pressed && { opacity: 0.8 }]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.rowTitle}>{item.title}</Text>
              <Text style={s.rowLine}>{item.line}</Text>
              {item.meta ? <Text style={s.rowMeta}>{item.meta}</Text> : null}
            </View>
            <Icon name="chevron" size={22} color={colors.textSecondary} />
          </Pressable>
        )}
      />
    </View>
  );
}

function DateButton({
  label,
  value,
  max,
  onPick,
}: {
  label: string;
  value: string;
  max: string;
  onPick: (d: string) => void;
}) {
  return (
    <View style={{ flex: 1 }}>
      <DatePick value={value} max={max} onPick={onPick}>
        {(open) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${formatDateTr(value)}`}
            onPress={open}
            style={({ pressed }) => [s.date, pressed && { opacity: 0.8 }]}
          >
            <Text style={s.rowMeta}>{label}</Text>
            <Text style={s.rowTitle}>{formatDateTr(value)}</Text>
          </Pressable>
        )}
      </DatePick>
    </View>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      <Text style={s.cardTitle} accessibilityRole="header">
        {title}
      </Text>
      {hint ? <Text style={s.rowMeta}>{hint}</Text> : null}
      {children}
    </View>
  );
}

function Line({
  label,
  n,
  value,
  onPress,
}: {
  label: string;
  n?: number;
  value?: string;
  onPress: () => void;
}) {
  const shown = value ?? String(n ?? 0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={shown ? `${label}: ${shown}` : label}
      onPress={onPress}
      style={({ pressed }) => [s.line, pressed && { opacity: 0.7 }]}
    >
      <Text style={s.lineLabel}>{label}</Text>
      <Text style={n === undefined ? s.lineValue : s.lineNumber}>{shown}</Text>
      <Icon name="chevron" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
  },
  cardTitle: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.navy, marginBottom: 4 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 54,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  lineLabel: { flex: 1, fontFamily, fontSize: 17, fontWeight: '600', color: colors.text },
  lineNumber: { fontFamily, fontSize: 24, fontWeight: '800', color: colors.navy },
  lineValue: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.navy },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 76,
    padding: 14,
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
  },
  rowTitle: { fontFamily, fontSize: 18, fontWeight: '800', color: colors.text },
  rowLine: { fontFamily, fontSize: 16, color: colors.text },
  rowMeta: { fontFamily, fontSize: 15, color: colors.textSecondary },
  date: {
    minHeight: 64,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: sizes.radius,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
});
