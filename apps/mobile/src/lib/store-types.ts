import type { StorePlanKind, StoreSaving } from '@savran/shared';
import type { StoreSyncError } from '@savran/supabase-client';

export type StorePlan = { id: string; kind: StorePlanKind; price: string; saving: StoreSaving | null };
export type StoreMessage =
  | { kind: 'info'; text: 'bought' | 'restored' | 'restoreNone' }
  | { kind: 'error'; text: StoreSyncError | 'purchase' };

export type StoreHook = {
  /** web: buradan alınmaz; update: bu sürümde ödeme modülü yok; failed: mağazaya ulaşılamadı. */
  state: 'loading' | 'ready' | 'failed' | 'update' | 'web';
  plans: StorePlan[];
  busy: string | null;
  message: StoreMessage | null;
  buy: (planId: string) => Promise<void>;
  restore: () => Promise<void>;
  reload: () => void;
  manage: () => Promise<void>;
};
