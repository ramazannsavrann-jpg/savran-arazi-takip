import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// arazi.aisaasavran.com — tanıtım sayfası + (Faz 14) yönetici paneli + bayi web görünümü.
export default defineConfig({
  plugins: [react()],
  envPrefix: 'VITE_PUBLIC_',
});
