// Müşteri gibi uçtan uca kontrol (Faz 16, KARARLAR 51).
// Her akış sıfırdan, gerçek kullanıcı sırasıyla: kayıt → e-posta kodu → bayi başvurusu → yönetici onayı →
// çalışan → çiftçi/arazi → gübreleme planı → çiftçi bağlantısı → gönder/düzenle/paylaş/iptal → çiftçi menüleri →
// web bayi görünümü → yönetici paneli → çalışan çıkarma. Aynı anda birden çok cihaz (canlı güncelleme).
// Gerekenler: temiz yerel Supabase (npx supabase db reset), uygulamanın web sürümü (8081) ve site (5173)
// yerel Supabase'e bağlı çalışır. Çalıştırma: npm run test:e2e   (ekran görüntüleri: e2e/sonuc/)
import { execSync } from 'node:child_process';
import { chromium } from 'playwright';

const OUT = process.env.E2E_OUT ?? 'e2e/sonuc';
execSync(`rm -rf ${OUT} && mkdir -p ${OUT}`);
const APP = process.env.E2E_APP ?? 'http://localhost:8081';
const WEB = process.env.E2E_WEB ?? 'http://localhost:5173';
const PW = 'Sifre12345';
const results = [];
let shot = 0;
const sql = (q) =>
  execSync(`docker exec -i supabase_db_savran-arazi-takip psql -U postgres -qAt`, { input: q })
    .toString()
    .trim();

async function step(name, page, fn) {
  try {
    await fn();
    results.push(`GEÇTİ  ${name}`);
    if (page) await page.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}.png` });
  } catch (e) {
    results.push(`KALDI  ${name}: ${String(e.message).split('\n')[0]}`);
    if (page) await page.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}-HATA.png` });
    throw e;
  }
}

async function mailCode(email) {
  for (let i = 0; i < 30; i++) {
    const list = await (
      await fetch(`http://127.0.0.1:54324/api/v1/search?query=to:${encodeURIComponent(email)}`)
    ).json();
    const m = list.messages?.[0];
    if (m) {
      const full = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${m.ID}`)).json();
      const code = /\b(\d{6})\b/.exec(full.Text ?? '')?.[1];
      if (code) {
        await fetch(`http://127.0.0.1:54324/api/v1/messages`, {
          method: 'DELETE',
          body: JSON.stringify({ IDs: [m.ID] }),
        });
        return code;
      }
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`e-posta kodu gelmedi: ${email}`);
}

const browser = await chromium.launch();
const phone = async () =>
  (await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' })).newPage();
const text = (p) => p.innerText('body');
/** Bayi: soldan açılan menüden bir öğe (Ramazan, 2026-12-09: alt sekmeler yerine menü). */
async function openMenu(p, item) {
  // Yeni tasarım (KARARLAR 56): ana bölümler alt çubukta, kalanı "Diğer" panelinde.
  if (['Planlar', 'Çiftçiler', 'Ziyaret'].includes(item)) {
    await p.getByRole('tab', { name: item, exact: true }).filter({ visible: true }).first().click();
    return;
  }
  await p.getByRole('tab', { name: 'Diğer', exact: true }).filter({ visible: true }).first().click();
  await p.getByRole('button', { name: item, exact: true }).filter({ visible: true }).last().click();
}

/** Uygulamada rol seçip yeni hesap açar, e-posta kodunu girer. */
async function signUp(p, role, name, email) {
  await p.goto(APP);
  await p
    .getByText(
      {
        dealer: 'Bayi/Zirai danışman girişi',
        employee: 'Bayi/zirai danışman çalışanıyım',
        farmer: 'Çiftçi girişi',
      }[role],
      { exact: true },
    )
    .filter({ visible: true })
    .first()
    .click();
  await p.getByText('Hesap oluştur').filter({ visible: true }).last().click();
  await p.getByLabel('Adınız soyadınız').filter({ visible: true }).fill(name);
  await p.getByLabel('E-posta adresiniz').filter({ visible: true }).fill(email);
  await p.getByLabel('Yeni şifreniz').filter({ visible: true }).fill(PW);
  await p.getByRole('button', { name: 'Hesap oluştur' }).filter({ visible: true }).click();
  await p.getByText('E-postanızı doğrulayın').filter({ visible: true }).first().waitFor({ timeout: 15000 });
  await p
    .getByLabel(/6 haneli kod/)
    .filter({ visible: true })
    .fill(await mailCode(email));
  await p.getByRole('button', { name: 'Doğrula' }).filter({ visible: true }).click();
}

try {
  // ------------------------------------------------------------------ 1. Bayi sahibi kayıt + başvuru
  const owner = await phone();
  await step('Bayi sahibi: rol seçimi → hesap oluştur → e-posta kodu → başvuru formu', owner, async () => {
    await signUp(owner, 'dealer', 'Ramazan Deneme', 'sahip@test.local');
    await owner.getByLabel('Bayi adı').filter({ visible: true }).waitFor({ timeout: 15000 });
  });
  await step('Başvuru gönder → "Başvurunuz inceleniyor" (boş ekran yok)', owner, async () => {
    await owner.getByLabel('Bayi adı').filter({ visible: true }).fill('Savran Ziraat');
    await owner.getByLabel('Bayi telefonu').filter({ visible: true }).fill('0555 111 22 33');
    await owner.getByLabel('İl', { exact: true }).filter({ visible: true }).fill('Antalya');
    await owner.getByLabel('İlçe', { exact: true }).filter({ visible: true }).fill('Kumluca');
    await owner
      .getByRole('button', { name: /Başvur/ })
      .filter({ visible: true })
      .first()
      .click();
    await owner
      .getByText('Başvurunuz inceleniyor')
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 });
  });

  // ------------------------------------------------------------------ 2. Yönetici web: onay
  const admin = await (
    await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'tr-TR' })
  ).newPage();
  await step('Yönetici: siteden hesap aç + doğrula, yönetici yap, giriş', admin, async () => {
    await admin.goto(WEB);
    await admin
      .getByRole('link', { name: /Ücretsiz hesap açın/ })
      .filter({ visible: true })
      .first()
      .click();
    await admin.getByLabel('Adınız soyadınız').filter({ visible: true }).fill('Yönetici Kişi');
    await admin.getByLabel('E-posta adresiniz').filter({ visible: true }).fill('yonetici@test.local');
    await admin.getByLabel('Yeni şifreniz').filter({ visible: true }).fill(PW);
    await admin.getByRole('button', { name: 'Hesap oluştur', exact: true }).filter({ visible: true }).click();
    await admin
      .getByLabel(/6 haneli kod/)
      .filter({ visible: true })
      .fill(await mailCode('yonetici@test.local'));
    await admin.getByRole('button', { name: 'Doğrula' }).filter({ visible: true }).click();
    sql(
      `insert into public.platform_admins (user_id) select id from auth.users where email='yonetici@test.local';`,
    );
    await admin.reload();
    await admin.getByText('Yönetici paneli').filter({ visible: true }).first().waitFor({ timeout: 15000 });
  });
  await step('Yönetici başvuruyu onaylar → bayi telefonunda menü kendiliğinden açılır', owner, async () => {
    await admin.goto(`${WEB}/#/yonetim/basvurular`);
    await admin.getByText('Savran Ziraat').filter({ visible: true }).first().waitFor({ timeout: 15000 });
    await admin.getByRole('button', { name: 'Onayla' }).filter({ visible: true }).first().click();
    await admin.getByText('Savran Ziraat onaylandı.').filter({ visible: true }).waitFor();
    await owner
      .getByText('Gübreleme Planlaması')
      .filter({ visible: true })
      .last()
      .waitFor({ timeout: 15000 });
    await owner.getByRole('tab', { name: 'Diğer', exact: true }).filter({ visible: true }).first().waitFor();
  });

  // ------------------------------------------------------------------ 3. Çalışan
  const emp = await phone();
  let empNo = '';
  await step(
    'Çalışan: ilk ekrandaki "çalışanıyım" düğmesi → hesap açar, doğrudan üye numarasını görür',
    emp,
    async () => {
      await signUp(emp, 'employee', 'Ayşe Çalışan', 'calisan@test.local');
      await emp
        .getByText(/Bu numarayı bayi sahibinize/)
        .filter({ visible: true })
        .waitFor({ timeout: 15000 });
      empNo = /ST\d{6}/.exec(await text(emp))[0];
    },
  );
  await step(
    'Sahip: Diğer → Çalışanlar → üye no ile davet eder; çalışan "Onayla"ya basınca menüsü açılır',
    emp,
    async () => {
      await openMenu(owner, 'Çalışanlar');
      await owner
        .getByLabel(/üye numarası/i)
        .filter({ visible: true })
        .fill(empNo);
      await owner
        .getByRole('button', { name: /Çalışan ekle/ })
        .filter({ visible: true })
        .click();
      await owner
        .getByText(/Onay bekliyor/)
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 10000 });
      await emp
        .getByText(/sizi çalışan olarak eklemek istiyor/)
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 15000 });
      await emp.getByRole('button', { name: 'Onayla' }).filter({ visible: true }).first().click();
      await owner.getByText('Ayşe Çalışan').filter({ visible: true }).first().waitFor({ timeout: 15000 });
      await emp
        .getByText('Gübreleme Planlaması')
        .filter({ visible: true })
        .last()
        .waitFor({ timeout: 15000 });
    },
  );

  // ------------------------------------------------------------------ 4. Çiftçi ve arazi (çalışan yazar, sahip canlı görür)
  await step('Sahip Çiftçiler sekmesini açar (boş liste)', owner, async () => {
    await owner.goto(`${APP}/dealer/farmers`);
    await owner
      .getByText(/Henüz çiftçi yok/)
      .filter({ visible: true })
      .waitFor({ timeout: 15000 });
  });
  await step('Çalışan çiftçi ekler → sahibin listesinde yenilemeden çıkar', owner, async () => {
    await openMenu(emp, 'Çiftçiler');
    // Planlar ekranındaki "Başlamak için 3 adım" kartında da "Çiftçi ekle" var: önce Çiftçiler ekranı açılsın.
    await emp
      .getByText(/Henüz çiftçi yok/)
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 });
    await emp.getByText('Çiftçi ekle', { exact: true }).filter({ visible: true }).last().click();
    await emp
      .getByLabel(/Ad soyad/)
      .filter({ visible: true })
      .fill('Mehmet Yılmaz');
    await emp
      .getByLabel(/^Telefon/)
      .filter({ visible: true })
      .fill('0532 555 66 77');
    await emp.getByLabel(/Köy/).filter({ visible: true }).fill('Mavikent');
    await emp
      .getByRole('button', { name: /Kaydet/ })
      .filter({ visible: true })
      .first()
      .click();
    await emp.getByText('Mehmet Yılmaz').filter({ visible: true }).first().waitFor({ timeout: 10000 });
    await owner.getByText('Mehmet Yılmaz').filter({ visible: true }).first().waitFor({ timeout: 15000 });
  });
  await step('Aynı telefonla ikinci çiftçi → mükerrer uyarısı → "Yine de kaydet"', emp, async () => {
    await emp.goto(`${APP}/farmers/new`);
    await emp
      .getByLabel(/Ad soyad/)
      .filter({ visible: true })
      .fill('Ali Yılmaz');
    await emp
      .getByLabel(/^Telefon/)
      .filter({ visible: true })
      .fill('05325556677');
    await emp
      .getByRole('button', { name: /Kaydet/ })
      .filter({ visible: true })
      .first()
      .click();
    await emp
      .getByText(/Bu telefonla kayıtlı çiftçi var: Mehmet Yılmaz/)
      .filter({ visible: true })
      .waitFor({ timeout: 10000 });
    await emp.getByRole('button', { name: 'Yine de kaydet' }).filter({ visible: true }).click();
    await emp.getByText('Ali Yılmaz').filter({ visible: true }).first().waitFor({ timeout: 10000 });
  });
  await step('Çiftçi araması Türkçe karaktersiz ("yilmaz", "mehmet")', owner, async () => {
    await owner.goto(`${APP}/dealer/farmers`);
    await owner.getByLabel('Çiftçi ara').filter({ visible: true }).fill('mehmet yilmaz');
    await owner.getByText('Mehmet Yılmaz').filter({ visible: true }).first().waitFor({ timeout: 10000 });
    await owner
      .getByText('Ali Yılmaz')
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'hidden', timeout: 5000 });
  });
  await step('Çiftçi detayı → Arazi ekle (Domates, 5,5 dekar)', emp, async () => {
    await emp.goto(`${APP}/dealer/farmers`);
    await emp.getByText('Mehmet Yılmaz').filter({ visible: true }).first().click();
    await emp.getByText('Arazi ekle').filter({ visible: true }).first().click();
    await emp
      .getByLabel(/Arazi \/ sera adı/)
      .filter({ visible: true })
      .fill('Domates Serası');
    await emp
      .getByLabel(/Alan \(dekar\)/)
      .filter({ visible: true })
      .fill('5,5');
    await emp.getByText('Domates', { exact: true }).filter({ visible: true }).first().click();
    // Hızlı seçilen ürün "Diğer ürün" kutusuna tekrar yazılmaz (Ramazan, 2026-12-08).
    if ((await emp.getByLabel('Diğer ürün').filter({ visible: true }).inputValue()) !== '')
      throw new Error('Diğer ürün kutusu doldu');
    await emp
      .getByRole('button', { name: /Kaydet/ })
      .filter({ visible: true })
      .first()
      .click();
    await emp.getByText('Domates Serası').filter({ visible: true }).first().waitFor({ timeout: 10000 });
    await emp
      .getByText(/5,5 dekar/)
      .filter({ visible: true })
      .first()
      .waitFor();
  });

  // ------------------------------------------------------------------ 5. Gübreleme planı
  const v = (loc) => loc.filter({ visible: true });
  await step(
    'Arazi → "Gübreleme planı yaz" → katalogda 2 gübre birlikte seçilir → miktarlar satırlara yazılır',
    emp,
    async () => {
      await v(emp.getByText('Domates Serası')).first().click();
      // Arazi ekranı: tek "Konumu belirle", bilgi kartında "Araziyi düzenle", "işaretlendi" yazısı yok.
      await v(emp.getByRole('button', { name: /Konumu belirle/ }))
        .first()
        .waitFor({ timeout: 10000 });
      await v(emp.getByRole('button', { name: 'Araziyi düzenle' }))
        .first()
        .waitFor();
      const ft = await text(emp);
      if (/işaretle|Haritada düzelt/.test(ft)) throw new Error('eski konum düğmesi/yazısı var');
      await v(emp.getByText('Gübreleme planı yaz')).first().click();
      await v(emp.getByText('Yeni gübreleme planı')).first().waitFor({ timeout: 10000 });
      await v(emp.getByRole('button', { name: 'Gübre ekle' }))
        .first()
        .click();
      await v(emp.getByText(/1\. Sulama için gübre seçin/))
        .first()
        .waitFor({ timeout: 10000 });
      await v(emp.getByLabel('Gübre ara')).fill('20-20-20');
      await v(emp.getByRole('checkbox', { name: /20-20-20/ }))
        .first()
        .click();
      await v(emp.getByLabel('Gübre ara')).fill('12-61-0');
      await v(emp.getByRole('checkbox', { name: /MAP/ }))
        .first()
        .click();
      await v(emp.getByRole('button', { name: '2 gübreyi 1. Sulamaya ekle' })).click();
      await v(emp.getByLabel('20-20-20: Dekara miktar')).fill('2,5');
      await v(emp.getByLabel(/MAP.*: Dekara miktar/)).fill('1');
      await v(emp.getByLabel(/MAP.*: Birim L/)).click();
    },
  );
  await step(
    '2. Sulama: listede olmayan gübre "Kendim yazayım"; "şeker" → Şeker gübre; miktar boşken Kaydet → kırmızı uyarı; 3 kg; not; Kaydet → Taslak',
    emp,
    async () => {
      await v(emp.getByRole('button', { name: 'Sulama ekle' }))
        .first()
        .click();
      await v(emp.getByRole('button', { name: 'Gübre ekle' }))
        .last()
        .click();
      await v(emp.getByText(/2\. Sulama için gübre seçin/))
        .first()
        .waitFor({ timeout: 10000 });
      // Listede olmayan gübre: "Kendim yazayım" → bayi ürünü olur ve seçili gelir (KARARLAR 66).
      await v(emp.getByLabel('Gübre ara')).fill('Bayi Özel Karışım');
      await v(emp.getByRole('button', { name: 'Kendim yazayım' })).click();
      await v(emp.getByLabel(/Ürün adı/)).waitFor({ timeout: 10000 });
      if ((await v(emp.getByLabel(/Ürün adı/)).inputValue()) !== 'Bayi Özel Karışım')
        throw new Error('aranan ad forma gelmedi');
      await v(emp.getByRole('button', { name: /^Kaydet$/ })).click();
      await v(emp.getByRole('checkbox', { name: /Bayi Özel Karışım/ }))
        .first()
        .waitFor({ timeout: 10000 });
      await v(emp.getByLabel('Gübre ara')).fill('şeker');
      await v(emp.getByRole('checkbox', { name: /Şeker gübre/ }))
        .first()
        .click();
      await v(emp.getByRole('button', { name: '2 gübreyi 2. Sulamaya ekle' })).click();
      await v(emp.getByLabel(/Bayi Özel Karışım: Dekara miktar/)).fill('1');
      await v(emp.getByRole('button', { name: /^Kaydet$/ })).click();
      await v(emp.getByText(/Kırmızı çerçeveli gübrelerin dekara miktarını yazın/))
        .first()
        .waitFor({ timeout: 5000 });
      await v(emp.getByLabel(/Şeker gübre.*: Dekara miktar/)).fill('3');
      await v(emp.getByLabel(/^Not/)).fill('Gübrelemeyi sabah erken saatlerde yapınız.');
      await v(emp.getByRole('button', { name: /^Kaydet$/ })).click();
      await v(emp.getByText('Bu plan henüz çiftçiye gönderilmedi.')).first().waitFor({ timeout: 10000 });
      const t = await text(emp);
      for (const x of ['20-20-20', 'MAP', 'Şeker gübre', 'Bayi Özel Karışım'])
        if (!t.includes(x)) throw new Error(`planda yok: ${x}`);
      if (!/1\s*L/.test(t)) throw new Error('MAP 1 L değil');
    },
  );
  await step('Sahibin Planlar ekranında (Bugün) taslak yenilemeden görünür', owner, async () => {
    await owner.goto(`${APP}/dealer/plans`);
    await owner.getByText('Mehmet Yılmaz').filter({ visible: true }).first().waitFor({ timeout: 15000 });
    await owner.getByText('Taslak').filter({ visible: true }).first().waitFor();
  });

  await step(
    'Açılış (Gübreleme Planlaması): Bekleyen 1, Çiftçi 2, çalışan · bugün; "Bekleyen" → liste; yeni plan → müşteri → plan ekranı',
    owner,
    async () => {
      await owner.goto(`${APP}/dealer/plans`);
      await v(owner.getByRole('button', { name: 'Bekleyen: 1' }))
        .first()
        .waitFor({ timeout: 15000 });
      await v(owner.getByRole('button', { name: 'Çiftçi: 2' }))
        .first()
        .waitFor();
      await v(owner.getByRole('button', { name: 'Ayşe Çalışan: 1 plan' }))
        .first()
        .waitFor();
      await v(owner.getByRole('button', { name: 'Bekleyen: 1' }))
        .first()
        .click();
      await v(owner.getByText('Gönderilmeyi bekleyen planlar')).first().waitFor({ timeout: 10000 });
      await v(owner.getByText('Mehmet Yılmaz')).first().waitFor({ timeout: 10000 });
      await v(owner.getByRole('button', { name: 'Geri', exact: true }))
        .first()
        .click();
      await v(owner.getByRole('button', { name: 'Yeni plan', exact: true }))
        .first()
        .click();
      await v(owner.getByText('Hangi müşteri?')).first().waitFor({ timeout: 10000 });
      await v(owner.getByText('Mehmet Yılmaz')).last().click();
      await v(owner.getByText('Yeni gübreleme planı')).first().waitFor({ timeout: 10000 });
      await v(owner.getByRole('button', { name: 'Geri', exact: true }))
        .first()
        .click();
    },
  );
  await step(
    'Diğer → Ayarlar: Yazı boyutu → "Büyük" yazıları büyütür, "Normal" geri alır',
    owner,
    async () => {
      await owner.goto(`${APP}/dealer/plans`);
      await openMenu(owner, 'Ayarlar');
      // Ayarlar'da sahip Harita renklerini de görür (KARARLAR 70).
      await owner.getByText('Harita renkleri').filter({ visible: true }).first().waitFor({ timeout: 10000 });
      await owner.getByText('Yazı boyutu').filter({ visible: true }).first().click();
      const sample = v(owner.getByText(/^Örnek: 1\. Sulama/)).first();
      await sample.waitFor({ timeout: 10000 });
      const size = async () =>
        parseFloat(await sample.evaluate((e) => e.ownerDocument.defaultView.getComputedStyle(e).fontSize));
      const before = await size();
      await v(owner.getByRole('radio', { name: 'Büyük' }))
        .first()
        .click();
      await owner.waitForTimeout(300);
      const after = await size();
      if (!(after > before)) throw new Error(`yazı büyümedi: ${before} → ${after}`);
      await v(owner.getByRole('radio', { name: 'Normal' }))
        .first()
        .click();
      await v(owner.getByRole('button', { name: 'Geri', exact: true }))
        .first()
        .click();
    },
  );

  // ------------------------------------------------------------------ 6. Çiftçi hesabı + bağlantı kodu
  const farmer = await phone();
  await step('Çiftçi: hesap açar → "Bayi kodunu gir" görünür', farmer, async () => {
    await signUp(farmer, 'farmer', 'Mehmet Yılmaz', 'ciftci@test.local');
    await farmer
      .getByText('Bayi/zirai danışman kodunu gir')
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 });
  });
  let code = '';
  await step('Bayi çiftçi detayında "Bağlantı kodu oluştur" → 4 rakam + QR', emp, async () => {
    await emp.goto(`${APP}/dealer/farmers`);
    await emp.getByText('Mehmet Yılmaz').filter({ visible: true }).first().click();
    await emp.getByText('Bağlantı kodu oluştur').filter({ visible: true }).first().click();
    await emp
      .getByText(/30 dakika/)
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 10000 });
    code = (
      /(\d)\s*(\d)\s*(\d)\s*(\d)/.exec((await text(emp)).split('Bağlantı kodu').slice(1).join(' ')) ?? []
    )
      .slice(1, 5)
      .join('');
    if (!code) throw new Error('kod okunamadı');
  });
  await step(
    'Çiftçi yanlış kod → hata; doğru kod → bağlanır; bayide "Uygulamaya bağlı" canlı',
    emp,
    async () => {
      await farmer.getByText('Bayi/zirai danışman kodunu gir').filter({ visible: true }).first().click();
      await farmer
        .getByLabel('Bağlantı kodu')
        .filter({ visible: true })
        .fill(code === '0000' ? '1111' : '0000');
      await farmer.getByRole('button', { name: 'Bağlan' }).filter({ visible: true }).click();
      await farmer
        .getByText(/Kod hatalı/)
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 10000 });
      await farmer.getByLabel('Bağlantı kodu').filter({ visible: true }).fill(code);
      await farmer.getByRole('button', { name: 'Bağlan' }).filter({ visible: true }).click();
      await farmer
        .getByText(/Savran Ziraat ile bağlantınız kuruldu/)
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 10000 });
      await emp
        .getByText(/Uygulamaya bağlı/)
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 15000 });
    },
  );
  await step('Çiftçi taslağı GÖRMEZ (Planlarım boş)', farmer, async () => {
    await farmer.goto(`${APP}/farmer/plans`);
    await farmer
      .getByText('Size gönderilmiş gübreleme planı henüz yok.')
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 });
  });

  // ------------------------------------------------------------------ 7. Gönder, çiftçi görür, bildirim kaydı
  await step(
    'Bayi planı "Çiftçiye gönder" → çiftçinin Planlarım\'ına yenilemeden gelir',
    farmer,
    async () => {
      await emp.goto(`${APP}/dealer/plans`);
      await emp.getByText('Mehmet Yılmaz').filter({ visible: true }).first().click();
      await emp.getByRole('button', { name: 'Çiftçiye gönder' }).filter({ visible: true }).click();
      await emp
        .getByText('Plan çiftçiye gönderildi.')
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 10000 });
      await farmer.getByText('Domates Serası').filter({ visible: true }).first().waitFor({ timeout: 15000 });
    },
  );
  await step('Sunucuda tek bildirim kaydı (push) oluştu, başlık bayi adı', null, async () => {
    const r = sql(`select count(*)||'|'||min(title) from public.notifications where kind = 'plan_sent';`);
    if (r !== '1|Savran Ziraat') throw new Error(`bildirim: ${r}`);
  });
  await step(
    'Çiftçide plan açık gelir: "2 sulama var" uyarısı, "dekar başına", "2,5 KG", not; toplam YOK',
    farmer,
    async () => {
      await farmer.getByText('1. Sulama').filter({ visible: true }).first().waitFor({ timeout: 10000 });
      const t = await text(farmer);
      for (const s of [
        '2. Sulama',
        '20-20-20',
        'Şeker gübre',
        'sabah erken',
        'Bu planda 2 sulama var',
        'dekar başına',
        'Kapat',
      ])
        if (!t.includes(s)) throw new Error(`yok: ${s}`);
      if (!/2,5\s*KG/.test(t)) throw new Error('2,5 KG yok');
      if (/\/dekar/.test(t)) throw new Error('satırlarda "/dekar" kaldı');
      if (/toplam/i.test(t)) throw new Error('toplam miktar görünüyor');
      if (/reçete/i.test(t)) throw new Error('yasak kelime');
    },
  );

  // ------------------------------------------------------------------ 8. Düzenle (yeni sürüm) → "Güncellendi"
  await step(
    'Bayi gönderilen planı düzenler (3 kg) → kaydet + gönder → çiftçide "Güncellendi"',
    farmer,
    async () => {
      await emp.getByRole('button', { name: 'Düzenle' }).filter({ visible: true }).first().click();
      await emp
        .getByText(/Kaydedince güncellenmiş plan oluşur/)
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 10000 });
      await emp.getByLabel('20-20-20: Dekara miktar').filter({ visible: true }).fill('3');
      await emp
        .getByRole('button', { name: /^Kaydet$/ })
        .filter({ visible: true })
        .click();
      await emp.getByRole('button', { name: 'Çiftçiye gönder' }).filter({ visible: true }).click();
      await emp
        .getByText('Plan çiftçiye gönderildi.')
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 10000 });
      await farmer.goto(`${APP}/farmer/plans`);
      await farmer.getByText('Güncellendi').filter({ visible: true }).first().waitFor({ timeout: 15000 });
      const t = await text(farmer);
      if (/Sürüm/.test(t)) throw new Error('"Sürüm" yazıyor');
    },
  );
  await step('24 saat içinde düzeltme ikinci bildirim üretmez', null, async () => {
    const r = sql(`select count(*) from public.notifications where kind = 'plan_sent';`);
    if (r !== '1') throw new Error(`bildirim sayısı ${r}`);
  });

  // ------------------------------------------------------------------ 9. Ziyaret, Harita
  await step('Ziyaret sekmesi: arazi "Bugün ziyaret edildi"; ikinci arazi hiç gidilmedi', owner, async () => {
    await owner.goto(`${APP}/dealer/visits`);
    await owner
      .getByRole('button', { name: /Domates Serası.*Bugün ziyaret edildi/ })
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 });
  });
  await step('Harita sekmesi açılır (konumsuz arazi bilgisi)', owner, async () => {
    await owner.goto(`${APP}/dealer/map`);
    await owner.waitForTimeout(3000);
    const t = await text(owner);
    if (!/konum/i.test(t)) throw new Error('harita metni yok');
  });

  // ------------------------------------------------------------------ 9b. Geri (Ramazan, 2026-12-22)
  /** Alt menünün arkada duran sekmeleri de "görünür" sayılıyor: gerçekten en üstte olana dokun. */
  const tap = async (loc, timeout = 15000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      // Öğenin kendisi tutulur (sıra numarası değil): arkadaki sekme yenilenince numara başka öğeye kayıyordu.
      for (const el of await v(loc).elementHandles()) {
        const onTop = await el
          .evaluate((e) => {
            e.scrollIntoView({ block: 'center' });
            const r = e.getBoundingClientRect();
            const hit = e.ownerDocument.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return !!hit && (e.contains(hit) || hit.contains(e));
          })
          .catch(() => false);
        if (!onTop) continue;
        const done = await el.click({ timeout: 2000 }).then(
          () => true,
          () => false,
        );
        if (done) return;
      }
      await owner.waitForTimeout(200);
    }
    throw new Error(`dokunulamadı: ${loc}`);
  };
  const back = () => tap(owner.getByRole('button', { name: 'Geri', exact: true }));
  const tile = (name) => v(owner.getByRole('button', { name, exact: true })).last();
  await step('Diğer → Ayarlar / Harita → Geri: "Diğer" paneli yeniden açılır', owner, async () => {
    await owner.goto(`${APP}/dealer/plans`);
    await openMenu(owner, 'Ayarlar');
    await v(owner.getByText('Harita renkleri')).first().waitFor({ timeout: 10000 });
    await back();
    await tile('Gübre kataloğu').waitFor({ timeout: 5000 });
    await tile('Harita').click();
    await owner.waitForURL('**/dealer/map', { timeout: 10000 });
    await back();
    await tile('Gübre kataloğu').waitFor({ timeout: 5000 });
    await tile('Kapat').click();
    await tile('Gübre kataloğu').waitFor({ state: 'hidden', timeout: 5000 });
    // Alt menüden kendisi geçince panel açılmaz.
    await openMenu(owner, 'Çiftçiler');
    await owner.waitForTimeout(800);
    if (await v(owner.getByRole('button', { name: 'Gübre kataloğu', exact: true })).count())
      throw new Error('panel istenmeden açıldı');
  });
  await step(
    'Ziyaret → arazi → Konumu belirle → kaydet → Geri: aynı arazi değil, Ziyaret',
    owner,
    async () => {
      await owner.context().grantPermissions(['geolocation']);
      await owner.context().setGeolocation({ latitude: 36.37, longitude: 30.29 });
      await openMenu(owner, 'Ziyaret');
      await tap(owner.getByText('Domates Serası'));
      await tap(owner.getByRole('button', { name: /Konumu belirle/ }));
      await owner.waitForURL('**/locate', { timeout: 10000 });
      await tap(owner.getByRole('button', { name: /Kaydet|kaydet/ }));
      await owner.waitForURL(/\/fields\/[^/]+\?.*located=1/, { timeout: 10000 });
      await back();
      await owner.waitForURL('**/dealer/visits**', { timeout: 10000 });
      // Çiftçi → arazi → Geri → çiftçi → Geri → liste.
      await openMenu(owner, 'Çiftçiler');
      await tap(owner.getByText('Mehmet Yılmaz'));
      await owner.waitForURL('**/farmers/*', { timeout: 10000 });
      await tap(owner.getByText('Domates Serası'));
      await owner.waitForURL('**/fields/*', { timeout: 10000 });
      await back();
      await owner.waitForURL('**/farmers/*', { timeout: 10000 });
      await back();
      await owner.waitForURL('**/dealer/farmers', { timeout: 10000 });
    },
  );
  await step(
    'Plan yazarken gübre seçimi ve "kendim yazayım" → Geri: plan ekranına döner',
    owner,
    async () => {
      await tap(owner.getByText('Mehmet Yılmaz'));
      await tap(owner.getByText('Domates Serası'));
      await tap(owner.getByText('Gübreleme planı yaz'));
      await tap(owner.getByRole('button', { name: 'Gübre ekle', exact: true }));
      await v(owner.getByText(/1\. Sulama için gübre seçin/))
        .first()
        .waitFor({ timeout: 10000 });
      await back();
      await tap(owner.getByRole('button', { name: 'Listede yoksa kendim yazayım', exact: true }));
      await v(owner.getByLabel(/Ürün adı/)).waitFor({ timeout: 10000 });
      await back();
      await tile('Gübre ekle').waitFor({ timeout: 10000 });
      await back();
      await owner.waitForURL('**/fields/*', { timeout: 10000 });
    },
  );

  await step(
    'İnternet yokken açılış: kayıt formu değil uyarı; internet gelince kendiliğinden açılır',
    owner,
    async () => {
      const down = (u) => /\/(rest|auth)\/v1\//.test(u.pathname);
      const block = (r) => r.abort('internetdisconnected');
      await owner.context().route(down, block);
      await owner.goto(`${APP}/dealer/plans`);
      await v(owner.getByText(/İnternet bağlantısı yok\. Kayıtlarınız duruyor/))
        .first()
        .waitFor({ timeout: 20000 });
      if (!owner.url().includes('/dealer/plans')) throw new Error(`yanlış ekran: ${owner.url()}`);
      await owner.context().unroute(down, block);
      await v(owner.getByText('Mehmet Yılmaz')).first().waitFor({ timeout: 30000 });
    },
  );
  await step("Arazi formu: uyarı Kaydet'in üstünde; yazılan varken Geri sorar", owner, async () => {
    await openMenu(owner, 'Çiftçiler');
    await tap(owner.getByText('Mehmet Yılmaz'));
    await tap(owner.getByRole('button', { name: 'Arazi ekle', exact: true }));
    await tap(owner.getByRole('button', { name: 'Kaydet', exact: true }));
    await v(owner.getByRole('alert')).first().waitFor({ timeout: 5000 });
    await v(owner.getByLabel('Arazi / sera adı')).fill('Kaydedilmeyecek');
    await back();
    await owner.getByRole('button', { name: 'Yazmaya devam et' }).click();
    await owner.getByRole('button', { name: 'Yazmaya devam et' }).waitFor({ state: 'hidden', timeout: 5000 });
    await back();
    await owner.getByRole('button', { name: 'Kaydetmeden çık' }).click();
    await owner.waitForURL('**/farmers/*', { timeout: 10000 });
  });

  // ------------------------------------------------------------------ 10. WhatsApp metni (web: wa.me)
  await step(
    '"WhatsApp ile Paylaş" → wa.me bağlantısı; metin dekara miktarla, GÜNCELLENDİ başlıklı',
    emp,
    async () => {
      await emp.goto(`${APP}/dealer/plans`);
      await emp.getByText('Mehmet Yılmaz').filter({ visible: true }).first().click();
      const [popup] = await Promise.all([
        emp.context().waitForEvent('page', { timeout: 10000 }),
        emp.getByRole('button', { name: 'WhatsApp ile Paylaş' }).filter({ visible: true }).click(),
      ]);
      const url = decodeURIComponent(popup.url().replace(/\+/g, ' '));
      await popup.close();
      for (const s of ['GÜNCELLENDİ', 'Merhaba Mehmet Yılmaz', '1. Sulama', '3 KG/dekar', 'Domates Serası'])
        if (!url.includes(s)) throw new Error(`metinde yok: ${s} (${url.slice(0, 200)})`);
      if (/toplam|reçete|Sürüm/i.test(url)) throw new Error('yasak içerik');
    },
  );

  // ------------------------------------------------------------------ 11. İptal
  await step('Diğer → Raporlar: sayılar, ayrıntı listesi, geri, kişi süzgeci', owner, async () => {
    await owner.goto(`${APP}/dealer/plans`);
    await openMenu(owner, 'Raporlar');
    await owner.getByText('Gidilen çiftçi').filter({ visible: true }).first().waitFor({ timeout: 15000 });
    await owner.waitForTimeout(4000); // açılış animasyonu ve panel kapanması (yalnız ekran görüntüsü için)
    await owner.screenshot({ path: `${OUT}/rapor.png` });
    const written = owner.getByRole('button', { name: /^Yazılan: [1-9]/ }).filter({ visible: true });
    await written.first().click();
    await owner
      .getByText(/^Yazan: /)
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 10000 });
    await owner.screenshot({ path: `${OUT}/rapor-ayrinti.png` });
    await owner.getByRole('button', { name: 'Geri' }).filter({ visible: true }).last().click();
    await owner
      .getByRole('button', { name: /^Domates: 1 arazi · 5,5 dekar/ })
      .filter({ visible: true })
      .first()
      .click();
    await owner
      .getByText(/^Son ziyaret: /)
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 10000 });
    await owner.getByRole('button', { name: 'Geri' }).filter({ visible: true }).last().click();
    await owner
      .getByRole('button', { name: /^WhatsApp ile paylaş/ })
      .filter({ visible: true })
      .scrollIntoViewIfNeeded();
    await owner.screenshot({ path: `${OUT}/rapor-alt.png` });
    if (!(await text(owner)).includes('Domates')) throw new Error('ekili ürünler raporda yok');
  });

  await step(
    "Planı iptal et (onaylı) → Planlar listesinden kalkar, İptal Edilenler'de görünür",
    owner,
    async () => {
      await emp.getByRole('button', { name: 'Planı iptal et' }).filter({ visible: true }).click();
      await emp.getByRole('button', { name: 'Evet, iptal et' }).filter({ visible: true }).click();
      await emp.getByText('Plan iptal edildi.').filter({ visible: true }).first().waitFor({ timeout: 10000 });
      await owner.goto(`${APP}/dealer/plans`);
      await owner
        .getByText(/Bugün günü yazılan plan yok|0 plan/)
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 15000 });
      await owner.goto(`${APP}/plans/cancelled`);
      await owner.getByText('Mehmet Yılmaz').filter({ visible: true }).first().waitFor({ timeout: 15000 });
    },
  );
  await step("Çiftçinin Planlarım'dan iptal edilen kalkar; İptal Edilenler'de görür", farmer, async () => {
    await farmer.goto(`${APP}/farmer/plans`);
    await farmer
      .getByText('Size gönderilmiş gübreleme planı henüz yok.')
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 });
    await farmer.getByText('İptal Edilenler').filter({ visible: true }).first().click();
    await farmer.getByText('Domates Serası').filter({ visible: true }).first().waitFor({ timeout: 10000 });
  });

  // ------------------------------------------------------------------ 12. Çiftçi menüleri
  await step('Çiftçi Arazilerim: arazi ve bayi adı', farmer, async () => {
    await farmer.goto(`${APP}/farmer/fields`);
    await farmer.getByText('Domates Serası').filter({ visible: true }).first().waitFor({ timeout: 15000 });
    await farmer
      .getByText(/Savran Ziraat/)
      .filter({ visible: true })
      .first()
      .waitFor();
  });
  await step('Çiftçi Profil: bağlı bayiler + "Başka bayi ekle"', farmer, async () => {
    await farmer.goto(`${APP}/farmer/profile`);
    await farmer
      .getByText('Bağlı olduğum bayiler/zirai danışmanlar')
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 });
    await farmer.getByText('Başka bayi/zirai danışman ekle').filter({ visible: true }).first().waitFor();
  });

  await step('Yardım: çiftçide Profil, bayide Diğer → soruya dokununca cevap açılır', owner, async () => {
    const ask = async (p, q, answer) => {
      await p.getByRole('button', { name: q }).filter({ visible: true }).click();
      await p.getByText(answer).filter({ visible: true }).first().waitFor({ timeout: 10000 });
    };
    await farmer.getByRole('button', { name: 'Yardım', exact: true }).filter({ visible: true }).click();
    await ask(farmer, 'Bağlantı kodu çalışmıyor, ne yapayım?', /yalnız bir kez kullanılır/);
    if (/Çalışan nasıl eklerim/.test(await text(farmer))) throw new Error('çiftçi bayi sorularını görüyor');
    await farmer.screenshot({ path: `${OUT}/yardim-ciftci.png` });
    await owner.goto(`${APP}/dealer/plans`);
    await openMenu(owner, 'Yardım');
    await ask(owner, 'Çalışan nasıl eklerim?', /Davet 7 gün geçerlidir/);
  });

  // ------------------------------------------------------------------ 13. Katalog, bayi ürünü
  await step('Diğer → Gübre kataloğu → kendi ürününü ekle', owner, async () => {
    await owner.goto(`${APP}/dealer/plans`);
    await openMenu(owner, 'Gübre kataloğu');
    await owner.getByText('Kendi ürününü ekle').filter({ visible: true }).first().click();
    await owner
      .getByLabel(/Ürün adı/)
      .filter({ visible: true })
      .fill('Sıvı Kalsiyum Plus');
    await owner
      .getByRole('button', { name: /Kaydet/ })
      .filter({ visible: true })
      .first()
      .click();
    // Kategoriler kapalı gelir (KARARLAR 66): ürün aramayla bulunur; kategori adıyla da aranır.
    await owner.getByLabel('Gübre ara').filter({ visible: true }).fill('kalsiyum plus');
    await owner.getByText('Sıvı Kalsiyum Plus').filter({ visible: true }).first().waitFor({ timeout: 10000 });
    await owner.getByLabel('Gübre ara').filter({ visible: true }).fill('durdurucu');
    await owner.getByText('Durdurucu').filter({ visible: true }).first().waitFor({ timeout: 10000 });
  });
  await step('Diğer → Bayi bilgileri / Abonelik / İptal Edilenler açılır', owner, async () => {
    await owner.goto(`${APP}/dealer-info`);
    await owner.getByLabel('Bayi/zirai danışman adı').filter({ visible: true }).waitFor({ timeout: 10000 });
    await owner.goto(`${APP}/dealer-subscription`);
    await owner
      .getByText(/Kendiliğinden ücret alınmaz/)
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 10000 });
  });

  // ------------------------------------------------------------------ 14. Web bayi görünümü
  const webDealer = await (
    await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'tr-TR' })
  ).newPage();
  await step(
    'Web: bayi sahibi girişi → Planlar / Çiftçiler / Ziyaret / Harita / İptal Edilenler',
    webDealer,
    async () => {
      await webDealer.goto(WEB);
      await webDealer.getByRole('link', { name: 'Giriş yap', exact: true }).click();
      await webDealer.getByLabel('E-posta adresiniz').filter({ visible: true }).fill('sahip@test.local');
      await webDealer.getByLabel('Şifreniz').filter({ visible: true }).fill(PW);
      await webDealer
        .getByRole('button', { name: 'Giriş yap', exact: true })
        .filter({ visible: true })
        .click();
      for (const t of ['Çiftçiler', 'Ziyaret', 'Harita', 'İptal Edilenler']) {
        await webDealer.getByRole('link', { name: t }).filter({ visible: true }).first().click();
        await webDealer.waitForTimeout(800);
      }
      await webDealer
        .getByText('Mehmet Yılmaz')
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 10000 });
    },
  );

  await step('Web: Raporlar sekmesi → sayılar, satır açılır', webDealer, async () => {
    await webDealer.goto(`${WEB}/#/raporlar`);
    await webDealer.getByText('Gidilen çiftçi').waitFor({ timeout: 15000 });
    await webDealer.locator('summary', { hasText: 'Gidilen arazi' }).click();
    await webDealer
      .getByText(/^Ziyaret eden: /)
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 10000 });
  });
  await step(
    'Web: çiftçi sayfasında "Bağlantı kodu oluştur" → 4 rakam + QR + WhatsApp bağlantısı',
    webDealer,
    async () => {
      await webDealer.goto(`${WEB}/#/ciftciler`);
      await webDealer.getByText('Ali Yılmaz').filter({ visible: true }).first().click();
      await webDealer.getByRole('button', { name: 'Bağlantı kodu oluştur' }).click();
      const codeText = await webDealer.locator('.link-card .code').innerText({ timeout: 10000 });
      const webCode = codeText.replace(/\s/g, '');
      if (!/^\d{4}$/.test(webCode)) throw new Error(`kod yok: ${codeText}`);
      await webDealer.locator('.link-card img').waitFor({ timeout: 10000 });
      const wa = await webDealer.getByRole('link', { name: 'WhatsApp ile gönder' }).getAttribute('href');
      if (!decodeURIComponent(wa ?? '').includes(webCode)) throw new Error('WhatsApp metninde kod yok');
    },
  );

  // ------------------------------------------------------------------ 15. Yönetici panel sekmeleri
  await step(
    'Yönetici: Kullanıcılar / Bayiler / Çiftçiler / Abonelik / Üye no / Katalog / Erişim kayıtları',
    admin,
    async () => {
      for (const [tab, expect] of [
        ['kullanicilar', 'Bayi sahibi/zirai danışman: Savran Ziraat'],
        ['bayiler', 'Savran Ziraat'],
        ['ciftciler', 'Mehmet Yılmaz'],
        ['abonelik', 'Abonelik kontrolü KAPALI'],
        ['katalog', '20-20-20'],
        ['kayitlar', 'Bayi/zirai danışman onaylandı'],
      ]) {
        await admin.goto(`${WEB}/#/yonetim/${tab}`);
        await admin.getByText(expect).filter({ visible: true }).first().waitFor({ timeout: 10000 });
      }
      await admin.goto(`${WEB}/#/yonetim/uye`);
      await admin.getByLabel('Üye numarası').filter({ visible: true }).fill(empNo.replace(/^ST0*/, ''));
      await admin.getByRole('button', { name: 'Ara' }).filter({ visible: true }).click();
      await admin.getByText('Ayşe Çalışan').filter({ visible: true }).first().waitFor({ timeout: 10000 });
    },
  );
  await step(
    'Yönetici: "Süresiz ücretsiz yap" → bayi telefonunda "Ücretsiz abonelik: süresiz"',
    admin,
    async () => {
      await admin.goto(`${WEB}/#/yonetim/abonelik`);
      await admin.getByRole('button', { name: 'Süresiz ücretsiz yap' }).first().click({ timeout: 15000 });
      await admin.getByText('Ücretsiz · süresiz').first().waitFor({ timeout: 10000 });
      await owner.goto(`${APP}/dealer-subscription`);
      await owner
        .getByText('Ücretsiz abonelik: süresiz')
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 15000 });
      await admin.screenshot({ path: `${OUT}/ucretsiz.png` });
    },
  );
  await step(
    'Yönetici: Sponsorlar → firma + ürün ekler, açar → bayinin kataloğunda en üstte "Sponsorlu"',
    admin,
    async () => {
      await admin.goto(`${WEB}/#/yonetim/sponsorlar`);
      await admin.getByLabel('Firma adı').filter({ visible: true }).fill('Örnek Tarım');
      await admin.getByRole('button', { name: 'Sponsor firma ekle' }).filter({ visible: true }).click();
      await admin.getByText('Sponsor: KAPALI').filter({ visible: true }).first().waitFor({ timeout: 10000 });
      await admin.getByLabel('Ürün adı').filter({ visible: true }).first().fill('Örnek Jel');
      await admin.getByRole('button', { name: 'Ürün ekle' }).filter({ visible: true }).first().click();
      await admin.getByText('Örnek Jel').filter({ visible: true }).first().waitFor({ timeout: 10000 });
      // Kapalıyken bayi görmez.
      await owner.goto(`${APP}/catalog`);
      await owner
        .getByText('NPK ve saf gübreler')
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 15000 });
      if (await owner.getByText('Örnek Tarım ürünleri').filter({ visible: true }).count())
        throw new Error('kapalı sponsor görünüyor');
      await admin
        .getByRole('button', { name: /Sponsoru aç/ })
        .filter({ visible: true })
        .first()
        .click();
      await admin.getByText('Sponsor: AÇIK').filter({ visible: true }).first().waitFor({ timeout: 10000 });
      await owner.reload();
      await owner
        .getByText('Örnek Tarım ürünleri')
        .filter({ visible: true })
        .first()
        .click({ timeout: 15000 });
      await owner.getByText('Örnek Jel').filter({ visible: true }).first().waitFor({ timeout: 10000 });
      await owner.getByText('Sponsorlu').filter({ visible: true }).first().waitFor();
    },
  );
  await step('Yönetici bayileri görür ama gübreleme planlarını göremez (sunucu)', null, async () => {
    // RLS testlerle kanıtlı; burada yalnız panelde "Planlar" sekmesi olmadığı kontrol edilir.
    const t = await text(admin);
    if (/Gübreleme planları/.test(t)) throw new Error('yönetici panelinde plan bölümü var');
  });

  // ------------------------------------------------------------------ 15b. Bu plandan yeni plan + çift kayıt engeli
  await step(
    'Kayıt cevabı telefona ulaşmaz, yeniden "Kaydet" → tek plan; "Bu plandan yeni plan" gübreleri dolu getirir',
    emp,
    async () => {
      const count = () => Number(sql('select count(*) from public.fertilization_plans'));
      const before = count();
      const [src, field] = sql(
        'select id, field_id from public.fertilization_plans where field_id is not null order by created_at limit 1',
      ).split('|');
      const dose = emp.getByLabel(/: Dekara miktar$/).filter({ visible: true });
      const save = emp.getByRole('button', { name: /^Kaydet$/ }).filter({ visible: true });
      const copy = emp.getByRole('button', { name: /^Bu plandan yeni plan/ }).filter({ visible: true });

      await emp.goto(`${APP}/plans/new?fieldId=${field}&copy=${src}`);
      await dose.first().waitFor({ timeout: 20000 });
      // Sunucu kaydeder ama cevap telefona dönmez (zayıf internet).
      await emp.route(
        '**/rpc/save_plan_draft',
        async (route) => {
          await route.fetch();
          await route.abort();
        },
        { times: 1 },
      );
      await save.click();
      await emp.waitForTimeout(3000);
      if (count() !== before + 1) throw new Error('ilk kayıt sunucuya ulaşmadı');
      await dose.first().fill('4,5');
      await save.click();
      await copy.waitFor({ timeout: 15000 });
      if (count() !== before + 1) throw new Error('aynı plan iki kez kaydedildi');
      if (!/4,5\s*KG/.test(await text(emp))) throw new Error('son yazılan miktar kayboldu');

      await emp.waitForTimeout(4000); // "kaydedildi" bildirimi kapansın
      await copy.click();
      await emp
        .getByText(/dolu geldi/)
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 15000 });
      if ((await dose.first().inputValue()) !== '4,5') throw new Error('miktar dolu gelmedi');
      await emp.screenshot({ path: `${OUT}/plan-kopyala.png` });
      await save.click();
      await copy.waitFor({ timeout: 15000 });
      if (count() !== before + 2) throw new Error('kopya ayrı plan olmadı');
    },
  );

  // ------------------------------------------------------------------ 16. Çalışan çıkarma → erişim kesilir
  await step('Sahip çalışanı çıkarır (onaylı) → çalışanın bayi menüsü kapanır', emp, async () => {
    await owner.goto(`${APP}/dealer-employees`);
    await owner.getByText('Çıkar', { exact: true }).filter({ visible: true }).last().click();
    await owner
      .getByRole('button', { name: /Evet, çıkar/ })
      .filter({ visible: true })
      .click();
    await emp.goto(`${APP}/dealer/plans`);
    await emp
      .getByText('Bayi/zirai danışman kaydı')
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 });
  });

  await step(
    'Bayi sahibi çiftçi rolüne geçince bayinin arazilerini GÖRMEZ (Arazilerim boş)',
    owner,
    async () => {
      await owner.goto(`${APP}/dealer/more`);
      await owner.getByText('Çiftçi ekranına geç').filter({ visible: true }).first().click();
      await owner.goto(`${APP}/farmer/fields`);
      await owner
        .getByText('Bayinizin/zirai danışmanınızın sizin için kaydettiği arazi henüz yok.')
        .filter({ visible: true })
        .first()
        .waitFor({ timeout: 15000 });
      if ((await text(owner)).includes('Domates Serası')) throw new Error('bayinin arazisi çiftçi ekranında');
    },
  );

  // ------------------------------------------------------------------ 17. Ekran geçişi (KARARLAR 86)
  await step('Bayi kaydı olmayan çiftçinin Profil\'inde "Bayi ekranına geç" görünmez', farmer, async () => {
    await farmer.goto(`${APP}/farmer/profile`);
    await farmer.getByText('Hesabımı sil').filter({ visible: true }).first().waitFor({ timeout: 15000 });
    if ((await text(farmer)).includes('Bayi/zirai danışman ekranına geç'))
      throw new Error('çiftçide bayi geçişi görünüyor');
  });

  // ------------------------------------------------------------------ 18. Hesap silme (KARARLAR 75)
  await step('Çiftçi Profil → "Hesabımı sil" → hesap gider, bayinin kaydı kalır', farmer, async () => {
    const before = sql('select count(*) from public.farmers');
    await farmer.goto(`${APP}/farmer/profile`);
    await farmer.getByText('Hesabımı sil').filter({ visible: true }).first().click();
    await farmer
      .getByText(/zirai danışmanınızın defterinde kalır/)
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 });
    await farmer.waitForTimeout(4000); // açılış animasyonu
    await farmer.screenshot({ path: `${OUT}/hesap-sil-ciftci.png` });
    await farmer.getByText('Evet, hesabımı kalıcı olarak sil').filter({ visible: true }).first().click();
    await farmer
      .getByText('Hesabınız silindi.')
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 });
    if (sql('select count(*) from public.farmer_links') !== '0') throw new Error('bağlantı durdu');
    if (sql('select count(*) from public.farmers') !== before)
      throw new Error('bayinin çiftçi kaydı silindi');
    await farmer.getByText('Tamam', { exact: true }).filter({ visible: true }).first().click();
    await farmer.getByText('Nasıl giriş yapmak istiyorsunuz?').filter({ visible: true }).first().waitFor();
  });

  await step(
    'Bayi sahibi siteden /hesap-sil: yanlış ad reddedilir, doğru adla bayi tamamen silinir',
    null,
    async () => {
      const dealer = sql(
        "select d.name from public.dealers d join public.dealer_members m on m.dealer_id = d.id where m.role = 'owner' limit 1",
      );
      const email = sql(
        "select u.email from auth.users u join public.dealer_members m on m.user_id = u.id where m.role = 'owner' limit 1",
      );
      const site = await phone();
      await site.goto(`${WEB}/hesap-sil`);
      await site.getByText('Uygulamayı yeniden yüklemeniz gerekmez').waitFor({ timeout: 15000 });
      await site.screenshot({ path: `${OUT}/hesap-sil-web.png`, fullPage: true });
      await site.getByRole('button', { name: 'Giriş yap ve devam et' }).click();
      await site.getByLabel('E-posta').first().fill(email);
      await site.getByLabel('Şifreniz').first().fill(PW);
      await site.getByRole('button', { name: 'Giriş yap', exact: true }).click();
      const box = site.getByLabel(/Onaylamak için bayi\/zirai danışman adını yazın/);
      await box.waitFor({ timeout: 15000 });
      await box.fill('Başka Bayi');
      await site.getByRole('button', { name: /Evet, hesabımı/ }).click();
      await site.getByText(/danışman adıyla aynı değil/).waitFor({ timeout: 10000 });
      if (sql('select count(*) from public.dealers') === '0') throw new Error('yanlış adla silindi');
      await box.fill(dealer);
      await site.getByRole('button', { name: /Evet, hesabımı/ }).click();
      await site.getByText('Hesabınız silindi.').waitFor({ timeout: 15000 });
      const left =
        sql(`select (select count(*) from public.dealers where name = '${dealer.replaceAll("'", "''")}')
      + (select count(*) from public.farmers) + (select count(*) from public.fertilization_plans) + (select count(*) from auth.users where email = '${email}')`);
      if (left !== '0') throw new Error(`silinmeyen kayıt: ${left}`);
    },
  );
} catch {
  // İlk hatada durulur; sonuç listesinde ve ekran görüntüsünde (…-HATA.png) görünür.
} finally {
  console.log(results.join('\n'));
  await browser.close();
}
const failed = results.some((r) => r.startsWith('KALDI'));
console.log(failed ? '\nSONUÇ: HATA VAR' : `\nSONUÇ: ${results.length} adımın hepsi geçti`);
process.exit(failed ? 1 : 0);
