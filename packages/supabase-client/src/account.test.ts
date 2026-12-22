import { describe, expect, it, vi } from 'vitest';
import { deleteMyAccountWithApple, hasAppleSignIn } from './account';

const client = (invoke: () => Promise<unknown>, rpcError: { message: string } | null = null) => {
  const rpc = vi.fn(async () => ({ error: rpcError }));
  return { c: { functions: { invoke }, rpc } as never, rpc };
};

describe('Apple ile girişte hesap silme', () => {
  it('Apple bağlantısını tanır', () => {
    expect(hasAppleSignIn({ app_metadata: { providers: ['email', 'apple'] } })).toBe(true);
    expect(hasAppleSignIn({ app_metadata: { providers: ['google'] } })).toBe(false);
    expect(hasAppleSignIn(null)).toBe(false);
  });
  it('işlev silerse ikinci kez silmez', async () => {
    const { c, rpc } = client(async () => ({ data: { ok: true, appleRevoked: true }, error: null }));
    expect(await deleteMyAccountWithApple(c, 'kod')).toEqual({ ok: true, appleRevoked: true });
    expect(rpc).not.toHaveBeenCalled();
  });
  it('bayi adı yanlışsa silmez', async () => {
    const { c, rpc } = client(async () => ({
      data: { ok: false, error: 'confirm_name_mismatch' },
      error: null,
    }));
    expect(await deleteMyAccountWithApple(c, 'kod', 'x')).toEqual({
      ok: false,
      error: 'confirm_name_mismatch',
    });
    expect(rpc).not.toHaveBeenCalled();
  });
  it('işleve ulaşılamazsa hesap yine silinir', async () => {
    const { c, rpc } = client(async () => ({ data: null, error: new Error('404') }));
    expect(await deleteMyAccountWithApple(c, 'kod', 'Bayi')).toEqual({ ok: true, appleRevoked: false });
    expect(rpc).toHaveBeenCalledWith('delete_my_account', { p_confirm_name: 'Bayi' });
  });
});
