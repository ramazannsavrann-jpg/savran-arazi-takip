-- Faz 13 iptal (Ramazan, 2026-12-08): bayinin özel push mesajı özelliği kaldırıldı.
-- Fonksiyon silinir; plan bildirimleri (Faz 11) aynen çalışır. Canlıda gönderilmiş mesaj kaydı yoktur.
drop function if exists public.send_dealer_message(uuid, text);
