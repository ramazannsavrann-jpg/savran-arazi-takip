import { tr } from '@savran/i18n';
import {
  buildWhatsAppText,
  formatAreaNumber,
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  planFarmerLabel,
  planStatus,
} from '@savran/shared';
import {
  cancelPlan,
  getFarmerLink,
  getPlanDetail,
  recordWhatsAppShare,
  sendPlanToFarmer,
  type PlanDetail,
} from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Notice, TextLink } from '@/components/form';
import { CropBox } from '@/components/CropImage';
import { MultiStageAlert, PlanEnd, PlanTimeline, statusText } from '@/components/PlanView';
import { BigButton, TopBand } from '@/components/ui';
import { useAuth, useMyDealer } from '@/lib/auth';
import { useLatest } from '@/lib/latest';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';
import { openWhatsApp } from '@/lib/whatsapp';
import { ConfirmDialog, Toast } from '@/components/Overlay';

/**
 * Plan detayı (bayi ve çiftçi). Bayi: Çiftçiye gönder, Düzenle (gönderilmişse yeni sürüm), Planı iptal et,
 * eski sürümler. Çiftçi: yalnız gönderilmiş sürümleri görür (RLS), değiştiremez.
 * Başka cihazdaki değişiklik (gönderim, yeni sürüm, iptal) yenilemeden gelir.
 */
export default function PlanDetailScreen() {
  const { id, v, saved } = useLocalSearchParams<{ id: string; v?: string; saved?: string }>();
  const { role } = useAuth();
  const insets = useSafeAreaInsets();
  const { session, membership } = useMyDealer();
  const versionNo = v ? Number(v) : undefined;
  const [plan, setPlan] = useState<PlanDetail | null | undefined>(undefined);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(
    saved ? { kind: 'info', text: tr.plan.saved } : null,
  );
  // Düzenlemeden dönünce de "kaydedildi" bildirimi çıksın.
  const [seenSaved, setSeenSaved] = useState(saved);
  if (saved !== seenSaved) {
    setSeenSaved(saved);
    if (saved) setMessage({ kind: 'info', text: tr.plan.saved });
  }
  const [busy, setBusy] = useState<'send' | 'share' | 'cancel' | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  // Çiftçi uygulamaya bağlı mı? Bağlı değilse "Çiftçiye gönder" yerine bağlantı kodu yönlendirmesi
  // (bağlı olmayana "gönderildi" deniyordu — müşteri gözüyle inceleme, 2026-12-15; KARARLAR 74).
  const [linked, setLinked] = useState<boolean | undefined>(undefined);
  const farmerIdForLink = plan?.farmerId ?? null;
  useEffect(() => {
    if (!farmerIdForLink || role !== 'dealer') return;
    getFarmerLink(getSupabase(), farmerIdForLink)
      .then((l) => setLinked(!!l))
      .catch(() => setLinked(true));
  }, [farmerIdForLink, role]);
  const hideToast = useCallback(() => setMessage((m) => (m?.kind === 'info' ? null : m)), []);

  const latest = useLatest();
  const load = useCallback(() => {
    latest(getPlanDetail(getSupabase(), id, versionNo))
      .then(setPlan)
      .catch(() => setMessage({ kind: 'error', text: tr.plan.errors.network }));
  }, [id, versionNo, latest]);
  useFocusEffect(load);
  const tables = useMemo(
    () => [
      { table: 'fertilization_plans', filter: `id=eq.${id}` },
      { table: 'plan_versions', filter: `plan_id=eq.${id}` },
    ],
    [id],
  );
  useLiveTables(id ? `plan-${id}` : undefined, tables, load);

  if (session === null) return <Redirect href="/" />;
  const goBack = () =>
    router.canGoBack()
      ? router.back()
      : router.replace(role === 'dealer' ? '/dealer/plans' : '/farmer/plans');
  // Yüklenirken / hata olunca boş beyaz ekran kalmasın (Ramazan, 2026-12-09: bildirimden açılan plan boş kaldı).
  if (session === undefined || !plan) {
    const failed = message?.kind === 'error';
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <TopBand onBack={goBack} title={tr.plan.title} />
        <View style={{ padding: sizes.screenPadding, gap: 16 }}>
          {plan === null ? (
            <Notice kind="error">{tr.plan.notFound}</Notice>
          ) : failed ? (
            <>
              <Notice kind="error">{message.text}</Notice>
              <BigButton
                title={tr.common.tryAgain}
                onPress={() => {
                  setMessage(null);
                  load();
                }}
              />
            </>
          ) : (
            <View style={{ alignItems: 'center', gap: 12, paddingTop: 40 }}>
              <ActivityIndicator size="large" color={colors.blue} />
              <Text style={s.meta}>{tr.common.loading}</Text>
            </View>
          )}
        </View>
      </View>
    );
  }

  const asDealer = role === 'dealer' && membership?.dealerId === plan.dealerId;
  const shown = plan.version;
  const newest = plan.versions[0]!;
  const isLatest = shown.id === newest.id;
  const active = plan.status === 'active';
  const lastSent = plan.versions.find((x) => x.lockedAt !== null);

  const send = async () => {
    setMessage(null);
    setBusy('send');
    const r = await sendPlanToFarmer(getSupabase(), {
      dealerId: plan.dealerId,
      planId: plan.id,
      versionId: shown.id,
    });
    setBusy(null);
    if (!r.ok) return setMessage({ kind: 'error', text: tr.plan.errors[r.error] });
    setMessage({ kind: 'info', text: tr.plan.sentDone });
    load();
  };
  /**
   * WhatsApp ile Paylaş: önce kayıt (sürüm kilitlenir; iptal/eski sürüm sunucuda reddedilir), sonra
   * WhatsApp açılır. Kayıt başarısızsa WhatsApp açılmaz — paylaşılmamış plan "paylaşıldı" görünmesin.
   */
  const share = async () => {
    setMessage(null);
    setBusy('share');
    const r = await recordWhatsAppShare(getSupabase(), {
      dealerId: plan.dealerId,
      planId: plan.id,
      versionId: shown.id,
    });
    if (!r.ok) {
      setBusy(null);
      return setMessage({ kind: 'error', text: tr.plan.errors[r.error] });
    }
    const text = buildWhatsAppText(
      {
        farmerName: plan.farmerName ?? '',
        fieldName: plan.fieldName,
        crop: plan.crop,
        areaDecare: plan.areaDecare,
        dealerName: plan.dealerName,
        versionNo: shown.versionNo,
        note: shown.note,
        stages: plan.stages,
      },
      tr.whatsapp,
      tr.plan.stage,
    );
    const outcome = await openWhatsApp(text);
    setBusy(null);
    setMessage(
      outcome === 'whatsapp'
        ? { kind: 'info', text: tr.plan.shareDone }
        : outcome === 'system'
          ? { kind: 'info', text: tr.plan.shareSystemDone }
          : { kind: 'error', text: tr.plan.shareNoWhatsApp },
    );
    load();
  };
  const cancel = async () => {
    setMessage(null);
    setBusy('cancel');
    const r = await cancelPlan(getSupabase(), plan.id);
    setBusy(null);
    setConfirmCancel(false);
    if (!r.ok) return setMessage({ kind: 'error', text: tr.plan.errors[r.error] });
    setMessage({ kind: 'info', text: tr.plan.cancelledDone });
    load();
  };
  const openVersion = (n: number | null) => router.setParams({ v: n === null ? '' : String(n), saved: '' });

  const edit = () => router.push({ pathname: '/plans/[id]/edit', params: { id: plan.id } });
  // Plan henüz uygulamadan gönderilmediyse alttaki sabit ikinci düğme "Çiftçiye gönder" olur; unutulmasın.
  const canSend = !shown.sentAt && !!plan.farmerId && linked === true;
  const status = active ? statusText(shown) : tr.plan.status.cancelled;
  const facts = [
    { label: tr.plan.date, value: formatTrDateOfTimestamp(shown.createdAt) },
    ...(plan.areaDecare
      ? [{ label: tr.plan.area, value: tr.fields.areaShort(formatAreaNumber(plan.areaDecare)) }]
      : []),
    ...(asDealer ? [{ label: tr.plan.statusLabel, value: status }] : []),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace(asDealer ? '/dealer/plans' : '/farmer/plans')
        }
        label={asDealer ? tr.plan.title : (plan.dealerName ?? tr.plan.title)}
        title={
          asDealer
            ? planFarmerLabel(plan, tr.plan.guest.label) || tr.plan.title
            : (plan.fieldName ?? tr.plan.title)
        }
        subtitle={[asDealer ? plan.fieldName : null, plan.crop].filter(Boolean).join(' · ')}
        right={<CropBox crop={plan.crop} size={46} style={{ width: 64, height: 64, borderRadius: 16 }} />}
        facts={facts}
      />
      <ScrollView contentContainerStyle={{ padding: sizes.screenPadding, gap: 16, paddingBottom: 48 }}>
        {message?.kind === 'error' ? <Notice kind="error">{message.text}</Notice> : null}
        {!active ? (
          <Notice kind="error">
            {tr.plan.cancelledNotice(formatTrDateOfTimestamp(plan.cancelledAt), null)}
          </Notice>
        ) : null}
        {!isLatest ? (
          <View style={{ gap: 4 }}>
            <Notice kind="info">
              {tr.plan.viewingOld(
                `${formatTrDateOfTimestamp(shown.lockedAt ?? shown.createdAt)} ${formatTrTimeOfTimestamp(shown.lockedAt ?? shown.createdAt)}`,
              )}
            </Notice>
            <TextLink title={tr.plan.showLatest} onPress={() => openVersion(null)} align="left" />
          </View>
        ) : null}
        {asDealer && active && isLatest && !shown.lockedAt ? (
          <Notice kind="info">{lastSent ? tr.plan.draftNewerNotice : tr.plan.draftNotice}</Notice>
        ) : null}
        {!asDealer && shown.versionNo > 1 && isLatest ? (
          <Text style={s.updated}>{tr.plan.mine.updated}</Text>
        ) : null}

        <MultiStageAlert count={plan.stages.length} />
        <View style={s.card}>
          <PlanTimeline stages={plan.stages} note={shown.note} />
        </View>
        {plan.stages.length > 1 ? <PlanEnd /> : null}

        {asDealer && active && isLatest ? (
          <>
            {!plan.farmerId ? <Notice kind="info">{tr.plan.guest.notice}</Notice> : null}
            {!shown.sentAt && plan.farmerId && linked === false ? (
              <>
                <Notice kind="info">{tr.plan.notLinkedNotice}</Notice>
                <BigButton
                  variant="secondary"
                  title={tr.plan.giveLinkCode}
                  hint={tr.plan.giveLinkCodeHint}
                  onPress={() => router.push({ pathname: '/farmers/[id]', params: { id: plan.farmerId! } })}
                />
              </>
            ) : null}
            {shown.lockedAt ? <Notice kind="info">{tr.plan.lockedNotice}</Notice> : null}
            {canSend ? <BigButton variant="secondary" title={tr.plan.edit} onPress={edit} /> : null}
            <TextLink title={tr.plan.cancelPlan} onPress={() => setConfirmCancel(true)} align="left" danger />
            <ConfirmDialog
              visible={confirmCancel}
              title={tr.plan.cancelPlan}
              text={tr.plan.cancelConfirm}
              confirm={tr.plan.cancelYes}
              cancel={tr.plan.cancelNo}
              busy={busy === 'cancel'}
              onConfirm={cancel}
              onCancel={() => setConfirmCancel(false)}
            />
          </>
        ) : null}

        {/* Ekrandaki sürümün gübreleriyle yeni plan; bu plan değişmez (ISTEKLER 40). İptal edilende yok. */}
        {asDealer && active ? (
          <BigButton
            variant="secondary"
            title={tr.plan.copy}
            hint={tr.plan.copyHint}
            onPress={() =>
              router.push({
                pathname: '/plans/new',
                params: {
                  ...(plan.fieldId ? { fieldId: plan.fieldId } : { guest: '1' }),
                  copy: plan.id,
                  copyV: String(shown.versionNo),
                },
              })
            }
          />
        ) : null}

        {asDealer || plan.versions.length > 1 ? (
          <View style={s.card}>
            <Text style={s.heading}>{tr.plan.versions}</Text>
            {plan.versions.map((ver) => (
              <Pressable
                key={ver.id}
                accessibilityRole="button"
                accessibilityState={{ selected: ver.id === shown.id }}
                onPress={() => openVersion(ver.id === newest.id ? null : ver.versionNo)}
                style={({ pressed }) => [s.versionRow, pressed && { opacity: 0.7 }]}
              >
                <Text style={[s.body, ver.id === shown.id && { fontWeight: '800' }]}>
                  {tr.plan.versionLine(
                    formatTrDateOfTimestamp(ver.lockedAt ?? ver.createdAt),
                    formatTrTimeOfTimestamp(ver.lockedAt ?? ver.createdAt),
                    asDealer ? tr.plan.status[planStatus(ver)] : tr.plan.status.sent,
                  )}
                </Text>
                {asDealer ? (
                  <Text style={s.meta}>{tr.plan.writtenBy(ver.authorName ?? tr.plan.deletedUser)}</Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>
      {asDealer && active && isLatest ? (
        <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <BigButton
            title={tr.plan.shareWhatsApp}
            onPress={share}
            busy={busy === 'share'}
            disabled={busy !== null}
            style={s.barMain}
          />
          {canSend ? (
            <BigButton
              variant="secondary"
              title={tr.plan.sendToFarmer}
              onPress={send}
              busy={busy === 'send'}
              disabled={busy !== null}
              style={s.barSide}
            />
          ) : (
            <BigButton variant="secondary" title={tr.plan.edit} onPress={edit} style={s.barSide} />
          )}
        </View>
      ) : null}
      <Toast text={message?.kind === 'info' ? message.text : null} onHide={hideToast} />
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 8,
  },
  bar: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  // Yazı büyükse düğmeler alt alta iner.
  barMain: { flexGrow: 1, flexBasis: 224, paddingHorizontal: 10 },
  barSide: { flexGrow: 1, flexBasis: 100, paddingHorizontal: 10 },
  heading: { fontFamily, fontSize: 19, fontWeight: '800', color: colors.text },
  body: { fontFamily, fontSize: 18, color: colors.text, lineHeight: 26 },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
  updated: { fontFamily, fontSize: 18, fontWeight: '800', color: colors.blue },
  versionRow: { minHeight: sizes.minTouch, justifyContent: 'center', paddingVertical: 6 },
});
