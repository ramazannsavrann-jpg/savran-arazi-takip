import { describe, expect, it, vi } from 'vitest';
import { createTtlCache } from './ttl-cache';

describe('createTtlCache', () => {
  it('süre dolana kadar yeniden istemez, dolunca ister', async () => {
    let t = 0;
    const fetcher = vi.fn(async (k: string) => `${k}-${t}`);
    const c = createTtlCache(fetcher, 1000, () => t);
    expect(await c.get('a')).toBe('a-0');
    t = 999;
    expect(await c.get('a')).toBe('a-0');
    expect(fetcher).toHaveBeenCalledTimes(1);
    t = 1000;
    expect(await c.get('a')).toBe('a-1000');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('aynı anda gelen istekler tek isteğe katılır; anahtarlar ayrı', async () => {
    const fetcher = vi.fn(async (k: string) => k);
    const c = createTtlCache(fetcher, 1000);
    const [x, y, z] = await Promise.all([c.get('a'), c.get('a'), c.get('b')]);
    expect([x, y, z]).toEqual(['a', 'a', 'b']);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('clear sonrası yeniden ister; süren eski istek belleğe yazılmaz', async () => {
    let release: (v: string) => void = () => undefined;
    const fetcher = vi
      .fn<(k: string) => Promise<string>>()
      .mockImplementationOnce(() => new Promise((r) => (release = r)))
      .mockResolvedValue('yeni');
    const c = createTtlCache(fetcher, 60_000);
    const old = c.get('a');
    c.clear();
    release('eski');
    expect(await old).toBe('eski');
    expect(await c.get('a')).toBe('yeni');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('hata önbelleğe girmez', async () => {
    const fetcher = vi
      .fn<(k: string) => Promise<string>>()
      .mockRejectedValueOnce(new Error('ağ'))
      .mockResolvedValue('ok');
    const c = createTtlCache(fetcher, 60_000);
    await expect(c.get('a')).rejects.toThrow('ağ');
    expect(await c.get('a')).toBe('ok');
  });
});
