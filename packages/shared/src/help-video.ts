/** Kullanım videoları (KARARLAR 116): Türkçe, her rolün kendi videosu; yalnız Türkiye'de gösterilir. */
export const HELP_VIDEOS = { dealer: 'yo2CJ14vr_M', farmer: 'VLvdj8h9wwg' } as const;

export type HelpVideoRole = keyof typeof HELP_VIDEOS;

/** Rolün videosunu YouTube'da açar; saniye verilirse o yerden başlar. */
export function helpVideoUrl(role: HelpVideoRole, second = 0): string {
  return `https://youtu.be/${HELP_VIDEOS[role]}${second > 0 ? `?t=${second}` : ''}`;
}
