import { HOME_COUNTRY, showsPesticides } from '@savran/shared';
import { useEffect } from 'react';
import { useAuth } from './auth';
import { useMyDealers } from './dealers';
import { deviceCountry } from './device-region';
import { useLanguage } from './language';

/** Çiftçide İlaç Bilgisi sekmesi görünsün mü (KARARLAR 84). Bayiler okunana kadar telefonun ülkesine bakılır. */
export function usePesticidesShown(): boolean {
  const dealers = useMyDealers();
  const countries = (dealers ?? []).flatMap((d) => (d.country ? [d.country] : []));
  // Alan birimi de aynı ülkeye göre: bayilerden biri Türkiye'deyse dekar (KARARLAR 107).
  const { setCountry } = useLanguage();
  const { role } = useAuth();
  const country = countries.includes(HOME_COUNTRY) ? HOME_COUNTRY : countries[0];
  useEffect(() => {
    // Bayi rolünde ülke kendi bayisinden gelir (dealer-status); başka bayinin çiftçisi olması bunu değiştirmez.
    if (country && role === 'farmer') setCountry(country);
  }, [country, role, setCountry]);
  return showsPesticides(countries, deviceCountry());
}
