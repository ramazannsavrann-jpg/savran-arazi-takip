import type { AppRole } from '@savran/shared';

/** Rolün ana ekranı. */
export const HOME: Record<AppRole, '/dealer/home' | '/farmer/plans'> = {
  dealer: '/dealer/home',
  farmer: '/farmer/plans',
};
