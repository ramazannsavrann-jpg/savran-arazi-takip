import { pickLang } from '@savran/i18n';
import { landingPath, landingText } from '@savran/i18n/src/landing';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { landingLang, startsWithLanding } from './landing-route';
import { savedLanguage, startLanguage } from './language';

const root = document.getElementById('root');
if (!root) throw new Error('#root yok');

const page = startsWithLanding() ? landingLang() : null;
const saved = savedLanguage();
if (page === 'tr' && saved && saved !== 'tr') {
  // Daha önce başka dil seçmiş kişi kök adrese gelince kendi dilindeki sayfayı görür.
  window.location.replace(landingPath(saved));
} else {
  startLanguage(page);
  // Tarayıcısı başka dilde olana, sayfayı değiştirmeden kendi dilini öner.
  const own = pickLang(navigator.languages);
  const offer = page && !saved && own !== page ? { l: own, text: landingText(own).alsoIn } : undefined;
  document.documentElement.classList.remove('panel');
  createRoot(root).render(
    <StrictMode>
      <App offer={offer} />
    </StrictMode>,
  );
}
