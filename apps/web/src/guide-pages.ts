/**
 * Rehber sayfaları (yalnız Türkçe): aramalarda sorulan sorular (KARARLAR 120). Yazılar docs/rehber/<slug>.md;
 * scripts/build-guide.mjs düz HTML'e çevirir → /rehber/ ve /rehber/<slug>.
 */
export const GUIDE_TITLE = 'Rehber';
export const GUIDE_PAGES = [
  {
    slug: 'gubre-bayisi-icin-program',
    title: 'Gübre bayisi için program seçerken nelere bakılır?',
    description:
      'Stok ve veresiye için ayrı, arazideki iş için ayrı program gerekir. Gübre bayileri ve zirai danışmanlar için kontrol listesi.',
  },
  {
    slug: 'ciftci-ve-arazi-takibi',
    title: 'Çiftçi ve arazi takibi nasıl yapılır?',
    description:
      'Hangi bilgiler yazılmalı, hangi araziye önce gidilmeli, defter mi uygulama mı? Bayi/zirai danışman için kısa rehber.',
  },
  {
    slug: 'sera-gubreleme-plani-nasil-yazilir',
    title: 'Sera gübreleme planı nasıl yazılır?',
    description:
      'Analizden sulamalara bölmeye, dekar başına miktardan karışım kontrolüne altı adımda sera gübreleme planı yazma.',
  },
  {
    slug: 'ayni-tanka-konmayan-gubreler',
    title: 'Hangi gübreler aynı tanka konmaz?',
    description:
      'Kalsiyum nitrat MAP ile karışır mı? Aynı tanka konmayan gübreler tablosu, A ve B tankı ayrımı ve kavanoz testi.',
  },
  {
    slug: 'gubreleme-planini-ciftciye-gonderme',
    title: 'Gübreleme planı çiftçiye WhatsApp’tan nasıl gönderilir?',
    description:
      'Çiftçinin karıştırmayacağı mesaj örneği, sık yapılan hatalar ve plan değişince ne yapılacağı.',
  },
] as const;
export const guidePath = (slug = ''): string => `/rehber/${slug}`;
