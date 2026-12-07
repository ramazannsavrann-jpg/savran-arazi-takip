import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAppRole, type AppRole } from '@savran/shared';

const KEY = 'savran.role';

/** Girişte seçilen rol cihazda hatırlanır. Yalnızca arayüzü belirler; yetki sunucuda. */
export async function loadRole(): Promise<AppRole | null> {
  const value = await AsyncStorage.getItem(KEY);
  return isAppRole(value) ? value : null;
}

export async function saveRole(role: AppRole): Promise<void> {
  await AsyncStorage.setItem(KEY, role);
}

export async function clearRole(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
