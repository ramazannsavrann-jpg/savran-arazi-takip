import { tr } from '@savran/i18n';
import { trFold } from '@savran/shared';
import { describe, expect, it } from 'vitest';
import {
  groupCatalog,
  splitSingles,
  PRODUCT_CATEGORIES,
  type Product,
  type ProductCategory,
} from './products';

const p = (
  category: ProductCategory,
  displayName: string,
  formula: string | null = null,
  aliases = '',
): Product => ({
  id: displayName,
  dealerId: null,
  category,
  displayName,
  formula,
  defaultUnit: 'kg',
  isActive: true,
  own: false,
  searchText: trFold(`${displayName} ${formula ?? ''} ${aliases}`) ?? '',
});

const all = [
  p('npk', '20-20-20', '20-20-20'),
  p('npk', '20-10-20', '20-10-20'),
  p('npk', '16-8-24', '16-8-24'),
  p('npk', 'MKP (Monopotasyum fosfat)', '0-52-34', 'monopotasyum fosfat'),
  p('npk', '10-52-10', '10-52-10'),
  p('npk', 'Şeker gübre (Amonyum sülfat)', '21-0-0 + S', 'amonyum sülfat'),
  p('npk', 'Kalsiyum nitrat', '15,5-0-0 + CaO'),
  p('calcium_boron', 'Yoğurt kalsiyum', null, 'yoğurt jel kalsiyum'),
  p('calcium_boron', 'Kalsiyum-Bor'),
  p('growth_stopper', 'Durdurucu', null, 'boğum kısaltıcı'),
  p('biostimulant', 'Amino asit (hayvansal)'),
];
const label = (c: ProductCategory) => tr.catalog.categories[c];
const names = (q: string) => groupCatalog(all, q, label).flatMap((g) => g.items.map((i) => i.displayName));

describe('groupCatalog (KARARLAR 66)', () => {
  it('arama yoksa kategori sırasıyla, boş kategori yok', () => {
    expect(groupCatalog(all, '', label).map((g) => g.category)).toEqual([
      'npk',
      'calcium_boron',
      'biostimulant',
      'growth_stopper',
    ]);
  });

  it('"20" → formülünde 20 geçen NPK’lar', () => {
    expect(names('20')).toEqual(['20-20-20', '20-10-20']);
  });

  it('"52" → 10-52-10 ve MKP', () => {
    expect(names('52').sort()).toEqual(['10-52-10', 'MKP (Monopotasyum fosfat)']);
  });

  it('kategori adı: "durdurucu" → Durdurucu kategorisi', () => {
    expect(groupCatalog(all, 'durdurucu', label).map((g) => g.category)).toEqual(['growth_stopper']);
  });

  it('kategori adı tüm kalemleri getirir: "bor" → Kalsiyum ve bor', () => {
    expect(names('bor')).toEqual(['Yoğurt kalsiyum', 'Kalsiyum-Bor']);
  });

  it('Türkçe karaktersiz ve ikinci adla: "yogurt", "amonyum sulfat"', () => {
    expect(names('yogurt')).toEqual(['Yoğurt kalsiyum']);
    expect(names('amonyum sulfat')).toEqual(['Şeker gübre (Amonyum sülfat)']);
  });

  it('birden çok kelime: hepsi geçmeli', () => {
    expect(names('amino hayvansal')).toEqual(['Amino asit (hayvansal)']);
    expect(names('amino bitkisel')).toEqual([]);
  });

  it('tek ürünlü kategori başlıksız, altta alfabetik; ikinci ürünle kategori geri gelir (KARARLAR 77)', () => {
    const r = splitSingles(groupCatalog(all, '', label));
    expect(r.groups.map((g) => g.category)).toEqual(['npk', 'calcium_boron']);
    expect(r.singles.map((i) => i.displayName)).toEqual(['Amino asit (hayvansal)', 'Durdurucu']);
    const more = [...all, p('growth_stopper', 'Bayinin durdurucusu')];
    expect(splitSingles(groupCatalog(more, '', label)).groups.map((g) => g.category)).toContain(
      'growth_stopper',
    );
  });

  it('her kategorinin Türkçe adı var', () => {
    for (const c of PRODUCT_CATEGORIES) expect(label(c)).toBeTruthy();
  });
});
