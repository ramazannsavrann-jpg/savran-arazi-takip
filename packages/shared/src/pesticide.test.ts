import { tr } from '@savran/i18n';
import { describe, expect, it } from 'vitest';
import {
  PESTICIDE_CROP_EMOJI,
  beneficialLine,
  safeForAll,
  PESTICIDE_CROP_GROUPS,
  bumblebeeLine,
  cropLabel,
  harvestLabel,
  isPesticideCropGroup,
  pestSummary,
  type BumblebeeKind,
} from './pesticide';

const t = tr.pesticides;

function h(min: number | null, max: number | null, missing = false, texts: string[] = []) {
  return harvestLabel({ harvestMin: min, harvestMax: max, harvestMissing: missing, harvestTexts: texts }, t);
}

function bee(kind: BumblebeeKind, days: number | null, warning: string | null = null) {
  return bumblebeeLine({ kind, days, warning }, t);
}

describe('harvestLabel', () => {
  it('tek süre', () => {
    expect(h(7, 7)).toBe('7 gün');
  });
  it('zararlıya göre farklı süre', () => {
    expect(h(3, 14)).toBe('zararlıya göre değişir (en uzun 14 gün)');
  });
  it('bazı zararlılarda süre yoksa da "değişir"', () => {
    expect(h(7, 7, true)).toBe('zararlıya göre değişir (en uzun 7 gün)');
  });
  it('süre yok', () => {
    expect(h(null, null, true)).toBe('Bakanlık kaydında süre yok');
  });
  it('Bakanlığın yazısı aynen', () => {
    expect(h(null, null, true, ['4 ay'])).toBe('4 ay');
  });
  it('sayı + yazı birlikte', () => {
    expect(h(7, 7, true, ['45-50 gün'])).toBe('zararlıya göre değişir (en uzun 7 gün); 45-50 gün');
  });
  it('ondalık virgül', () => {
    expect(h(1.5, 1.5)).toBe('1,5 gün');
  });
});

describe('bumblebeeLine', () => {
  it('kovanı çıkar', () => {
    expect(bee('remove', 2)).toEqual({ tone: 'ok', text: 'Bombus: 2 gün kovanı çıkarın' });
  });
  it('kovanı kapalı tut', () => {
    expect(bee('close', 1.5)?.text).toBe('Bombus: kovanı 1,5 gün kapalı tutun');
  });
  it('0 gün', () => {
    expect(bee('remove', 0)?.text).toBe('Bombus: ilaçlarken kovanı çıkarın (0 gün)');
  });
  it('uyumlu', () => {
    expect(bee('compatible', 0)?.text).toBe('Bombus: uyumlu');
  });
  it('bekle', () => {
    expect(bee('wait', 15)?.text).toBe('Bombus: 15 gün bekleyin');
  });
  it('uyarı metni aynen, sarı', () => {
    const warning = 'Tozlaşma (bombus kovanı serada) süresince kullanılmaz.';
    expect(bee('warning', null, warning)).toEqual({ tone: 'warn', text: warning });
  });
  it('bilgi yoksa satır yok', () => {
    expect(bumblebeeLine(null, t)).toBeNull();
  });
});

describe('cropLabel / pestSummary', () => {
  it('bitki adı', () => {
    expect(cropLabel('DOMATES (Sera)')).toBe('Domates (Sera)');
    expect(cropLabel('BİBER (tarla)')).toBe('Biber (Tarla)');
    expect(cropLabel('DEPOLANMIŞ YAŞ BİBER')).toBe('Depolanmış Yaş Biber');
  });
  it('zararlı listesi kısaltılır', () => {
    expect(pestSummary(['A', 'B'], t)).toBe('A, B');
    expect(pestSummary(['A', 'B', 'C', 'D'], t, 2)).toBe('A, B ve 2 zararlı/hastalık daha');
  });
});

describe('bitki grupları', () => {
  it('beş sera sebzesi, her birinin simgesi tanımlı (kabak çizim)', () => {
    expect(PESTICIDE_CROP_GROUPS).toEqual(['domates', 'biber', 'salatalik', 'patlican', 'kabak']);
    expect(PESTICIDE_CROP_EMOJI.domates).toBe('🍅');
    expect(PESTICIDE_CROP_EMOJI.salatalik).toBe('🥒');
    expect(PESTICIDE_CROP_EMOJI.kabak).toBeNull();
  });
  it('isPesticideCropGroup yalnız bilinen grupları kabul eder', () => {
    expect(isPesticideCropGroup('patlican')).toBe(true);
    expect(isPesticideCropGroup('hiyar')).toBe(false);
    expect(isPesticideCropGroup(null)).toBe(false);
  });
});

describe('yararlı böcek (biber)', () => {
  const tb = tr.pesticides.beneficial;
  it('durum yazıları ve bekleme notu', () => {
    expect(beneficialLine({ status: 'ok', waitDays: null }, tb)).toEqual({
      tone: 'ok',
      label: 'Sıkılabilir',
      note: null,
    });
    expect(beneficialLine({ status: 'caution', waitDays: null }, tb).label).toBe('Dikkatli');
    expect(beneficialLine({ status: 'no', waitDays: 14 }, tb)).toEqual({
      tone: 'no',
      label: 'Sıkılmaz',
      note: 'Kullanıldıysa salmadan önce 14 gün bekleyin',
    });
    expect(beneficialLine({ status: 'no', waitDays: null }, tb).note).toBeNull();
    expect(beneficialLine({ status: null, waitDays: null }, tb).label).toBe('Bilgi yok');
    expect(beneficialLine(undefined, tb).tone).toBe('unknown');
  });
  it('sadece sıkılabilenler: seçili yararlıların hepsi "ok" olmalı', () => {
    const info = (status: 'ok' | 'caution' | 'no' | null) => ({ status, waitDays: null });
    const card = {
      beneficials: {
        orius: info('ok'),
        swirskii: info('caution'),
        persimilis: info('ok'),
        aphidius: info(null),
        nesidiocoris: info('no'),
      },
    };
    expect(safeForAll(card, ['orius', 'persimilis'])).toBe(true);
    expect(safeForAll(card, ['orius', 'swirskii'])).toBe(false);
    expect(safeForAll(card, ['aphidius'])).toBe(false);
    expect(safeForAll(card, [])).toBe(false);
    expect(safeForAll({ beneficials: null }, ['orius'])).toBe(false);
  });
});
