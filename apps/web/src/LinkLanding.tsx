import { tr } from '@savran/i18n';
import { formatLinkCode, linkCodeAppUrl, normalizeLinkCode } from '@savran/shared';

/**
 * arazi.aisaasavran.com/baglan?kod=4829 — bayinin QR'ı / WhatsApp bağlantısı buraya açılır.
 * Kodu büyük gösterir, "Uygulamada aç" ile uygulamanın kod ekranını kod yazılı açar.
 * Giriş gerekmez; kodun kendisi sunucuda 30 dakika ve tek kullanımla sınırlıdır.
 */
export function LinkLanding() {
  const code = normalizeLinkCode(new URLSearchParams(window.location.search).get('kod'));
  return (
    <>
      <header className="band">
        <p className="band-label">{tr.appName}</p>
        <h1>{tr.link.webTitle}</h1>
      </header>
      <div className="wrap">
        {code ? (
          <>
            <p>{tr.link.webSteps}</p>
            <p className="link-code" aria-label={`${tr.link.codeLabel}: ${code.split('').join(' ')}`}>
              {formatLinkCode(code)}
            </p>
            <a className="big primary link-button" href={linkCodeAppUrl(code)}>
              {tr.link.webOpenApp}
            </a>
            <p className="meta">{tr.link.webValid}</p>
          </>
        ) : (
          <div className="notice error">{tr.link.webNoCode}</div>
        )}
      </div>
    </>
  );
}
