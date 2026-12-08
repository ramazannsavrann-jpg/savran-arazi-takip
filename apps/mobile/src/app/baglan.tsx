import { tr } from '@savran/i18n';
import { LINK_CODE_LENGTH, normalizeLinkCode } from '@savran/shared';
import { redeemLinkCode } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Notice, TextField, TextLink } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

/**
 * Çiftçi: "Bayi kodunu gir". Bayinin verdiği 4 rakamlı kodla hesap bayideki kayda bağlanır.
 * QR / bağlantıdan gelince kod hazır yazılı gelir (savranarazi://baglan?kod=4829).
 */
export default function LinkWithCode() {
  const { kod } = useLocalSearchParams<{ kod?: string }>();
  const { session } = useAuth();
  const [code, setCode] = useState(normalizeLinkCode(kod) ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const [linked, setLinked] = useState(false);

  if (session === undefined) return null;
  if (!session) return <Redirect href="/auth/sign-in" />;

  const submit = async () => {
    const c = normalizeLinkCode(code);
    if (!c) return setMessage({ kind: 'error', text: tr.link.errors.format });
    setMessage(null);
    setBusy(true);
    const r = await redeemLinkCode(getSupabase(), c);
    setBusy(false);
    if (!r.ok) return setMessage({ kind: 'error', text: tr.link.errors[r.error] });
    const dealer = r.dealerName ?? '';
    setLinked(true);
    setMessage({ kind: 'info', text: r.already ? tr.link.already(dealer) : tr.link.done(dealer) });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={tr.appName} title={tr.link.enterTitle} />
      <ScrollView
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 16, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
      >
        {message ? <Notice kind={message.kind}>{message.text}</Notice> : null}
        {linked ? (
          <BigButton title={tr.farmerTabs.plans} onPress={() => router.replace('/farmer/plans')} />
        ) : (
          <>
            <TextField
              label={tr.link.codeInput}
              hint={tr.link.enterHint}
              placeholder={tr.link.codePlaceholder}
              value={code}
              onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, LINK_CODE_LENGTH))}
              keyboardType="number-pad"
              maxLength={LINK_CODE_LENGTH}
              autoFocus={!kod}
              onSubmitEditing={submit}
              style={{ fontSize: 34, letterSpacing: 12, fontWeight: '800', textAlign: 'center' }}
            />
            <BigButton title={tr.link.submit} onPress={submit} busy={busy} />
            <TextLink
              title={tr.common.back}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/farmer/plans'))}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}
