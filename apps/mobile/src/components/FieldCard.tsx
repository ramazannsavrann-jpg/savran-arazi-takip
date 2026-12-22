import { tr } from '@savran/i18n';
import { formatAreaNumber } from '@savran/shared';
import type { Field } from '@savran/supabase-client';
import { Lead, ListCard } from './ListCard';

/** Arazi satırı: yaprak simgesi, ad, ekili ürün · alan, isteğe bağlı ek satır. */
export function FieldCard({ field, onPress, extra }: { field: Field; onPress?: () => void; extra?: string }) {
  const meta = [field.crop, field.areaDecare ? tr.fields.areaShort(formatAreaNumber(field.areaDecare)) : null]
    .filter(Boolean)
    .join(' · ');
  return <ListCard onPress={onPress} lead={<Lead icon="leaf" />} title={field.name} lines={[meta, extra]} />;
}
