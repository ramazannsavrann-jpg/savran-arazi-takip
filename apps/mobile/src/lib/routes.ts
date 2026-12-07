import type { AppRole } from '@savran/shared';

/** Rolün ana ekranı. */
export const HOME: Record<AppRole, '/dealer/plans' | '/farmer/plans'> = {
  dealer: '/dealer/plans',
  farmer: '/farmer/plans',
};
