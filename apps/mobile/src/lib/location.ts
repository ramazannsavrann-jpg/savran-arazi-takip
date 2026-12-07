import * as Location from 'expo-location';

export type CaptureResult =
  | { ok: true; latitude: number; longitude: number; accuracy: number | null }
  | { ok: false; error: 'denied' | 'services_off' | 'unavailable' };

/**
 * "Konumu işaretle": yalnız ön planda, butona basınca, tek seferlik GPS okuması.
 * Sürekli/arka plan takip YOK (CLAUDE.md §3).
 */
export async function captureLocation(): Promise<CaptureResult> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return { ok: false, error: 'denied' };
    if (!(await Location.hasServicesEnabledAsync())) return { ok: false, error: 'services_off' };
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
    return {
      ok: true,
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      accuracy: pos.coords.accuracy ?? null,
    };
  } catch {
    return { ok: false, error: 'unavailable' };
  }
}

/** Bu doğruluktan kötüyse kullanıcıya "yeniden deneyebilirsiniz" denir (kayıt yine yapılır). */
export const POOR_ACCURACY_M = 50;
