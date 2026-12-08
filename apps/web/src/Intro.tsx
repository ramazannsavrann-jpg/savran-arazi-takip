import { tr } from '@savran/i18n';
import { APK_LATEST_URL } from '@savran/shared';

/**
 * Tanıtım (giriş sayfasının üstünde; fotoğrafsız — Ramazan, 2026-12-09): tek cümle, Android indir,
 * iPhone'da aç (uygulamanın web sürümü, KARARLAR 45), Giriş yap, 4 özellik, Bayi başvurusu.
 */
export function Intro({ onApply }: { onApply: () => void }) {
  const t = tr.web.intro;
  return (
    <section className="intro" aria-label={tr.appName}>
      <p className="intro-lead">{t.lead}</p>
      <div className="intro-actions">
        <a className="big primary" href={APK_LATEST_URL}>
          {t.android}
        </a>
        <p className="field-hint">{t.androidHint}</p>
        <a className="big secondary" href="/uygulama/">
          {t.iphone}
        </a>
        <p className="field-hint">{t.iphoneHint}</p>
        <a className="big secondary" href="#giris">
          {t.signIn}
        </a>
      </div>
      <h2>{t.featuresTitle}</h2>
      <ul className="intro-features">
        {t.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <button type="button" className="link left" onClick={onApply}>
        {t.apply}
      </button>
      <p className="field-hint">{t.applyHint}</p>
    </section>
  );
}
