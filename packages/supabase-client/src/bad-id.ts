/** Bozuk bağlantı: kimlik biçimi geçersiz (22P02). Kayıt yok demektir, bağlantı sorunu değil. */
export const isBadId = (error: { code?: string }) => error.code === '22P02';
