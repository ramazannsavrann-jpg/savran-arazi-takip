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
});
