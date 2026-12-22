import { tr } from '@savran/i18n';
import { HOME_COUNTRY, isValidPhone } from '@savran/shared';
import { applyForDealer, type DealerKind } from '@savran/supabase-client';
import { colors, fontFamily } from '@savran/theme';
import { Chip, Chips } from '@/components/Chip';
import { Text } from '@/components/Text';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { AccountPanel } from '@/components/AccountPanel';
import { CountryField } from '@/components/CountryField';
import { InvitationCards } from '@/components/InvitationCards';
import { FormScreen, Notice, TextField, TextLink } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useAuth, useMyDealer } from '@/lib/auth';
import { useLiveTable } from '@/lib/live';
import { useMyDealers } from '@/lib/dealers';
import { Icon } from '@/components/Icon';
import { useSwitchRole } from '@/components/RoleSwitch';
import { dealerErrorText } from '@/lib/messages';
import { deviceCountry } from '@/lib/device-region';
import { getSupabase } from '@/lib/supabase';

/**
 * Bayi rolü, onaylı bayi yok:
 *  - üyelik yoksa → bayi başvuru formu (+ çalışanlar için üye numarası bilgisi)
 *  - başvuru inceleniyorsa → bilgi ekranı; onaylanınca kendiliğinden bayi menüsüne geçer (canlı)
 */
export default function DealerPending() {
  const { profile } = useAuth();
  const { session, membership, reload } = useMyDealer();

  // Yönetici onaylayınca (Realtime) ekran kendiliğinden bayi menüsüne geçer.
  const dealerId = membership?.dealerId;
  useLiveTable(dealerId && `bayi-durum-${dealerId}`, 'dealers', `id=eq.${dealerId}`, reload);
  // Bayi sahibi bu kişiyi çalışan olarak ekleyince ekran kendiliğinden bayi menüsüne geçer
  // (önceden uygulamayı kapatıp açmak gerekiyordu — müşteri gibi uçtan uca kontrolde bulundu).
  const userId = session?.user.id;
  useLiveTable(
    userId && !dealerId ? `uyelik-${userId}` : undefined,
    'dealer_members',
    `user_id=eq.${userId}`,
    reload,
  );

  if (session === undefined || membership === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;
  if (membership && membership.dealerStatus !== 'pending' && membership.dealerStatus !== 'rejected') {
    return <Redirect href="/dealer/plans" />;
  }

  if (membership?.dealerStatus === 'pending') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <TopBand label={tr.appName} title={tr.dealerPending.reviewTitle} />
        <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
          <Notice kind="info">{tr.dealerPending.reviewBody(membership.dealerName)}</Notice>
          <BigButton title={tr.dealerPending.retry} onPress={reload} />
          <AccountPanel />
        </ScrollView>
      </View>
    );
  }

  return <NoDealerYet memberNo={profile?.memberNo} onApplied={reload} />;
}

/**
 * Bayi kaydı yok. Hesap bir bayiye çiftçi olarak bağlıysa form yerine önce "Siz çiftçi olarak kayıtlısınız"
 * sorulur (yanlışlıkla Bayi'ye basan çiftçi; Ramazan, 2026-12-19; KARARLAR 86). Hiç kaydı olmayan yeni hesap formu görür.
 */
/** Geri: giriş türü seçimine ("Hoş geldiniz") döner; oturum açık kalır. */
function useBackToEntry() {
  const { forgetRole } = useAuth();
  return async () => {
    await forgetRole();
    router.replace('/');
  };
}

function NoDealerYet({ memberNo, onApplied }: { memberNo?: string; onApplied: () => void }) {
  const dealers = useMyDealers();
  const [applyAnyway, setApplyAnyway] = useState(false);
  const switchRole = useSwitchRole();
  const { employee } = useAuth();
  const back = useBackToEntry();
  if (employee) {
    return (
      <FormScreen
        onBack={back}
        title={tr.dealerPending.employeeScreenTitle}
        subtitle={tr.dealerPending.employeeScreenBody}
      >
        <InvitationCards onAccepted={onApplied} />
        <EmployeeNumber memberNo={memberNo} />
        <AccountPanel />
      </FormScreen>
    );
  }
  if (dealers === null) return null;
  if (dealers.length > 0 && !applyAnyway) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <TopBand label={tr.appName} title={tr.roleSelect.noDealerTitle} onBack={back} />
        <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
          <Notice kind="info">{tr.roleSelect.noDealerBody}</Notice>
          <BigButton
            title={tr.roleSelect.toFarmerScreen}
            hint={tr.roleSelect.toFarmerScreenHint}
            icon={<Icon name="leaf" size={28} color={colors.white} />}
            chevron
            onPress={() => switchRole('farmer')}
          />
          <TextLink title={tr.roleSelect.applyAnyway} onPress={() => setApplyAnyway(true)} />
        </ScrollView>
      </View>
    );
  }
  return <ApplyForm memberNo={memberNo} onApplied={onApplied} />;
}

/** Başvuru formunun üstünde: yanlış gelen çiftçi için çıkış (KARARLAR 86). */
function FarmerExitBox() {
  const switchRole = useSwitchRole();
  return (
    <View
      style={{
        borderWidth: 2,
        borderColor: colors.blue,
        borderRadius: 14,
        backgroundColor: colors.card,
        padding: 14,
        gap: 10,
      }}
    >
      <Text style={{ fontFamily, fontSize: 18, fontWeight: '700', color: colors.text }}>
        {tr.roleSelect.areYouFarmer}
      </Text>
      <Text style={{ fontFamily, fontSize: 15, color: colors.textSecondary }}>
        {tr.roleSelect.applyFormFarmerNote}
      </Text>
      <BigButton
        title={tr.roleSelect.toFarmerScreen}
        icon={<Icon name="leaf" size={26} color={colors.white} />}
        chevron
        onPress={() => switchRole('farmer')}
      />
    </View>
  );
}

/** Başvuru formundaki seçim: Bayi · Zirai danışman · Bayide çalışanım (ISTEKLER 30; çalışan bayi açmaz). */
type ApplyKind = DealerKind | 'employee';

function ApplyForm({ memberNo, onApplied }: { memberNo?: string; onApplied: () => void }) {
  const back = useBackToEntry();
  const [kind, setKind] = useState<ApplyKind>('dealer');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  // Telefonun bölge ayarından önceden seçili gelir (GPS değil), değiştirilebilir (KARARLAR 89).
  const [country, setCountry] = useState(() => deviceCountry() ?? HOME_COUNTRY);
  const abroad = country !== HOME_COUNTRY;
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [errs, setErrs] = useState<{ name?: string; phone?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next = {
      name: name.trim().length >= 2 ? undefined : tr.dealer.validation.nameRequired,
      phone: isValidPhone(phone, country)
        ? undefined
        : abroad
          ? tr.dealer.validation.phoneInvalidAbroad
          : tr.dealer.validation.phoneInvalid,
    };
    setErrs(next);
    setError(null);
    if (next.name || next.phone || kind === 'employee') return;
    setBusy(true);
    const r = await applyForDealer(getSupabase(), {
      name,
      phone,
      city,
      district,
      kind: kind as DealerKind,
      country,
    });
    setBusy(false);
    if (!r.ok) return setError(dealerErrorText(r.error));
    onApplied();
  };

  return (
    <FormScreen onBack={back} title={tr.dealerPending.title} subtitle={tr.dealerPending.body}>
      <FarmerExitBox />
      <InvitationCards onAccepted={onApplied} />
      {error ? <Notice kind="error">{error}</Notice> : null}
      <Text style={{ fontFamily, fontSize: 17, fontWeight: '700', color: colors.text }}>
        {tr.dealer.kindQuestion}
      </Text>
      <Chips style={{ alignSelf: 'stretch' }}>
        {(['dealer', 'consultant', 'employee'] as const).map((k) => (
          <Chip
            key={k}
            label={k === 'employee' ? tr.dealerPending.employeeKind : tr.dealer.kinds[k]}
            on={kind === k}
            onPress={() => setKind(k)}
            style={{ flexBasis: '48%', flexGrow: 1 }}
          />
        ))}
      </Chips>
      {kind === 'employee' ? (
        <EmployeeNumber memberNo={memberNo} />
      ) : (
        <>
          {memberNo ? <Notice kind="info">{tr.dealerPending.employeeHint(memberNo)}</Notice> : null}
          <TextField
            label={kind === 'consultant' ? tr.dealer.consultantName : tr.dealer.name}
            value={name}
            onChangeText={setName}
            error={errs.name}
            autoCapitalize="words"
          />
          <CountryField value={country} onChange={setCountry} />
          <TextField
            label={kind === 'consultant' ? tr.dealer.consultantPhone : tr.dealer.phone}
            value={phone}
            onChangeText={setPhone}
            error={errs.phone}
            placeholder={abroad ? tr.dealer.phonePlaceholderAbroad : tr.dealer.phonePlaceholder}
            keyboardType="phone-pad"
            inputMode="tel"
            autoComplete="tel"
          />
          <TextField
            label={abroad ? tr.dealer.cityAbroad : tr.dealer.city}
            value={city}
            onChangeText={setCity}
            autoCapitalize="words"
          />
          <TextField
            label={abroad ? tr.dealer.districtAbroad : tr.dealer.district}
            value={district}
            onChangeText={setDistrict}
            autoCapitalize="words"
          />
          <BigButton title={tr.dealer.apply} onPress={submit} busy={busy} />
        </>
      )}
      <AccountPanel />
    </FormScreen>
  );
}

/**
 * "Bayide çalışanım" (ISTEKLER 30): bayi açılmaz. Üye numarası büyük gösterilir; bayi sahibi numarayı yazınca
 * yukarıdaki davet kartında "Onayla" çıkar (InvitationCards canlı). Önceden çalışanlar "Bayi" seçip boş bayi
 * açıyordu, sonra tek bayi kuralı yüzünden çalışan olarak eklenemiyordu.
 */
function EmployeeNumber({ memberNo }: { memberNo?: string }) {
  return (
    <View
      style={{
        borderWidth: 2,
        borderColor: colors.blue,
        borderRadius: 16,
        backgroundColor: colors.card,
        padding: 18,
        gap: 10,
        alignItems: 'center',
      }}
      accessible
      accessibilityLabel={`${tr.dealerPending.employeeTitle}: ${memberNo ?? ''}. ${tr.dealerPending.employeeGive}`}
    >
      <Text style={{ fontFamily, fontSize: 17, fontWeight: '700', color: colors.textSecondary }}>
        {tr.dealerPending.employeeTitle}
      </Text>
      <Text
        style={{ fontFamily, fontSize: 36, fontWeight: '800', color: colors.navy, letterSpacing: 2 }}
        selectable
      >
        {memberNo ?? '…'}
      </Text>
      <Text style={{ fontFamily, fontSize: 20, fontWeight: '800', color: colors.text, textAlign: 'center' }}>
        {tr.dealerPending.employeeGive}
      </Text>
      <Text style={{ fontFamily, fontSize: 16, color: colors.textSecondary, textAlign: 'center' }}>
        {tr.dealerPending.employeeNext}
      </Text>
      <Text style={{ fontFamily, fontSize: 16, color: colors.textSecondary, textAlign: 'center' }}>
        {tr.dealerPending.employeeNoBayi}
      </Text>
    </View>
  );
}
