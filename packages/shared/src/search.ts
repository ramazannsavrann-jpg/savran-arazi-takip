/**
 * Türkçe arama anahtarı — veritabanındaki public.tr_fold ile birebir aynı kural.
 * "İSMAİL Şükrü" → "ismail sukru". Böylece "ismail", "İSMAİL", "sukru", "Şükrü" aynı kaydı bulur.
 */
const UPPER = 'İIŞĞÜÖÇÂÎÛ';
const UPPER_TO_LOWER = 'iışğüöçâîû';
const TR_LOWER = 'ışğüöçâîû';
const ASCII = 'isguocaiu';

function translate(input: string, from: string, to: string): string {
  let out = '';
  for (const ch of input) {
    const i = from.indexOf(ch);
    out += i === -1 ? ch : to[i];
  }
  return out;
}

export function trFold(input: string | null | undefined): string | null {
  const folded = translate(translate(input ?? '', UPPER, UPPER_TO_LOWER).toLowerCase(), TR_LOWER, ASCII)
    .replace(/\s+/g, ' ')
    .trim();
  return folded === '' ? null : folded;
}
