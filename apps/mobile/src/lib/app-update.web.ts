import type { AvailableUpdate } from '@savran/shared';

/** Web sürümünde (iPhone testi) uygulama içi güncelleme yok: site her açılışta zaten güncel. */
export async function checkForUpdate(): Promise<AvailableUpdate | null> {
  return null;
}

export async function downloadAndInstall(): Promise<void> {
  // web'de kullanılmaz
}
