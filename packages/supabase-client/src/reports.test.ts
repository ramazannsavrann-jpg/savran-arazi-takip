import { setFormats } from '@savran/shared';
import { langFormats, setLang } from '@savran/i18n';
import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it } from 'vitest';
import type { Database } from './database.types';
import { getDealerReport } from './reports';

const plan = {
  id: 'p1',
  farmer: 'Ali',
  field: 'Sera',
  guest: false,
  at: '2026-12-25T10:00:00Z',
  by: null,
  written: true,
  shared_by: null,
  cancelled: false,
  cancelled_by: null,
  products: ['Humik asit', 'Benim Ürünüm'],
};
const client = {
  rpc: async () => ({ data: { people: [], fields: [], visits: [], plans: [plan] }, error: null }),
} as unknown as SupabaseClient<Database>;
const names = async () => (await getDealerReport(client, 'd', '2026-12-01', '2026-12-31')).plans[0]!.products;

describe('getDealerReport', () => {
  afterEach(() => {
    setLang('tr');
    setFormats(langFormats());
  });

  it('gübre adları seçili dilde; bayinin kendi ürünü aynen', async () => {
    expect(await names()).toEqual(['Humik asit', 'Benim Ürünüm']);
    setLang('en');
    setFormats(langFormats());
    expect(await names()).toEqual(['Humic acid', 'Benim Ürünüm']);
  });
});
