# Kişisel Verilerin Korunması Hakkında Aydınlatma Metni

*6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") m.10 ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca hazırlanmıştır.*
*Son güncelleme: [DOLDURULACAK]*

> Taslak notu: Bu metin **yalnız aydınlatma** içindir; açık rıza istemez. KVKK Kurulu'nun 2026/347 sayılı İlke Kararı, aydınlatma metni ile açık rıza metninin ayrı düzenlenmesi gerektiğini hatırlatıyor. Aşağıdaki işlemelerin hiçbiri açık rızaya dayanmıyor; bu nedenle ayrı bir açık rıza metni önerilmedi. Avukat kontrolünde değişebilir.

## 1. Veri sorumlusu

Ramazan Savran (gerçek kişi; Savran Arazi Takip kurucusu) ("Savran Arazi Takip")
Adres: Kumluca / Antalya [DOLDURULACAK: mahalle, sokak, kapı no — yazılı başvuru için açık adres gerekir] · E-posta: kvkk@aisaasavran.com

**Önemli ayrım:** Bayi ve danışmanların ("Bayi") uygulamaya kendi müşterileri hakkında girdiği bilgiler (çiftçi adı-telefonu, arazi, konum, gübreleme planı, ziyaret) bakımından **veri sorumlusu ilgili Bayi'dir**; Savran Arazi Takip bu verileri Bayi adına ve onun talimatıyla işleyen **veri işleyendir**. Bu metin, Savran Arazi Takip'in kendi veri sorumlusu olduğu işlemeleri (kullanıcı hesapları vb.) anlatır.

## 2. İşlenen kişisel veriler, amaçlar ve hukuki sebepler

| Veri kategorisi | Veriler | Amaç | Hukuki sebep (KVKK m.5/2) |
|---|---|---|---|
| Kimlik | Ad soyad, üye numarası | Hesap oluşturma ve yönetme; kullanıcının bayide / çiftçi olarak tanınması | (c) sözleşmenin kurulması ve ifası |
| İletişim | E-posta, isteğe bağlı telefon; bayi telefonu, il, ilçe | Giriş, e-posta doğrulama, şifre sıfırlama, destek; bayi başvurusunun değerlendirilmesi | (c) sözleşmenin kurulması ve ifası |
| Müşteri işlem | Kullanıcının oluşturduğu kayıtlar (planlar, ziyaretler, paylaşım zamanları), çalışan davetleri, bağlantı kodları | Uygulamanın temel hizmetinin sunulması | (c) sözleşmenin ifası |
| Konum | Arazinin enlem-boylamı (yalnız "Konumu belirle"ye basınca alınır) | Arazinin haritada gösterilmesi ve yol tarifi | (c) sözleşmenin ifası |
| İşlem güvenliği | Şifrenin karma değeri, giriş kayıtları, bağlantı kodu denemeleri, yönetici işlem kayıtları, bildirim cihaz jetonu, IP adresi (sunucu kayıtları) | Hesap güvenliği, kötüye kullanımın önlenmesi, bildirim gönderimi | (f) meşru menfaat; (ç) hukuki yükümlülük (5651 s. Kanun kapsamında gerekiyorsa) |
| Finans | Bayi abonelik kayıtları (dönem, tutar) | Aboneliğin yönetilmesi, faturalama | (c) sözleşmenin ifası; (ç) hukuki yükümlülük (vergi mevzuatı) |

"Google ile giriş" seçilirse ad ve e-posta Google'dan alınır; amaç ve hukuki sebep yukarıdaki "Kimlik/İletişim" satırıyla aynıdır.

## 3. Toplama yöntemi

Veriler uygulamaya ve web sitesine sizin veya bayinizin girdiği bilgilerle, telefonunuzdan (konum yalnız düğmeye basınca; bildirim jetonu izin verirseniz) ve sunucu kayıtlarıyla **elektronik ortamda, otomatik ve kısmen otomatik yollarla** toplanır.

## 4. Kimlere aktarılır

- **Bayi ve çalışanları / çiftçi:** Uygulamanın işleyişi gereği, ilgili kullanıcıların yetkisi kadar (ör. çiftçi bayisinin gönderdiği planı görür; bayi kendi çalışan listesini görür).
- **Hizmet sağlayıcılar (veri işleyenler):** Supabase (veritabanı ve kimlik doğrulama; sunucular Almanya/Frankfurt), Resend (e-posta gönderimi), Expo, Google (Firebase Cloud Messaging) ve Apple (APNs) (bildirim iletimi), Cloudflare (web barındırma), OpenFreeMap ve unpkg (harita karoları ve harita kütüphanesi).
- **Yetkili kamu kurum ve kuruluşları:** Kanunen zorunlu hâllerde.

**Yurt dışına aktarım:** Uygulamanın çalışması için kullandığımız bazı hizmet sağlayıcıların sunucuları veya şirket merkezleri Türkiye dışındadır. Kişisel verileriniz, KVKK'nın 9. maddesine ve Kişisel Verilerin Yurt Dışına Aktarılmasına İlişkin Usul ve Esaslar Hakkında Yönetmelik'e uygun olarak, yalnız aşağıdaki amaçlar için gerekli olduğu kadar aktarılır:

| Alıcı (veri işleyen) | Ülke | Aktarılan veri | Amaç |
|---|---|---|---|
| Supabase (Amazon Web Services altyapısı) | Almanya (Frankfurt); şirket ABD/Singapur | Uygulamadaki bütün hesap ve kullanım verileri | Veritabanı, kullanıcı girişi |
| Resend | ABD | Ad, e-posta adresi | Doğrulama ve şifre e-postalarının gönderilmesi |
| Expo, Google (Firebase Cloud Messaging), Apple (APNs) | ABD | Bildirim cihaz jetonu, bildirim başlığı ve metni | Bildirimlerin telefonunuza iletilmesi |
| Cloudflare | ABD ve küresel sunucular | IP adresi, web sitesi trafiği | Web sitesinin barındırılması ve korunması |
| Google (yalnız "Google ile giriş" seçilirse) | ABD | Ad, e-posta | Kimlik doğrulama |

Aktarımlarda Kanun'un 9. maddesinde sayılan uygun güvencelerden **Kişisel Verileri Koruma Kurulu'nca ilan edilen standart sözleşme** kullanılır ve sözleşme imzalandıktan sonra **5 iş günü içinde Kurum'a bildirilir**; Kurul'un yeterlilik kararı bulunan ülkeler için ayrıca güvence gerekmez. Standart sözleşmenin kurulamadığı istisnai ve arızi durumlarda Kanun'un 9/6. maddesindeki hâllere (ör. sizinle aramızdaki sözleşmenin ifası için aktarımın zorunlu olması) dayanılabilir.

## 5. Saklama süresi

- Hesap verileri hesap açık olduğu sürece saklanır.
- **Uygulamadan veya web sayfasından hesap silme:** hesap ve kişisel veriler **hemen** silinir; yedeklerdeki kopyalar en geç **7 gün** içinde kendiliğinden silinir.
- **KVKK m.13 kapsamında e-postayla yapılan silme ve diğer başvurular:** talebin niteliğine göre en kısa sürede, en geç **30 gün** içinde sonuçlandırılır.
- Güvenlik kayıtları 1 yıl saklanır; süresi dolanlar en geç 6 ayda bir yapılan periyodik imhada silinir.
- Finans/abonelik kayıtları vergi mevzuatındaki süre (10 yıl) kadar saklanır.

## 6. Haklarınız (KVKK m.11)

Kişisel verinizin işlenip işlenmediğini öğrenme; işlenmişse bilgi talep etme; işlenme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme; yurt içinde/yurt dışında aktarıldığı üçüncü kişileri bilme; eksik veya yanlış işlenmişse düzeltilmesini isteme; KVKK m.7 çerçevesinde silinmesini veya yok edilmesini isteme; düzeltme/silme işlemlerinin aktarılan üçüncü kişilere bildirilmesini isteme; münhasıran otomatik sistemlerle analiz edilmesi nedeniyle aleyhinize bir sonuç çıkmasına itiraz etme; kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme.

**Başvuru:** kvkk@aisaasavran.com adresine (uygulamada kayıtlı e-posta adresinizden), kimliğinizi doğrulayacak bilgilerle (ad soyad, uygulamadaki e-posta adresiniz, talebiniz) yazabilirsiniz. Başvurular en geç **30 gün** içinde ücretsiz sonuçlandırılır (işlem ayrıca bir maliyet gerektirirse Kurul'un belirlediği tarife uygulanabilir).

Bayinizin sizin hakkınızda girdiği bilgiler için veri sorumlusu bayinizdir; talebinizi bayinize iletebilir ya da bize yazabilirsiniz — biz bayinize ileteriz.
