import type { AppRole } from '@savran/shared';
import { router } from 'expo-router';
import { HOME } from './routes';

/** Alt menü ekranlarındaki "‹ Geri": bir önceki ekrana; önceki ekran yoksa rolün ana ekranına. */
export const tabBack = (role: AppRole) => () =>
  router.canGoBack() ? router.back() : router.replace(HOME[role]);
