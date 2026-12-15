# Hesap silme — kurallar, akış tasarımı ve web sayfası metni

**Durum (2026-12-15): YAPILDI** — KARARLAR 75, migration `hesap_silme`, uygulama `delete-account.tsx`, web `/hesap-sil`. Silme Edge Function yerine veritabanı fonksiyonuyla (`delete_my_account`) tek işlemde yapılıyor. Aşağısı onaylanan tasarım. Mağaza başvurusundan önce yapılması zorunlu (Apple 5.1.1(v), Google Play kullanıcı verisi politikası).

## Mağaza kuralları (özet)

- **Apple:** Hesap oluşturulabilen uygulama, hesabın uygulama içinden silinmesini başlatma imkânı vermeli. Seçenek kolay bulunmalı (genelde hesap ayarlarında). Yalnız "dondurma / pasif yapma" yeterli değil. Kişiyi telefon etmeye veya e-posta atmaya yönlendirmek, yalnız sıkı düzenlenen sektörlerde (bankacılık vb.) kabul ediliyor — bizim için uygulama içinde tam silme gerekir.
- **Google Play:** (1) Uygulama içinden hesap ve ilişkili verinin silinmesi, (2) uygulamayı yeniden kurmadan kullanılabilecek **web bağlantısı** — bu bağlantı Play Console'daki Veri güvenliği formuna yazılır ve mağaza sayfasında görünür. Hesap silinince ilişkili kullanıcı verisi de silinmeli.

## Süreler

| Yol | Ne zaman silinir |
|---|---|
| Uygulamada "Hesabımı sil" veya web `/hesap-sil` | **Hemen** (aynı anda) |
| Yedeklerdeki kopyalar | En geç **7 gün** (Supabase Pro günlük yedek, 7 gün saklama; ücretsiz planda yedek yok) |
| KVKK m.13 e-posta başvurusu (kvkk@aisaasavran.com) | En geç **30 gün** (Kanun ve Silme Yönetmeliği m.12) |
| Süresi dolan kayıtların resen silinmesi (güvenlik kayıtları vb.) | En geç **6 ayda bir** periyodik imha |

## Kim silinince ne olur (öneri — Ramazan onaylayacak)

| Hesap türü | Silinen | Kalan (neden) |
|---|---|---|
| **Çiftçi** | Giriş hesabı (`auth.users`), `profiles`, bildirim jetonları, bildirimler, bayilerle bağlantıları (`farmer_links`), varsa çalışan davetleri | Bayinin kendi defterindeki çiftçi kaydı, araziler ve planlar **bayinin verisidir** (veri sorumlusu bayi) — silinmez, yalnız "Uygulamaya bağlı" bağı kopar. Çiftçi bunların silinmesini bayisinden ister. Bu ayrım silme ekranında açıkça yazar. |
| **Çalışan** | Giriş hesabı, `profiles`, jetonlar, bildirimler, üyelik (`dealer_members`), davetler | Yazdığı planlar ve ziyaretler bayide kalır; "Yazan" alanı **"Silinmiş kullanıcı"** olur (kişisel veri kalmaz: `created_by` vb. NULL ya da sabit "silinmiş" kimliği). |
| **Bayi sahibi** (bayide başka sahip yoksa) | Kendi hesabı **ve bayinin bütün verisi**: bayi, çiftçiler, araziler, planlar, ziyaretler, bayi ürünleri, bağlantı kodları, abonelik kayıtları hariç (aşağıda) | Abonelik/fatura kayıtları vergi mevzuatı gereği saklanır (kişisel veri en aza indirilir). Bağlı çiftçilerin ve çalışanların **hesapları silinmez**, yalnız bu bayiyle bağları kopar. |
| **Platform yöneticisi** | Uygulamadan silinemez (yönetici panelinden) | — |

Ek kurallar:
- Silme **onaylıdır**: "Hesabımı sil" → açıklama ekranı (neler silinir, neler bayide kalır) → kırmızı **"Evet, hesabımı kalıcı olarak sil"**. Bayi sahibi için ek adım: bayi adını kutuya yazarak onay (yanlışlıkla bütün bayiyi silmemek için).
- Silme **hemen** yapılır (sunucuda, `security definer` fonksiyon veya Edge Function; service_role anahtarı mobilde yok). Supabase Auth kullanıcısını silmek için Edge Function (`auth.admin.deleteUser`) gerekir.
- Yedeklerde kalan kopyalar yedek saklama süresi (Pro: 7 gün) dolunca kendiliğinden kalkar — gizlilik metninde yazılı.
- Aynı e-postayla sonra yeniden kayıt olunabilir (yeni üye numarası verilir; eski numara tekrar kullanılmaz — CLAUDE.md §5).
- Silme işlemi `admin_audit_log`'a kişisel veri içermeden yazılır (ör. "hesap silindi, tür: çalışan").

## Uygulama içi akış (öneri)

**Yer:** Diğer → Hesabım (bayi/çalışan) · Profil (çiftçi) → en altta küçük kırmızı **"Hesabımı sil"** bağlantısı (Çıkış yap'ın altında).

Ekran metinleri (taslak):

- Başlık: **Hesabımı sil**
- Çiftçi: *"Hesabınız ve uygulamadaki bağlantılarınız kalıcı olarak silinir. Bayinizin sizin için tuttuğu kayıtlar (araziler, gübreleme planları) bayinizin defterinde kalır; silinmesini bayinizden isteyebilirsiniz."*
- Çalışan: *"Hesabınız kalıcı olarak silinir ve [Bayi adı] bayisinden ayrılırsınız. Yazdığınız planlar bayide "Silinmiş kullanıcı" adıyla kalır."*
- Bayi sahibi: *"Hesabınızla birlikte [Bayi adı] bayisinin bütün kayıtları (çiftçiler, araziler, gübreleme planları, ziyaretler) kalıcı olarak silinir. Çalışanlarınızın ve çiftçilerinizin hesapları silinmez. Bu işlem geri alınamaz."* + kutu: *"Onaylamak için bayi adını yazın"*
- Düğmeler: kırmızı **"Evet, hesabımı kalıcı olarak sil"** · **"Vazgeç"**
- Sonuç: *"Hesabınız silindi."* → giriş ekranı.

## Web silme sayfası — `arazi.aisaasavran.com/hesap-sil`

Play'in istediği bağlantı. İki yol:
1. **Giriş yaparak sil:** Kişi e-posta + şifre (veya Google) ile girer → uygulamadaki akışın aynısı.
2. **Giriş yapamıyorsa:** e-posta adresini yazar → o adrese 6 haneli doğrulama kodu gider → kod girilince silme açıklaması ve onay.

Sayfa metni (taslak):

> **Savran Arazi Takip — Hesap ve veri silme**
>
> Hesabınızı ve hesabınıza bağlı kişisel verilerinizi bu sayfadan silebilirsiniz. Uygulamayı yeniden yüklemeniz gerekmez.
>
> **Silinenler:** ad soyad, e-posta, telefon, üye numarası, bildirim ayarları ve bayilerle olan bağlantılarınız. Bayi sahibiyseniz bayinizin bütün kayıtları da silinir.
> **Kalanlar:** Bayinizin sizin için tuttuğu kayıtlar bayinizin sorumluluğundadır ve bayinizde kalır — silinmesini bayinizden isteyebilirsiniz. Yasal olarak saklamamız gereken fatura/abonelik kayıtları mevzuattaki süre kadar saklanır.
> **Ne zaman:** Hesabınız hemen silinir; yedeklerdeki kopyalar en geç [7] gün içinde kendiliğinden kalkar.
>
> Sorunuz için: kvkk@aisaasavran.com

## Testler (yapılırken)

- pgTAP: her rol için silme sonrası kalan/silinen satırlar; başka bayinin verisine dokunulmadığı; sahibin bayisi silinince çiftçi/çalışan hesaplarının durduğu.
- Entegrasyon: silinen kullanıcı giriş yapamaz; aynı e-postayla yeniden kayıt yeni üye no alır.
- e2e: çiftçi, çalışan ve bayi sahibi silme akışları (onay adımları dahil).
