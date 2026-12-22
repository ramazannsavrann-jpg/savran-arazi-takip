import { showsPesticides } from '@savran/shared';
import { useMyDealers } from './dealers';
import { deviceCountry } from './device-region';

/** Çiftçide İlaç Bilgisi sekmesi görünsün mü (KARARLAR 84). Bayiler okunana kadar telefonun ülkesine bakılır. */
export function usePesticidesShown(): boolean {
  const dealers = useMyDealers();
  const countries = (dealers ?? []).flatMap((d) => (d.country ? [d.country] : []));
  return showsPesticides(countries, deviceCountry());
}
