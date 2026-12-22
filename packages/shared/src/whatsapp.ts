import { formatAreaNumber } from './area';
import { formatAmountPerDecare, type AmountUnit } from './format';

/**
 * WhatsApp ile paylaşılan hazır metin (KAPSAM §7, KARARLAR varsayılanları).
 * Kurallar: yalnız dekar başına miktar ("2,5 KG/dekar"); toplam ve çuval YOK.
 * Güncellenmiş planda (ikinci ve sonraki hâller) en başta yalnız "GÜNCELLENDİ" (KARARLAR 36).
 * Metin kalıpları @savran/i18n `tr.whatsapp` içindedir; burada yalnız birleştirilir.
 */
export type WhatsAppTexts = {
  /** Güncellenmiş planda en baştaki başlık ("GÜNCELLENDİ"; sürüm numarası yazılmaz). */
  updated: string;
  greeting: (farmerName: string) => string;
  intro: (fieldLabel: string) => string;
  introNoField: string;
  area: (area: string) => string;
  note: (note: string) => string;
};

export type WhatsAppPlan = {
  farmerName: string;
  fieldName: string | null;
  crop: string | null;
  areaDecare: number | null;
  dealerName: string | null;
  versionNo: number;
  note: string | null;
  stages: { stageNo: number; items: { productName: string; dose: number; unit: AmountUnit }[] }[];
};

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

export function buildWhatsAppText(
  plan: WhatsAppPlan,
  t: WhatsAppTexts,
  stageTitle: (n: number) => string,
): string {
  const blocks: string[] = [];
  if (plan.versionNo > 1) blocks.push(t.updated);

  const farmer = clean(plan.farmerName);
  const field = clean(plan.fieldName);
  const extras = [
    clean(plan.crop),
    plan.areaDecare && plan.areaDecare > 0 ? t.area(formatAreaNumber(plan.areaDecare)) : '',
  ].filter(Boolean);
  const fieldLabel = field ? (extras.length ? `${field} (${extras.join(', ')})` : field) : '';
  blocks.push(
    [farmer ? t.greeting(farmer) : null, fieldLabel ? t.intro(fieldLabel) : t.introNoField]
      .filter(Boolean)
      .join('\n\n'),
  );

  for (const st of [...plan.stages].sort((a, b) => a.stageNo - b.stageNo)) {
    if (st.items.length === 0) continue;
    blocks.push(
      [
        stageTitle(st.stageNo),
        ...st.items.map((it) => `- ${clean(it.productName)}: ${formatAmountPerDecare(it.dose, it.unit)}`),
      ].join('\n'),
    );
  }

  // Not çok satırlı olabilir; satırlar korunur, boş satırlar sadeleşir.
  const note = (plan.note ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
  if (note) blocks.push(t.note(note));

  // En altta yalnız bayi adı; uygulamanın adı yazılmaz (ISTEKLER 38).
  const dealer = clean(plan.dealerName);
  if (dealer) blocks.push(dealer);
  return blocks.join('\n\n');
}

/** WhatsApp'ı kişi seçme ekranıyla açan adres (numara verilmez; bayi rehberden seçer). */
export function whatsAppUrl(text: string): string {
  return `whatsapp://send?text=${encodeURIComponent(text)}`;
}
