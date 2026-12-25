import { tr } from '@savran/i18n';
import {
  formatMoney,
  formatNumberTr,
  formatTrDate,
  isSeasonActive,
  saleAmounts,
  seasonTotals,
} from '@savran/shared';
import { deleteSale, moveSale, type SaleRecord } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Notice } from '@/components/form';
import { OfflineNote } from '@/components/OfflineNote';
import { Icon } from '@/components/Icon';
import { Toast } from '@/components/Overlay';
import { Text } from '@/components/Text';
import { BigButton, TopBand } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { deviceCurrency } from '@/lib/device-region';
import { useOnline } from '@/lib/online';
import { localToday, useMySales } from '@/lib/sales';
import { getSupabase } from '@/lib/supabase';
import { goBack } from '@/lib/back';

/**
 * Ürün sezonu kartının içi (ISTEKLER 32): toplam miktar, ortalama fiyat, toplam komisyon, net; altında satış kayıtları
 * (en yeni üstte). Kayda dokununca: Düzenle / Sil / Başka karta taşı.
 */
export default function SeasonDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const { data, failed, reload } = useMySales();
  const online = useOnline();
  const [picked, setPicked] = useState<SaleRecord | null>(null);
  const [mode, setMode] = useState<'menu' | 'move' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  const season = data?.seasons.find((x) => x.id === id);
  if (data && !season) return <Redirect href="/sales" />;

  const sales = (data?.sales ?? []).filter((x) => x.seasonId === id);
  const totals = seasonTotals(sales);
  const money = (n: number) => formatMoney(n, season?.currency ?? deviceCurrency());
  const others = (data?.seasons ?? []).filter((x) => x.id !== id);
  const today = localToday();
  const close = () => {
    setPicked(null);
    setMode(null);
  };

  const doDelete = async () => {
    if (!picked) return;
    setBusy(true);
    const r = await deleteSale(getSupabase(), picked.id);
    setBusy(false);
    close();
    if (!r.ok) return setError(tr.sales.errors[r.error]);
    setToast(tr.sales.deleted);
    reload();
  };
  const doMove = async (target: string) => {
    if (!picked) return;
    setBusy(true);
    const r = await moveSale(getSupabase(), picked.id, target);
    setBusy(false);
    close();
    if (!r.ok) return setError(tr.sales.errors[r.error]);
    setToast(tr.sales.moved);
    reload();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        label={tr.sales.title}
        title={season?.name ?? ''}
        subtitle={
          season
            ? (isSeasonActive(season.endsOn, today) ? tr.sales.endsOn : tr.sales.ended)(
                formatTrDate(season.endsOn),
              )
            : undefined
        }
        onBack={goBack}
      />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 14, paddingBottom: 48 }}>
        {failed ? <Notice kind="error">{tr.sales.errors.network}</Notice> : null}
        {error ? <Notice kind="error">{error}</Notice> : null}
        {season ? (
          <>
            <View style={s.summary}>
              <Row
                label={tr.sales.totalQuantity}
                value={
                  totals.quantities.length
                    ? totals.quantities
                        .map((q) => tr.sales.quantityLine(formatNumberTr(q.quantity), tr.sales.units[q.unit]))
                        .join(' · ')
                    : '0'
                }
              />
              <Row
                label={tr.sales.averagePrice}
                value={
                  totals.quantities.length
                    ? totals.quantities
                        .map((q) => tr.sales.averageLine(money(q.averagePrice), tr.sales.units[q.unit]))
                        .join(' · ')
                    : '–'
                }
              />
              <Row label={tr.sales.totalCommission} value={money(totals.commission)} />
              <View style={s.netRow}>
                <Text style={s.netLabel}>{tr.sales.net}</Text>
                <Text style={s.netValue}>{money(totals.net)}</Text>
              </View>
            </View>
            <View style={{ gap: 6 }}>
              <BigButton
                title={tr.sales.addSale}
                disabled={!online}
                onPress={() => router.push({ pathname: '/sales/sale', params: { season: season.id } })}
              />
              <OfflineNote online={online} />
            </View>
            {sales.length === 0 ? <Text style={s.empty}>{tr.sales.seasonEmpty}</Text> : null}
            {sales.map((x) => {
              const a = saleAmounts(x);
              const unit = tr.sales.units[x.unit];
              return (
                <Pressable
                  key={x.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setError(null);
                    setPicked(x);
                    setMode('menu');
                  }}
                  style={({ pressed }) => [s.sale, pressed && { opacity: 0.8 }]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={s.saleDate}>{formatTrDate(x.soldOn)}</Text>
                    <Text style={s.saleLine}>
                      {tr.sales.saleLine(formatNumberTr(x.quantity), unit, money(x.unitPrice))}
                    </Text>
                    <Text style={s.saleMeta}>
                      {x.channel === 'direct'
                        ? tr.sales.directLine
                        : tr.sales.commissionLine(formatNumberTr(x.commissionPct), money(a.commission))}
                    </Text>
                  </View>
                  <Text style={s.saleNet}>{money(a.net)}</Text>
                </Pressable>
              );
            })}
            <BigButton
              variant="secondary"
              title={tr.sales.seasonEdit}
              disabled={!online}
              onPress={() => router.push({ pathname: '/sales/season', params: { id: season.id } })}
            />
          </>
        ) : null}
      </ScrollView>

      <Modal visible={mode !== null} transparent animationType="fade" onRequestClose={close}>
        <View style={s.dim}>
          <View style={s.dialog} accessibilityViewIsModal>
            <Text style={s.dialogTitle} accessibilityRole="header">
              {mode === 'delete'
                ? tr.sales.deleteTitle
                : mode === 'move'
                  ? tr.sales.moveTitle
                  : tr.sales.saleActions}
            </Text>
            <OfflineNote online={online} />
            {/* Silme onayı aynı pencerede: iPhone'da biri kapanırken ikinci pencere açılmayabiliyor. */}
            {mode === 'delete' ? (
              <>
                <Text style={s.empty}>{tr.sales.deleteText}</Text>
                <BigButton
                  title={tr.sales.delete}
                  onPress={doDelete}
                  busy={busy}
                  disabled={!online}
                  style={{ backgroundColor: '#B42318' }}
                />
              </>
            ) : mode === 'menu' ? (
              <>
                <BigButton
                  title={tr.sales.edit}
                  disabled={!online}
                  onPress={() => {
                    const p = picked;
                    close();
                    if (p) router.push({ pathname: '/sales/sale', params: { id: p.id } });
                  }}
                />
                {others.length > 0 ? (
                  <BigButton
                    variant="secondary"
                    title={tr.sales.move}
                    disabled={!online}
                    onPress={() => setMode('move')}
                  />
                ) : null}
                <BigButton
                  variant="secondary"
                  title={tr.sales.delete}
                  disabled={!online}
                  onPress={() => setMode('delete')}
                />
              </>
            ) : (
              others.map((o) => (
                <Pressable
                  key={o.id}
                  accessibilityRole="button"
                  disabled={busy || !online}
                  onPress={() => doMove(o.id)}
                  style={({ pressed }) => [s.moveRow, pressed && { opacity: 0.7 }]}
                >
                  <Text style={s.moveText}>{o.name}</Text>
                  <Icon name="chevron" size={22} color={colors.navy} />
                </Pressable>
              ))
            )}
            <BigButton variant="cancel" title={tr.common.cancel} onPress={close} disabled={busy} />
          </View>
        </View>
      </Modal>
      <Toast text={toast} onHide={() => setToast(null)} />
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={s.rowValue}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  summary: { backgroundColor: colors.card, ...shadow, borderRadius: sizes.radiusLg, padding: 18, gap: 10 },
  row: { gap: 2 },
  rowLabel: { fontFamily, fontSize: 16, color: colors.textSecondary },
  rowValue: { fontFamily, fontSize: 20, fontWeight: '700', color: colors.text },
  netRow: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 2 },
  netLabel: { fontFamily, fontSize: 17, fontWeight: '700', color: colors.textSecondary },
  netValue: { fontFamily, fontSize: 30, fontWeight: '800', color: colors.okText },
  empty: { fontFamily, fontSize: 17, color: colors.textSecondary, textAlign: 'center' },
  sale: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  saleDate: { fontFamily, fontSize: 16, fontWeight: '700', color: colors.textSecondary },
  saleLine: { fontFamily, fontSize: 19, fontWeight: '700', color: colors.text },
  saleMeta: { fontFamily, fontSize: 16, color: colors.textSecondary },
  saleNet: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.okText },
  dim: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'center',
    padding: sizes.screenPadding + 4,
  },
  dialog: { backgroundColor: colors.card, borderRadius: 24, padding: 22, gap: 12, maxHeight: '85%' },
  dialogTitle: { fontFamily, fontSize: 21, fontWeight: '800', color: colors.text },
  moveRow: {
    minHeight: 56,
    borderWidth: sizes.cardBorder,
    borderColor: colors.border,
    borderRadius: sizes.radius,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  moveText: { fontFamily, fontSize: 18, fontWeight: '700', color: colors.navy, flex: 1 },
});
