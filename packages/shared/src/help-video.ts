/** Kullanım videosu (KARARLAR 116): Türkçe, bayi/zirai danışman ve çalışanlar için; yalnız Türkiye'de gösterilir. */
export const HELP_VIDEO_ID = 'yo2CJ14vr_M';

/** Videoyu YouTube'da açar; saniye verilirse o yerden başlar. */
export function helpVideoUrl(second = 0): string {
  return `https://youtu.be/${HELP_VIDEO_ID}${second > 0 ? `?t=${second}` : ''}`;
}
