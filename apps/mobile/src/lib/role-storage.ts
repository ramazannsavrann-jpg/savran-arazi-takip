import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAppRole, type AppRole } from '@savran/shared';

const KEY = 'savran.role';
/** İlk ekranda "çalışanıyım" seçildiyse '1' (rol yine bayi; yalnız kayıt ekranını belirler). */
const EMPLOYEE_KEY = 'savran.role.employee';

/** Girişte seçilen rol cihazda hatırlanır. Yalnızca arayüzü belirler; yetki sunucuda. */
export async function loadRole(): Promise<AppRole | null> {
  const value = await AsyncStorage.getItem(KEY);
  return isAppRole(value) ? value : null;
}

export async function saveRole(role: AppRole): Promise<void> {
  await AsyncStorage.setItem(KEY, role);
}

export async function loadEmployeeEntry(): Promise<boolean> {
  return (await AsyncStorage.getItem(EMPLOYEE_KEY)) === '1';
}

export async function saveEmployeeEntry(on: boolean): Promise<void> {
  if (on) await AsyncStorage.setItem(EMPLOYEE_KEY, '1');
  else await AsyncStorage.removeItem(EMPLOYEE_KEY);
}

export async function clearRole(): Promise<void> {
  await AsyncStorage.removeItem(EMPLOYEE_KEY);
  await AsyncStorage.removeItem(KEY);
}
