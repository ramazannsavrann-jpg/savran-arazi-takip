import { tr } from '@savran/i18n';
import { formatAreaNumber } from '@savran/shared';
import type { Field } from '@savran/supabase-client';
import { CropBox } from './CropImage';
import { ListCard } from './ListCard';

/** Arazi satırı: yaprak simgesi, ad, ekili ürün · alan, isteğe bağlı ek satır. */
export function FieldCard({ field, onPress, extra }: { field: Field; onPress?: () => void; extra?: string }) {
  const meta = [field.crop, field.areaDecare ? tr.fields.areaShort(formatAreaNumber(field.areaDecare)) : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <ListCard
      onPress={onPress}
      lead={<CropBox crop={field.crop} size={40} style={{ width: 56, height: 56, borderRadius: 14 }} />}
      title={field.name}
      lines={[meta, extra]}
    />
  );
}
