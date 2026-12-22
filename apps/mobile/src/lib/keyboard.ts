/** iPhone: klavye ile içerik arasında "Klavyeyi kapat" düğmesinin durduğu şerit. */
export const KEYBOARD_BAR = 60;

/**
 * Kaydırılan bütün ekranlarda klavye davranışı (Ramazan, 2026-12-22: iPhone'da klavye açılınca aşağı inilemiyordu):
 * parmakla kaydırınca klavye kapanır, düğmeler klavye açıkken ilk dokunuşta çalışır.
 */
export const keyboardScroll = {
  keyboardDismissMode: 'on-drag',
  keyboardShouldPersistTaps: 'handled',
} as const;

/** KeyboardAvoidingView içinde olmayan listeler: iPhone'da son satır klavyenin arkasında kalmaz. */
export const keyboardList = { ...keyboardScroll, automaticallyAdjustKeyboardInsets: true } as const;
