import { useEffect, useState } from 'react';

/**
 * Basit adres yönlendirmesi (#/ciftciler/…): ek kütüphane yok, sayfa yenilense de aynı ekran açılır,
 * tarayıcının geri tuşu çalışır. Cloudflare Pages'te ek yönlendirme ayarı gerekmez.
 */
export function currentPath(): string[] {
  return window.location.hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map((p) => decodeURIComponent(p));
}

export function useHashPath(): string[] {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const on = () => setPath(currentPath());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return path;
}

export function go(...parts: string[]): void {
  window.location.hash = '/' + parts.map(encodeURIComponent).join('/');
}

export function href(...parts: string[]): string {
  return '#/' + parts.map(encodeURIComponent).join('/');
}
