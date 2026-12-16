import { createSharedLoad } from '@savran/shared';
import { getMyDealerMemberships } from '@savran/supabase-client';
import { getSupabase } from './supabase';

/** Kullanıcının bayi üyelikleri: her ekran ayrı ayrı sormaz, aynı anda isteyenler tek isteği paylaşır. */
export const dealerMemberships = createSharedLoad((userId) => getMyDealerMemberships(getSupabase(), userId));
