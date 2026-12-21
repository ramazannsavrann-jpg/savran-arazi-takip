import { tr } from '@savran/i18n';
import {
  APP_STORE_URL,
  formatLinkCode,
  linkCodeAppUrl,
  linkCodeIntentUrl,
  normalizeLinkCode,
  PLAY_STORE_URL,
} from '@savran/shared';
import { useEffect, useState } from 'react';

/**
 * arazi.aisaasavran.com/baglan?kod=4829 — bayinin QR'ı / WhatsApp bağlantısı buraya açılır (ISTEKLER 33).
 * Android'de sayfa açılınca uygulama kendiliğinden açılmaya çalışılır (Chrome intent): yüklüyse kod ekranında
 * açılır, değilse sayfa "?uygulama=yok" ile geri gelir ve mağaza bağlantıları öne çıkar. iPhone'da kendiliğinden
 * denenmez (Safari yüklü olmayan uygulama için hata penceresi gösterir); "Uygulamada aç" düğmesi ve App Store
 * bağlantısı vardır. Giriş gerekmez; kod sunucuda 30 dakika ve tek kullanımla sınırlıdır.
 */
export function LinkLanding() {
  const params = new URLSearchParams(window.location.search);
  const code = normalizeLinkCode(params.get('kod'));
  const noApp = params.get('uygulama') === 'yok';
  const ua = navigator.userAgent;
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua);
  const autoOpen = !!code && android && !noApp;
  const [opening, setOpening] = useState(autoOpen);

  useEffect(() => {
    if (!autoOpen || !code) return;
    const t = setTimeout(() => {
      window.location.href = linkCodeIntentUrl(code);
    }, 300);
    const done = setTimeout(() => setOpening(false), 3000);
    return () => {
      clearTimeout(t);
      clearTimeout(done);
    };
  }, [autoOpen, code]);

  const stores = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p className="meta">{tr.link.webGetApp}</p>
      {!android ? (
        <a
          className="big link-button secondary"
          href={APP_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {tr.link.appStore}
        </a>
      ) : null}
      {!ios ? (
        <a
          className="big link-button secondary"
          href={PLAY_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {tr.link.googlePlay}
        </a>
      ) : null}
    </div>
  );

  return (
    <>
      <header className="band">
        <p className="band-label">{tr.appName}</p>
        <h1>{tr.link.webTitle}</h1>
      </header>
      <div className="wrap">
        {code ? (
          <>
            {noApp ? <div className="notice info">{tr.link.webNoApp}</div> : null}
            {opening ? <p className="meta">{tr.link.webOpening}</p> : null}
            <p>{tr.link.webSteps}</p>
            <p className="link-code" aria-label={`${tr.link.codeLabel}: ${code.split('').join(' ')}`}>
              {formatLinkCode(code)}
            </p>
            <a
              className="big primary link-button"
              href={android ? linkCodeIntentUrl(code) : linkCodeAppUrl(code)}
            >
              {tr.link.webOpenApp}
            </a>
            <p className="meta">{tr.link.webValid}</p>
            {stores}
          </>
        ) : (
          <>
            <div className="notice error">{tr.link.webNoCode}</div>
            {stores}
          </>
        )}
      </div>
    </>
  );
}
