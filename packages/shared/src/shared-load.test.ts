import { describe, expect, it } from 'vitest';
import { createSharedLoad } from './shared-load';

function controlled() {
  const calls: { key: string; resolve: (v: string) => void; reject: (e: Error) => void }[] = [];
  const shared = createSharedLoad<string>(
    (key) => new Promise((resolve, reject) => calls.push({ key, resolve, reject })),
  );
  return { calls, shared };
}

describe('createSharedLoad', () => {
  it('aynı anda gelen istekler tek isteğe iner', async () => {
    const { calls, shared } = controlled();
    const a = shared.load('u1');
    const b = shared.load('u1');
    expect(calls).toHaveLength(1);
    calls[0]!.resolve('x');
    expect(await Promise.all([a, b])).toEqual(['x', 'x']);
    expect(shared.peek('u1')).toBe('x');
  });

  it('iki kullanıcının bilgisi karışmaz', async () => {
    const { calls, shared } = controlled();
    const a = shared.load('u1');
    const b = shared.load('u2');
    calls[0]!.resolve('bir');
    calls[1]!.resolve('iki');
    await Promise.all([a, b]);
    expect([shared.peek('u1'), shared.peek('u2'), shared.peek('u3')]).toEqual(['bir', 'iki', undefined]);
  });

  it('fresh süren isteğe katılmaz; geç gelen eski cevap yeniyi ezmez', async () => {
    const { calls, shared } = controlled();
    const old = shared.load('u1');
    const fresh = shared.load('u1', { fresh: true });
    expect(calls).toHaveLength(2);
    calls[1]!.resolve('yeni');
    await fresh;
    calls[0]!.resolve('eski');
    await old;
    expect(shared.peek('u1')).toBe('yeni');
  });

  it('hata belleği bozmaz, sonraki istek yeniden gider', async () => {
    const { calls, shared } = controlled();
    const first = shared.load('u1');
    calls[0]!.resolve('x');
    await first;
    const bad = shared.load('u1');
    calls[1]!.reject(new Error('ağ'));
    await expect(bad).rejects.toThrow('ağ');
    expect(shared.peek('u1')).toBe('x');
    void shared.load('u1');
    expect(calls).toHaveLength(3);
  });
});
