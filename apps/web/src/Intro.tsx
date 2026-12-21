import { tr } from '@savran/i18n';
import { APK_LATEST_URL, APP_STORE_URL } from '@savran/shared';

/**
 * Tanıtım (fotoğrafsız — Ramazan, 2026-12-09). Giriş seçenekleri (Google, Hesap oluştur dahil) ilk açılışta
 * kaydırmadan görünsün diye tanıtımın tamamı formun altında: uygulamayı indirin, 4 özellik, bayi başvurusu.
 */
export function IntroBottom({ onApply }: { onApply: () => void }) {
  const t = tr.web.intro;
  return (
    <>
      <section className="intro-block" aria-labelledby="intro-indir">
        <h2 id="intro-indir">{t.downloadTitle}</h2>
        <div className="intro-actions">
          <a className="big primary" href={APK_LATEST_URL}>
            {t.android}
          </a>
          <a className="big secondary" href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">
            {t.iphone}
          </a>
        </div>
        <p className="field-hint">{t.androidHint}</p>
        <p className="field-hint">{t.iphoneHint}</p>
      </section>
      <section className="intro-block" aria-labelledby="intro-ozellik">
        <h2 id="intro-ozellik">{t.featuresTitle}</h2>
        <div className="intro-features">
          {t.features.map((f) => (
            <div className="intro-feature" key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="intro-block intro-apply" aria-labelledby="intro-basvuru">
        <h2 id="intro-basvuru">{t.applyTitle}</h2>
        <p>{t.applyText}</p>
        <button type="button" className="big secondary" onClick={onApply}>
          {t.apply}
        </button>
      </section>
    </>
  );
}
