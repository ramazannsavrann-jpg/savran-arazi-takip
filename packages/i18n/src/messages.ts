import type { tr } from './tr';

/** Yardım sorusu: ya adımlar (steps) ya düz cevap (text); note = altta küçük ek bilgi. */
export type HelpItem = { q: string; steps?: readonly string[]; text?: string; note?: string };
/** homeOnly: yalnız Türkiye'de görünen bölüm (İlaç Bilgisi). */
export type HelpSection = { title: string; items: HelpItem[]; homeOnly?: boolean };

/** Türkçe metinlerin biçimi, sabit yazı yerine string: öteki diller aynı anahtarları doldurmak zorunda (derleme denetler). */
type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : { readonly [K in keyof T]: Widen<T[K]> };
export type Messages = Widen<typeof tr>;
