import { describe, expect, it } from 'vitest';
import { classifyAudit } from './audit';

const dealer = (from: string, to: string) => ({
  action: 'update',
  targetTable: 'dealers',
  details: { old: { name: 'Yılmaz Tarım', status: from }, new: { name: 'Yılmaz Tarım', status: to } },
});

describe('erişim kaydı sınıflandırma', () => {
  it('bayi durumları', () => {
    expect(classifyAudit(dealer('pending', 'active'))).toEqual({
      kind: 'dealer_approved',
      name: 'Yılmaz Tarım',
    });
    expect(classifyAudit(dealer('pending', 'rejected')).kind).toBe('dealer_rejected');
    expect(classifyAudit(dealer('active', 'suspended')).kind).toBe('dealer_suspended');
    expect(classifyAudit(dealer('suspended', 'active')).kind).toBe('dealer_reactivated');
    expect(classifyAudit(dealer('active', 'active')).kind).toBe('dealer_updated');
  });
  it('ürünler', () => {
    const p = (action: string, o: object | null, n: object | null) => ({
      action,
      targetTable: 'products',
      details: { old: o, new: n },
    });
    expect(classifyAudit(p('insert', null, { display_name: 'Bor', is_active: true }))).toEqual({
      kind: 'product_added',
      name: 'Bor',
    });
    expect(
      classifyAudit(
        p('update', { display_name: 'Bor', is_active: true }, { display_name: 'Bor', is_active: false }),
      ).kind,
    ).toBe('product_removed');
    expect(
      classifyAudit(
        p('update', { display_name: 'Bor', is_active: false }, { display_name: 'Bor', is_active: true }),
      ).kind,
    ).toBe('product_restored');
    expect(
      classifyAudit(
        p('update', { display_name: 'Bor', is_active: true }, { display_name: 'Bor %11', is_active: true }),
      ),
    ).toEqual({ kind: 'product_updated', name: 'Bor %11' });
  });
  it('bilinmeyen kayıt ve bozuk ayrıntı', () => {
    expect(classifyAudit({ action: 'delete', targetTable: 'x', details: null })).toEqual({
      kind: 'other',
      action: 'delete',
      table: 'x',
    });
    expect(classifyAudit({ action: 'update', targetTable: 'dealers', details: 'bozuk' })).toEqual({
      kind: 'dealer_updated',
      name: '',
    });
  });

  it('abonelik', () => {
    const row = { kind: 'yearly', starts_on: '2026-12-08', ends_on: '2027-12-07' };
    expect(
      classifyAudit({
        action: 'insert',
        targetTable: 'dealer_subscriptions',
        details: { old: null, new: row },
      }),
    ).toEqual({ kind: 'subscription_added', plan: 'yearly', from: '2026-12-08', to: '2027-12-07' });
    expect(
      classifyAudit({
        action: 'delete',
        targetTable: 'dealer_subscriptions',
        details: { old: row, new: null },
      }).kind,
    ).toBe('subscription_removed');
    const setting = (a: boolean, b: boolean) => ({
      action: 'update',
      targetTable: 'app_settings',
      details: { old: { subscriptions_enforced: a }, new: { subscriptions_enforced: b } },
    });
    expect(classifyAudit(setting(false, true)).kind).toBe('subscriptions_on');
    expect(classifyAudit(setting(true, false)).kind).toBe('subscriptions_off');
  });
});

describe('sponsor kayıtları (KARARLAR 74)', () => {
  it('ekle / aç / kapat Türkçe türlere çevrilir', () => {
    expect(
      classifyAudit({
        action: 'insert',
        targetTable: 'sponsors',
        details: { new: { name: 'Örnek', is_active: false } },
      }),
    ).toEqual({ kind: 'sponsor_added', name: 'Örnek' });
    expect(
      classifyAudit({
        action: 'update',
        targetTable: 'sponsors',
        details: { old: { name: 'Örnek', is_active: false }, new: { name: 'Örnek', is_active: true } },
      }),
    ).toEqual({ kind: 'sponsor_on', name: 'Örnek' });
    expect(
      classifyAudit({
        action: 'update',
        targetTable: 'sponsors',
        details: { old: { name: 'Örnek', is_active: true }, new: { name: 'Örnek', is_active: false } },
      }),
    ).toEqual({ kind: 'sponsor_off', name: 'Örnek' });
  });
});
