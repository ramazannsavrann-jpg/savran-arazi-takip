import type { StoreHook } from './store-types';

const nothing = async () => {};
const WEB: StoreHook = {
  state: 'web',
  plans: [],
  busy: null,
  message: null,
  buy: nothing,
  restore: nothing,
  reload: () => {},
  manage: nothing,
};

/** Bu cihazın mağazası (web'de yok). */
export const DEVICE_STORE: 'apple' | 'google' | null = null;

/** Web'de satış yok (KARARLAR 82); yalnız durum gösterilir. */
export function useStore(_dealerId: string | undefined, _enabled: boolean, _onActive: () => void): StoreHook {
  return WEB;
}
