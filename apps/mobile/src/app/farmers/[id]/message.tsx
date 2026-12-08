import { tr } from '@savran/i18n';
import { DEALER_MESSAGE_MAX } from '@savran/shared';
import { getFarmer, getFarmerLink, sendDealerMessage, type Farmer } from '@savran/supabase-client';
import { colors, sizes } from '@savran/theme';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Notice, TextField, TextLink } from '@/components/form';
import { BigButton, TopBand } from '@/components/ui';
import { useMyDealer } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

/**
 * Bayi → çiftçi kısa push mesajı (Faz 13). Yapay zekâ yok; bayi kendisi yazar.
 * Kurallar sunucuda: 1–300 karakter, aynı çiftçiye günde en fazla 5, yalnız uygulamaya bağlı çiftçi.
 */
export default function SendMessage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, membership } = useMyDealer();
  const [farmer, setFarmer] = useState<Farmer | null | undefined>(undefined);
  const [linked, setLinked] = useState<boolean | undefined>(undefined);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    getFarmer(supabase, id)
      .then(setFarmer)
      .catch(() => setFarmer(null));
    getFarmerLink(supabase, id)
      .then((l) => setLinked(!!l))
      .catch(() => setLinked(false));
  }, [id]);

  if (session === undefined || membership === undefined || farmer === undefined) return null;
  if (!session || !membership) return <Redirect href="/" />;

  const send = async () => {
    setMessage(null);
    setBusy(true);
    const r = await sendDealerMessage(getSupabase(), id, text);
    setBusy(false);
    if (!r.ok) return setMessage({ kind: 'error', text: tr.message.errors[r.error] });
    setText('');
    setMessage({ kind: 'info', text: tr.message.sent });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <TopBand label={membership.dealerName} title={tr.message.title} subtitle={farmer?.fullName} />
      <ScrollView
        contentContainerStyle={{ padding: sizes.screenPadding, gap: 16, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
      >
        {message ? <Notice kind={message.kind}>{message.text}</Notice> : null}
        {linked === false ? <Notice kind="error">{tr.message.notLinked}</Notice> : null}
        {linked ? (
          <>
            <TextField
              label={tr.message.label}
              placeholder={tr.message.placeholder}
              hint={tr.message.left(DEALER_MESSAGE_MAX - text.length)}
              value={text}
              onChangeText={setText}
              maxLength={DEALER_MESSAGE_MAX}
              multiline
              style={{ minHeight: 130, textAlignVertical: 'top' }}
            />
            <BigButton
              title={tr.message.submit}
              hint={tr.message.sendHint}
              onPress={send}
              busy={busy}
              disabled={!text.trim()}
            />
          </>
        ) : null}
        <TextLink
          title={tr.common.back}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace({ pathname: '/farmers/[id]', params: { id } })
          }
        />
      </ScrollView>
    </View>
  );
}
