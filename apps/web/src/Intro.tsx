import { tr } from '@savran/i18n';
import { APK_LATEST_URL } from '@savran/shared';

/**
 * Tanıtım (fotoğrafsız — Ramazan, 2026-12-09). Giriş formu kaydırmadan görünsün diye (Ramazan: Google ile giriş
 * altta kalıyordu) üstte yalnız tek cümle + Android / iPhone düğmeleri; özellikler ve Bayi başvurusu formun altında.
 */
export function IntroTop() {
  const t = tr.web.intro;
  return (
    <section className="intro" aria-label={tr.appName}>
      <p className="intro-lead">{t.lead}</p>
      <div className="intro-actions">
        <a className="big primary" href={APK_LATEST_URL}>
          {t.android}
        </a>
        <a className="big secondary" href="/uygulama/">
          {t.iphone}
        </a>
      </div>
    </section>
  );
}

export function IntroBottom({ onApply }: { onApply: () => void }) {
  const t = tr.web.intro;
  return (
    <section className="intro">
      <h2>{t.featuresTitle}</h2>
      <ul className="intro-features">
        {t.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <p className="field-hint">
        {t.androidHint} {t.iphoneHint}
      </p>
      <button type="button" className="link left" onClick={onApply}>
        {t.apply}
      </button>
      <p className="field-hint">{t.applyHint}</p>
    </section>
  );
}
