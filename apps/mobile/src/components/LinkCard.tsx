import { tr } from '@savran/i18n';
import {
  formatLinkCode,
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  linkCodeUrl,
} from '@savran/shared';
import { createLinkCode, getFarmerLink } from '@savran/supabase-client';
import { colors, fontFamily, shadow, sizes } from '@savran/theme';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import QRCode from 'react-native-qrcode-svg';
import { useLiveTables } from '@/lib/live';
import { getSupabase } from '@/lib/supabase';
import { openWhatsApp } from '@/lib/whatsapp';
import { Notice } from './form';
import { BigButton } from './ui';

/**
 * Çiftçi detayı → "Uygulamaya bağla": 4 rakamlı kod (30 dakika, tek kullanımlık), QR ve
 * "WhatsApp ile gönder". Çiftçi kodu kullanınca kart yenilemeden "Uygulamaya bağlı" olur.
 */
export function LinkCard({
  farmerId,
  initial,
}: {
  farmerId: string;
  /** Sayfayla birlikte yüklenir: kart sonradan gelip alttaki düğmeleri itmesin (yanlış düğmeye basılıyordu). */
  initial: { linkedAt: string } | null;
}) {
  const [link, setLink] = useState(initial);
  const [code, setCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    getFarmerLink(getSupabase(), farmerId)
      .then((l) => {
        setLink(l);
        if (l) setCode(null);
      })
      .catch(() => undefined);
  }, [farmerId]);
  useFocusEffect(load);
  const tables = useMemo(() => [{ table: 'farmer_links', filter: `farmer_id=eq.${farmerId}` }], [farmerId]);
  useLiveTables(`baglanti-${farmerId}`, tables, load);

  const create = async () => {
    setError(null);
    setBusy(true);
    const r = await createLinkCode(getSupabase(), farmerId);
    setBusy(false);
    if (!r.ok) return setError(tr.link.errors[r.error]);
    setCode({ code: r.code, expiresAt: r.expiresAt });
  };

  if (link) {
    return (
      <View style={s.card}>
        <Text style={s.heading}>{tr.link.title}</Text>
        <Text style={[s.body, { color: colors.blue, fontWeight: '800' }]}>
          {tr.link.linked(formatTrDateOfTimestamp(link.linkedAt))}
        </Text>
      </View>
    );
  }

  return (
    <View style={s.card}>
      <Text style={s.heading}>{tr.link.title}</Text>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {code ? (
        <View style={{ gap: 12, alignItems: 'center' }}>
          <Text style={s.meta}>{tr.link.codeLabel}</Text>
          <Text style={s.code} accessibilityLabel={`${tr.link.codeLabel}: ${code.code.split('').join(' ')}`}>
            {formatLinkCode(code.code)}
          </Text>
          <Text style={[s.meta, { textAlign: 'center' }]}>
            {tr.link.validUntil(formatTrTimeOfTimestamp(code.expiresAt))}
          </Text>
          <View style={s.qr}>
            <QRCode value={linkCodeUrl(code.code)} size={200} />
          </View>
          <Text style={[s.meta, { textAlign: 'center' }]}>{tr.link.qrHint}</Text>
          <BigButton
            title={tr.link.sendWhatsApp}
            onPress={() => void openWhatsApp(tr.link.message(code.code, linkCodeUrl(code.code)))}
            style={{ alignSelf: 'stretch' }}
          />
          <BigButton
            variant="secondary"
            title={tr.link.newCode}
            onPress={create}
            busy={busy}
            style={{ alignSelf: 'stretch' }}
          />
        </View>
      ) : (
        <>
          <Text style={s.body}>{tr.link.notLinked}</Text>
          <Text style={s.meta}>{tr.link.hint}</Text>
          <BigButton title={tr.link.create} onPress={create} busy={busy} />
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...shadow,
    borderRadius: sizes.radius,
    padding: 16,
    gap: 10,
  },
  heading: { fontFamily, fontSize: 20, fontWeight: '800', color: colors.text },
  body: { fontFamily, fontSize: 18, color: colors.text },
  meta: { fontFamily, fontSize: 16, color: colors.textSecondary },
  code: { fontFamily, fontSize: 56, fontWeight: '800', color: colors.navy, letterSpacing: 6 },
  qr: { padding: 12, backgroundColor: colors.white, borderRadius: 12 },
});
