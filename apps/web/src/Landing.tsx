import { LANGS, langName, type Lang } from '@savran/i18n';
import { landingPath, landingText, type LandingText } from './landing-text';
import { APK_LATEST_URL, APP_STORE_URL, legalPath } from '@savran/shared';
import { useState } from 'react';
import { GUIDE_PAGES, GUIDE_TITLE, guidePath } from './guide-pages';
import { saveLanguage } from './language';

/**
 * Tanıtım sayfası (Ramazan, 2026-12-26; KARARLAR 119). Derlemede her dil için düz HTML'e de yazılır
 * (scripts/build-landing.mjs): arama motorları ve yapay zekâ botları JavaScript çalıştırmadan okur.
 * Bu yüzden metin yalnız `l` özelliğinden gelir; canlı `tr` bağı ve tarayıcı bilgisi burada kullanılmaz.
 */
const PIN_STYLE = ['never', 'long', 'over', 'recent', 'recent'] as const;
const SCREENS = [1, 2, 4, 3, 6] as const;

// Marka simgeleri: simple-icons (CC0). Yalnız indirme düğmelerinde, hangi telefon olduğunu göstermek için.
const APPLE =
  'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';
const ANDROID =
  'M18.4395 5.5586c-.675 1.1664-1.352 2.3318-2.0274 3.498-.0366-.0155-.0742-.0286-.1113-.043-1.8249-.6957-3.484-.8-4.42-.787-1.8551.0185-3.3544.4643-4.2597.8203-.084-.1494-1.7526-3.021-2.0215-3.4864a1.1451 1.1451 0 0 0-.1406-.1914c-.3312-.364-.9054-.4859-1.379-.203-.475.282-.7136.9361-.3886 1.5019 1.9466 3.3696-.0966-.2158 1.9473 3.3593.0172.031-.4946.2642-1.3926 1.0177C2.8987 12.176.452 14.772 0 18.9902h24c-.119-1.1108-.3686-2.099-.7461-3.0683-.7438-1.9118-1.8435-3.2928-2.7402-4.1836a12.1048 12.1048 0 0 0-2.1309-1.6875c.6594-1.122 1.312-2.2559 1.9649-3.3848.2077-.3615.1886-.7956-.0079-1.1191a1.1001 1.1001 0 0 0-.8515-.5332c-.5225-.0536-.9392.3128-1.0488.5449zm-.0391 8.461c.3944.5926.324 1.3306-.1563 1.6503-.4799.3197-1.188.0985-1.582-.4941-.3944-.5927-.324-1.3307.1563-1.6504.4727-.315 1.1812-.1086 1.582.4941zM7.207 13.5273c.4803.3197.5506 1.0577.1563 1.6504-.394.5926-1.1038.8138-1.584.4941-.48-.3197-.5503-1.0577-.1563-1.6504.4008-.6021 1.1087-.8106 1.584-.4941z';

function StoreButtons({ t }: { t: LandingText }) {
  const button = (url: string, icon: string, label: string) => (
    <a className="l-store" href={url} rel="noopener">
      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
        <path d={icon} />
      </svg>
      {label}
    </a>
  );
  return (
    <div className="l-stores">
      {button(APP_STORE_URL, APPLE, t.iphone)}
      {button(APK_LATEST_URL, ANDROID, t.android)}
    </div>
  );
}

function FieldMap({ t }: { t: LandingText }) {
  const [selected, setSelected] = useState(1);
  const pin = t.pins[selected]!;
  return (
    <div className="l-map">
      <img className="l-map-bg" src="/tanitim/araziler.svg" alt={t.mapAlt} />
      {t.pins.map(([days, unit, name], i) => (
        <button
          key={name}
          type="button"
          className={`l-pin p${i} ${PIN_STYLE[i]}${i === selected ? ' on' : ''}`}
          aria-label={`${name}, ${days} ${unit}`}
          aria-pressed={i === selected}
          onClick={() => setSelected(i)}
        >
          {days}
        </button>
      ))}
      <div className="l-pin-card" aria-live="polite">
        <div className={`l-days ${PIN_STYLE[selected]}`}>
          <strong>{pin[0]}</strong>
          <span>{pin[1]}</span>
        </div>
        <div className="l-pin-info">
          <strong>{pin[2]}</strong>
          <span>{pin[3]}</span>
          <b>{pin[4]}</b>
        </div>
      </div>
    </div>
  );
}

function TryPlan({ t, l }: { t: LandingText; l: Lang }) {
  const [amounts, setAmounts] = useState(() => t.rows.map((r) => r[2]));
  const set = (i: number, v: number) => setAmounts((a) => a.map((x, j) => (j === i ? v : x)));
  const show = (i: number) => {
    const n = String(amounts[i]);
    return `${l === 'en' ? n : n.replace('.', ',')} ${t.rows[i]![1]}`;
  };
  const chosen = t.rows.map((_, i) => i).filter((i) => amounts[i]! > 0);
  return (
    <section className="l-try">
      <div className="l-in l-try-in">
        <div className="l-try-left">
          <h2>{t.tryTitle}</h2>
          <p className="l-lead">{t.tryText}</p>
          <div className="l-editor">
            <div className="l-stage">
              <strong>{t.stage}</strong>
              <span>{t.perArea}</span>
            </div>
            {t.rows.map(([name, , , step], i) => {
              const v = amounts[i]!;
              return (
                <div className="l-row" key={name}>
                  <button
                    type="button"
                    className={v > 0 ? 'l-check on' : 'l-check'}
                    aria-pressed={v > 0}
                    onClick={() => set(i, v > 0 ? 0 : t.rows[i]![2] || step * 2)}
                  >
                    <span aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24">
                        <path d="M5 12l5 5 9-10" />
                      </svg>
                    </span>
                    {name}
                  </button>
                  {v > 0 ? (
                    <div className="l-amount">
                      <button
                        type="button"
                        aria-label={`${name}: ${t.less}`}
                        onClick={() => set(i, Math.max(step, v - step))}
                      >
                        −
                      </button>
                      <span>{show(i)}</span>
                      <button
                        type="button"
                        aria-label={`${name}: ${t.more}`}
                        onClick={() => set(i, Math.min(step * 19, v + step))}
                      >
                        +
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
          <p className="l-note">{t.tryNote}</p>
        </div>
        <div className="l-phone">
          <span className="l-phone-who">{t.farmerPhone}</span>
          <strong className="l-phone-title">{t.myPlans}</strong>
          <div className="l-arrived">{t.arrived}</div>
          <div className="l-phone-plan">
            <strong>{t.field}</strong>
            <span>{t.fieldInfo}</span>
            <b>{t.stage}</b>
            {chosen.map((i) => (
              <div className="l-phone-row" key={t.rows[i]![0]}>
                <span>{t.rows[i]![0]}</span>
                <strong>{show(i)}</strong>
              </div>
            ))}
            {chosen.length === 0 ? <p>{t.pickOne}</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Landing({ l, now, offer }: { l: Lang; now?: number; offer?: { l: Lang; text: string } }) {
  const t = landingText(l, now);
  // Giriş ekranı köktedir (Google girişinin izinli dönüş adresi); dil saklanır ki orada da aynı dil açılsın.
  const keep = () => saveLanguage(l);
  return (
    <div className="landing">
      {offer ? (
        <a
          className="l-offer"
          href={landingPath(offer.l)}
          lang={offer.l}
          onClick={() => saveLanguage(offer.l)}
        >
          {offer.text} →
        </a>
      ) : null}
      <main>
        <section className="l-hero">
          <div className="l-hero-text">
            <header className="l-top">
              <img src="/logo.png" alt="" width={46} height={46} />
              <span className="l-name">{t.appName}</span>
              <nav className="l-entry">
                <a className="l-login" href="/#/giris" onClick={keep}>
                  {t.login}
                </a>
                <a className="l-signup" href="/#/hesap-ac" onClick={keep}>
                  <small>{t.noAccount}</small>
                  {t.signUp}
                </a>
              </nav>
            </header>
            <h1>{t.title}</h1>
            <p className="l-sub">{t.sub}</p>
            <StoreButtons t={t} />
            <p className="l-free">{t.free}</p>
            <p className="l-audience">{t.audience}</p>
          </div>
          <FieldMap t={t} />
        </section>

        <TryPlan t={t} l={l} />

        <section className="l-in l-screens">
          <h2>{t.screensTitle}</h2>
          <div className="l-strip" tabIndex={0} role="group" aria-label={t.screensTitle}>
            {SCREENS.map((n, i) => (
              <figure key={n}>
                <img
                  src={`/tanitim/${l}-${n}.webp`}
                  alt={t.screens[i]}
                  width={480}
                  height={800}
                  loading="lazy"
                />
                <figcaption>{t.screens[i]}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="l-faq">
          <div className="l-in">
            <h2>{t.faqTitle}</h2>
            <div className="l-faq-grid">
              {t.faq.map(([q, a]) => (
                <div key={q}>
                  <h3>{q}</h3>
                  <p>{a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Rehber yazıları yalnız Türkçe. */}
        {l === 'tr' ? (
          <section className="l-in l-guide">
            <h2>{GUIDE_TITLE}</h2>
            <ul>
              {GUIDE_PAGES.map((p) => (
                <li key={p.slug}>
                  <a href={guidePath(p.slug)}>{p.title}</a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="l-end">
          <div className="l-in">
            <h2>{t.endTitle}</h2>
            <StoreButtons t={t} />
          </div>
        </section>
      </main>
      <footer className="l-in l-foot">
        <nav aria-label={t.languages}>
          {LANGS.map((x) =>
            x === l ? (
              <strong key={x}>{langName(x)}</strong>
            ) : (
              <a key={x} href={landingPath(x)} lang={x} hrefLang={x} onClick={() => saveLanguage(x)}>
                {langName(x)}
              </a>
            ),
          )}
        </nav>
        <nav>
          {l === 'tr' ? <a href={guidePath()}>{GUIDE_TITLE}</a> : null}
          <a href={legalPath('support', l)}>{t.support}</a>
          <a href={legalPath('privacy', l)}>{t.privacy}</a>
          <a href={legalPath('terms', l)}>{t.terms}</a>
        </nav>
      </footer>
    </div>
  );
}
