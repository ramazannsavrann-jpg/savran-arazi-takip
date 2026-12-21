export * from './client';
export type { SupabaseClient } from '@supabase/supabase-js';
/** Veritabanı tipleri: `npx supabase gen types typescript --local` ile üretilir (CI farkı denetler). */
export type { Database, Json, Tables, TablesInsert, TablesUpdate } from './database.types';
export * from './auth';
export type { Session } from '@supabase/supabase-js';
export * from './dealer';
export * from './farmers';
export * from './fields';
export * from './products';
export * from './plans';
export * from './visits';
export * from './linking';
export * from './admin';
export * from './subscription';
export * from './pesticides';
export * from './reports';
export * from './account';
export * from './sales';
