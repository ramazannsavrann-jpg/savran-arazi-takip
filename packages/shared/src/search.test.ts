import { describe, expect, it } from 'vitest';
import { trFold } from './search';

// Beklenen değerler veritabanı testindeki (05_arama_saat_realtime) public.tr_fold sonuçlarıyla aynıdır.
describe('trFold', () => {
  it.each([
    ['İSMAİL Şükrü  Öztürk', 'ismail sukru ozturk'],
    ['IŞIK Çağrı', 'isik cagri'],
    ['Hüseyin Ağaç', 'huseyin agac'],
    ['  ismail ', 'ismail'],
    ['Şeker gübre (Amonyum sülfat)', 'seker gubre (amonyum sulfat)'],
  ])('%s → %s', (input, expected) => {
    expect(trFold(input)).toBe(expected);
  });

  it('büyük/küçük ve Türkçe karaktersiz yazım aynı anahtarı verir', () => {
    expect(trFold('ismail')).toBe(trFold('İSMAİL'));
    expect(trFold('sukru')).toBe(trFold('ŞÜKRÜ'));
  });

  it('boş metin → null', () => {
    expect(trFold('   ')).toBeNull();
    expect(trFold(null)).toBeNull();
  });
});
