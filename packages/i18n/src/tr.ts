/**
 * Bütün arayüz metinleri burada (Türkçe). Ekranlara doğrudan metin yazılmaz.
 * Kural (CLAUDE.md §3): yasaklı terim kullanılmaz; doğru terim "Gübreleme Planlaması".
 */
export const tr = {
  appName: 'Savran Arazi Takip',
  roleSelect: {
    title: 'Hoş geldiniz',
    subtitle: 'Nasıl giriş yapmak istiyorsunuz?',
    dealer: 'Bayi girişi',
    dealerHint: 'Bayi sahibi ve çalışanlar',
    farmer: 'Çiftçi girişi',
    farmerHint: 'Gübreleme planlamalarınızı görün',
    changeRole: 'Rol değiştir',
  },
  dealerTabs: {
    farmers: 'Çiftçiler',
    visits: 'Ziyaret',
    plans: 'Planlar',
    map: 'Harita',
    more: 'Diğer',
  },
  farmerTabs: {
    plans: 'Planlarım',
    fields: 'Arazilerim',
    profile: 'Profil',
  },
  plan: {
    title: 'Gübreleme Planlaması',
    single: 'gübreleme planı',
    stage: (n: number) => `${n}. Sulama`,
    perDecare: '/dekar',
    shareWhatsApp: 'WhatsApp ile Paylaş',
    edit: 'Düzenle',
    cancelled: 'İptal Edilenler',
    status: {
      draft: 'Taslak',
      sent: 'Gönderildi',
      sharedWhatsApp: "WhatsApp'ta paylaşıldı",
      cancelled: 'İptal edildi',
    },
  },
  common: {
    back: 'Geri',
    comingSoon: 'Bu bölüm hazırlanıyor.',
  },
} as const;

export type Messages = typeof tr;
