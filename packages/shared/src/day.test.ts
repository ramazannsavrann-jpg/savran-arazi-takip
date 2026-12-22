import { afterEach, describe, expect, it } from 'vitest';
import {
  dayOfTimestamp,
  formatTrDateOfTimestamp,
  formatTrTimeOfTimestamp,
  pickDayZone,
  setDayZone,
} from './index';

afterEach(() => setDayZone(null));

describe('gün ve saat dilimi (KARARLAR 106)', () => {
  it("Türkiye'de her zaman İstanbul; yurt dışında telefonun dilimi", () => {
    expect(pickDayZone('TR', 'Europe/Kiev')).toBeNull(); // eski telefonda yanlış ayar
    expect(pickDayZone('DE', 'Europe/Istanbul')).toBeNull();
    expect(pickDayZone('BR', 'America/Sao_Paulo')).toBe('America/Sao_Paulo');
    expect(pickDayZone('BR', null)).toBeNull();
  });
  it('gün, tarih ve saat cihazın dilimine göre', () => {
    const ts = '2026-12-08T21:30:00Z';
    expect(dayOfTimestamp(ts)).toBe('2026-12-09');
    setDayZone('yurt-disi');
    const d = new Date(ts); // testin çalıştığı makinenin dilimi
    const p = (n: number) => String(n).padStart(2, '0');
    expect(dayOfTimestamp(ts)).toBe(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`);
    expect(formatTrTimeOfTimestamp(ts)).toBe(`${p(d.getHours())}:${p(d.getMinutes())}`);
    expect(formatTrDateOfTimestamp(ts)).toBe(`${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`);
  });
});
