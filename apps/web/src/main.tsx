import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { startLanguage } from './language';

const root = document.getElementById('root');
if (!root) throw new Error('#root yok');
startLanguage();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
