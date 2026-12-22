/** Uygulama girişinde seçilen rol. Yalnızca arayüzü belirler; yetki sunucuda (RLS). */
export const APP_ROLES = ['dealer', 'farmer'] as const;
export type AppRole = (typeof APP_ROLES)[number];

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === 'string' && (APP_ROLES as readonly string[]).includes(value);
}

/** Bayideki rol. Ortak (partner) sahip gibi yönetir; ortak yapmak ve ortağı çıkarmak yalnız sahibindir (KARARLAR 103). */
export type DealerRole = 'owner' | 'partner' | 'employee';

/** Çalışanlar, bayi bilgileri, harita renkleri ve abonelik: sahip ya da ortak. */
export function managesDealer(role: DealerRole | null | undefined): boolean {
  return role === 'owner' || role === 'partner';
}
