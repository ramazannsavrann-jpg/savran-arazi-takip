import { tr } from '@savran/i18n';
import { describe, expect, it } from 'vitest';
import {
  FERT_MIX_CATEGORIES,
  FERT_MIX_SECTIONS,
  FERT_MIX_ITEMS,
  fertMixCompat,
  fertMixGroups,
  fertMixRows,
  fertMixSide,
  getFertMixItem,
  searchFertMix,
  type FertMixItem,
} from './fertilizer-mix';

const item = (id: string): FertMixItem => {
  const i = getFertMixItem(id);
  if (!i) throw new Error(`yok: ${id}`);
  return i;
};

describe('Gübre Karışımı verisi', () => {
  it('kimlikler tekil, kategoriler tanımlı', () => {
    const ids = FERT_MIX_ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const i of FERT_MIX_ITEMS) expect(FERT_MIX_CATEGORIES).toContain(i.category);
  });

  it('her neden ve kategori için arayüz metni var', () => {
    for (const c of FERT_MIX_CATEGORIES) expect(tr.fertMix.categories[c]).toBeTruthy();
    // Ekrandaki başlıklar bütün kategorileri kapsar; NPK ve saf gübreler tek başlık (KARARLAR 72).
    expect([...FERT_MIX_SECTIONS.flat()].sort()).toEqual([...FERT_MIX_CATEGORIES].sort());
    expect(tr.fertMix.categories.npk).toBe(tr.catalog.categories.npk);
    for (const a of FERT_MIX_ITEMS)
      for (const b of FERT_MIX_ITEMS) {
        const r = fertMixCompat(a, b);
        if (r.reason) expect(tr.fertMix.reasons[r.reason]).toBeTruthy();
      }
  });

  it('katalogdaki fosforlu NPK formülleri fosfat tarafında', () => {
    for (const f of ['18-18-18', '20-20-20', '20-10-20', '16-8-24', '10-52-10', '15-15-15'])
      expect(item(`npk-${f}`).p).toBe(true);
  });
});

describe('fertMixCompat', () => {
  it('kalsiyum + fosfat: karışmaz', () => {
    expect(fertMixCompat(item('kalsiyum-nitrat'), item('map'))).toEqual({
      level: 'no',
      reason: 'caPhosphate',
    });
    expect(fertMixCompat(item('kalsiyum-nitrat'), item('npk-16-8-24')).level).toBe('no');
    expect(fertMixCompat(item('sivi-kalsiyum'), item('fosforik-asit')).level).toBe('no');
  });

  it('kalsiyum + sülfat: karışmaz (alçı)', () => {
    expect(fertMixCompat(item('kalsiyum-nitrat'), item('potasyum-sulfat'))).toEqual({
      level: 'no',
      reason: 'caSulfate',
    });
    expect(fertMixCompat(item('kan'), item('magnezyum-sulfat')).level).toBe('no');
    expect(fertMixCompat(item('kalsiyum-nitrat'), item('seker-gubre')).level).toBe('no');
  });

  it('simetrik', () => {
    for (const a of FERT_MIX_ITEMS)
      for (const b of FERT_MIX_ITEMS) expect(fertMixCompat(a, b)).toEqual(fertMixCompat(b, a));
  });

  it('kalsiyum nitrat; potasyum nitrat, üre, magnezyum nitrat ve şelatlı demirle karışır', () => {
    for (const id of ['potasyum-nitrat', 'ure', 'magnezyum-nitrat', 'demir-selat', 'nitrik-asit'])
      expect(fertMixCompat(item('kalsiyum-nitrat'), item(id)).level).toBe('ok');
  });

  it('fosfat + sülfat karışır (B bidonu)', () => {
    expect(fertMixCompat(item('map'), item('potasyum-sulfat')).level).toBe('ok');
    expect(fertMixCompat(item('npk-20-20-20'), item('seker-gubre')).level).toBe('ok');
  });

  it('magnezyum + fosfat: dikkat', () => {
    expect(fertMixCompat(item('magnezyum-sulfat'), item('mkp'))).toEqual({
      level: 'caution',
      reason: 'mgPhosphate',
    });
    expect(fertMixCompat(item('magnezyum-nitrat'), item('npk-16-8-24')).level).toBe('caution');
  });

  it('şelatsız mikro element sülfatı + fosfat: karışmaz; şelatlı karışır', () => {
    expect(fertMixCompat(item('cinko-sulfat'), item('map'))).toEqual({
      level: 'no',
      reason: 'metalPhosphate',
    });
    expect(fertMixCompat(item('cinko-selat'), item('map')).level).toBe('ok');
  });

  it('12-0-40 kalsiyumla: dikkat', () => {
    expect(fertMixCompat(item('npk-12-0-40'), item('kalsiyum-nitrat'))).toEqual({
      level: 'caution',
      reason: 'caMaybeSulfate',
    });
  });

  it('biyostimülan: bilgi yok', () => {
    expect(fertMixCompat(item('humik'), item('ure'))).toEqual({ level: 'unknown', reason: 'unknown' });
  });
});

describe('fertMixGroups / fertMixSide / searchFertMix', () => {
  it('kalsiyum nitrat için koyulmayacaklar fosfatlı ve sülfatlılar', () => {
    const g = fertMixGroups(item('kalsiyum-nitrat'));
    const no = g.no.map((x) => x.item.id);
    expect(no).toContain('npk-16-8-24');
    expect(no).toContain('map');
    expect(no).toContain('potasyum-sulfat');
    expect(no).not.toContain('kalsiyum-nitrat');
    expect(g.ok.map((x) => x.item.id)).toContain('potasyum-nitrat');
  });

  it('iki bidon tarafları', () => {
    expect(fertMixSide(item('kalsiyum-nitrat'))).toBe('A');
    expect(fertMixSide(item('magnezyum-nitrat'))).toBe('A');
    expect(fertMixSide(item('demir-selat'))).toBe('A');
    expect(fertMixSide(item('map'))).toBe('B');
    expect(fertMixSide(item('magnezyum-sulfat'))).toBe('B');
    expect(fertMixSide(item('potasyum-nitrat'))).toBe('both');
    expect(fertMixSide(item('humik'))).toBe('unknown');
  });

  it('ad, formül ve halk arasındaki adla bulur', () => {
    expect(searchFertMix('seker').map((i) => i.id)).toContain('seker-gubre');
    expect(searchFertMix('amonyum sulfat').map((i) => i.id)).toContain('seker-gubre');
    expect(searchFertMix('12-61-0').map((i) => i.id)).toEqual(['map']);
    expect(searchFertMix('16-8').map((i) => i.id)).toEqual(['npk-16-8-24']);
    expect(searchFertMix('').length).toBe(FERT_MIX_ITEMS.length);
  });
});

describe('fertMixRows', () => {
  it('aynı gerekçeli NPK formüllerini tek satırda toplar', () => {
    const g = fertMixGroups(item('kalsiyum-nitrat'));
    const rows = fertMixRows(g.no);
    const npkRows = rows.filter((r) => r.key.startsWith('npk:'));
    expect(npkRows).toHaveLength(1);
    expect(npkRows[0]?.item).toBeNull();
    expect(npkRows[0]?.names).toContain('16-8-24');
    expect(rows.find((r) => r.key === 'map')?.item?.id).toBe('map');
  });

  it('tek NPK kalırsa normal satırdır', () => {
    const rows = fertMixRows([{ item: item('npk-12-0-40'), reason: 'caMaybeSulfate' }]);
    expect(rows[0]?.item?.id).toBe('npk-12-0-40');
  });
});
