import { tr } from '@savran/i18n';
import { formatLinkCode, formatTrTimeOfTimestamp, linkCodeUrl } from '@savran/shared';
import { createLinkCode } from '@savran/supabase-client';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { getSupabase } from './supabase';

/**
 * Web çiftçi sayfası → "Uygulamaya bağla" (Ramazan, 2026-12-08 — KARARLAR 53): bayi bilgisayardan da bağlantı kodu
 * üretir (4 rakam, 30 dakika, tek kullanımlık) + QR + "WhatsApp ile gönder". Sitenin geri kalanı yalnız görüntüleme.
 * Yetki sunucuda (create_link_code: aktif bayi üyesi, abonelik/askı denetimli). Çiftçi bağlanınca üst sayfa
 * canlı yenilenir ve bu kart kendiliğinden kalkar.
 */
export function WebLinkCard({ farmerId }: { farmerId: string }) {
  const [code, setCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    let alive = true;
    QRCode.toDataURL(linkCodeUrl(code.code), { width: 220, margin: 1 })
      .then((url) => alive && setQr(url))
      .catch(() => alive && setQr(null));
    return () => {
      alive = false;
    };
  }, [code]);

  const create = async () => {
    setError(null);
    setBusy(true);
    const r = await createLinkCode(getSupabase(), farmerId);
    setBusy(false);
    if (!r.ok) return setError(tr.link.errors[r.error]);
    setQr(null);
    setCode({ code: r.code, expiresAt: r.expiresAt });
  };

  return (
    <div className="card stack">
      <strong>{tr.link.title}</strong>
      {error ? (
        <div className="notice error" role="alert">
          {error}
        </div>
      ) : null}
      {code ? (
        <div className="stack link-card">
          <span className="meta">{tr.link.codeLabel}</span>
          <span className="code" aria-label={`${tr.link.codeLabel}: ${code.code.split('').join(' ')}`}>
            {formatLinkCode(code.code)}
          </span>
          <span className="meta">{tr.link.validUntil(formatTrTimeOfTimestamp(code.expiresAt))}</span>
          {qr ? <img src={qr} width={220} height={220} alt={tr.link.qrHint} /> : null}
          <span className="meta">{tr.link.qrHint}</span>
          <a
            className="big primary"
            href={`https://wa.me/?text=${encodeURIComponent(tr.link.message(code.code, linkCodeUrl(code.code)))}`}
            target="_blank"
            rel="noreferrer"
          >
            {tr.link.sendWhatsApp}
          </a>
          <button type="button" className="big secondary" disabled={busy} onClick={() => void create()}>
            {busy ? tr.common.loading : tr.link.newCode}
          </button>
        </div>
      ) : (
        <>
          <span className="meta">{tr.link.hint}</span>
          <button type="button" className="big primary" disabled={busy} onClick={() => void create()}>
            {busy ? tr.common.loading : tr.link.create}
          </button>
        </>
      )}
    </div>
  );
}
