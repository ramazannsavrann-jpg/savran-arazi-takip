import { tr } from '@savran/i18n';
import { describe, expect, it } from 'vitest';
import { buildWhatsAppText, whatsAppUrl, type WhatsAppPlan } from './whatsapp';

const build = (p: WhatsAppPlan) => buildWhatsAppText(p, tr.whatsapp, tr.plan.stage);

const base: WhatsAppPlan = {
  farmerName: 'Ahmet Yılmaz',
  fieldName: 'Domates Serası',
  crop: 'Domates',
  areaDecare: 5,
  dealerName: 'A Tarım Bayisi',
  versionNo: 1,
  note: 'Gübrelemeyi sabah erken saatlerde yapınız.',
  stages: [
    {
      stageNo: 1,
      items: [
        { productName: '20-20-20', dose: 2, unit: 'kg' },
        { productName: 'Kalsiyum nitrat', dose: 3, unit: 'kg' },
      ],
    },
    { stageNo: 2, items: [{ productName: '16-8-24', dose: 2.5, unit: 'kg' }] },
  ],
};

describe('WhatsApp metni', () => {
  it('ilk sürüm (KAPSAM §7 örneği)', () => {
    expect(build(base)).toMatchInlineSnapshot(`
      "Merhaba Ahmet Yılmaz,

      Domates Serası (Domates, 5 dekar) için gübreleme planlamanız hazırlanmıştır.

      1. Sulama
      - 20-20-20: 2 KG/dekar
      - Kalsiyum nitrat: 3 KG/dekar

      2. Sulama
      - 16-8-24: 2,5 KG/dekar

      Not: Gübrelemeyi sabah erken saatlerde yapınız.

      A Tarım Bayisi"
    `);
  });

  it('güncellenmiş plan başta yalnız "GÜNCELLENDİ" (sürüm numarası yok); not ve ürün/alan yoksa satır yok', () => {
    expect(
      build({
        ...base,
        versionNo: 2,
        note: '  ',
        crop: null,
        areaDecare: null,
        stages: [
          { stageNo: 2, items: [{ productName: 'Bor', dose: 0.25, unit: 'L' }] },
          { stageNo: 1, items: [{ productName: 'MAP  12-61-0', dose: 1250, unit: 'kg' }] },
        ],
      }),
    ).toMatchInlineSnapshot(`
      "GÜNCELLENDİ

      Merhaba Ahmet Yılmaz,

      Domates Serası için gübreleme planlamanız hazırlanmıştır.

      1. Sulama
      - MAP 12-61-0: 1.250 KG/dekar

      2. Sulama
      - Bor: 0,25 L/dekar

      A Tarım Bayisi"
    `);
  });

  it('çok satırlı not korunur; toplam, çuval ve yasaklı terim geçmez', () => {
    const text = build({ ...base, note: 'Sabah verin.\n\n  Bol su ile.  ' });
    expect(text).toContain('Not: Sabah verin.\nBol su ile.');
    expect(text).not.toMatch(/toplam|çuval|re[çc]ete/i);
  });

  it('en altta yalnız bayi adı; uygulamanın adı yazılmaz', () => {
    expect(build(base).endsWith('\n\nA Tarım Bayisi')).toBe(true);
    expect(build(base)).not.toContain(tr.appName);
    expect(build({ ...base, dealerName: null }).endsWith('yapınız.')).toBe(true);
  });

  it('adres: numara yok, metin kodlanır', () => {
    expect(whatsAppUrl('Merhaba Ş & 2,5 KG/dekar')).toBe(
      'whatsapp://send?text=Merhaba%20%C5%9E%20%26%202%2C5%20KG%2Fdekar',
    );
  });
});
