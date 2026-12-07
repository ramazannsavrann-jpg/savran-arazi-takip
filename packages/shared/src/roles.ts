/** Uygulama girişinde seçilen rol. Yalnızca arayüzü belirler; yetki sunucuda (RLS). */
export const APP_ROLES = ['dealer', 'farmer'] as const;
export type AppRole = (typeof APP_ROLES)[number];

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === 'string' && (APP_ROLES as readonly string[]).includes(value);
}
