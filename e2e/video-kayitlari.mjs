// Kullanım videosu sahneleri (Ramazan, 2026-12-19). Mağaza görsellerindeki yöntem: yerel Supabase + web sürümü
// (localhost:8081) + Playwright. Her sahne ayrı tarayıcı oturumunda kaydedilir, sonra MP4'e çevrilir.
// Dokunulan yerde mavi halka çıkar (yalnız kayıtta; uygulama koduna dokunulmaz). Sponsor verisi yoktur.
// Kullanım: temiz yerel Supabase (npx supabase db reset) + web sürümü geliştirici uyarıları kapalı açıkken
//   (cd apps/mobile && npx expo start --web --port 8081 --no-dev --minify), sonra:
//   node e2e/video-kayitlari.mjs video/sahneler [sahne-no ...]
import { execSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { PW, seed, sql } from './video-veri.mjs';

const OUT = process.argv[2] ?? 'video/sahneler';
const ONLY = process.argv.slice(3);
const APP = 'http://localhost:8081';
const TMP = '/tmp/video-ham';
mkdirSync(OUT, { recursive: true });
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

if (sql('select count(*) from public.dealers') === '0') await seed();

const VIEW = { width: 390, height: 844 };
const KUMLUCA = { latitude: 36.3312, longitude: 30.4471 };
const browser = await chromium.launch();

/** Dokunma halkası: kayıtta parmağın nereye bastığı görünür. */
const TOUCH = `
addEventListener('pointerdown', (e) => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:' + (e.clientX - 22) + 'px;top:' + (e.clientY - 22) +
    'px;width:44px;height:44px;border-radius:50%;background:rgba(23,105,210,.28);border:3px solid rgba(23,105,210,.85);' +
    'pointer-events:none;z-index:2147483647;transform:scale(.6);opacity:1;transition:transform .45s ease-out,opacity .6s ease-out';
  document.documentElement.appendChild(d);
  requestAnimationFrame(() => { d.style.transform = 'scale(1.25)'; d.style.opacity = '0'; });
  setTimeout(() => d.remove(), 700);
}, true);`;

const ctxOpts = (extra = {}) => ({
  viewport: VIEW,
  deviceScaleFactor: 2,
  locale: 'tr-TR',
  timezoneId: 'Europe/Istanbul',
  geolocation: KUMLUCA,
  permissions: ['geolocation'],
  ...extra,
});

/** Kayıtsız oturumda giriş yapar, oturum bilgisini döndürür (giriş ekranı videoya girmesin). */
async function session(role, email) {
  const c = await browser.newContext(ctxOpts());
  const p = await c.newPage();
  await p.goto(APP);
  await p.getByText(role).filter({ visible: true }).first().click();
  await p.getByLabel('E-posta adresiniz').filter({ visible: true }).fill(email);
  await p.getByLabel('Şifreniz').filter({ visible: true }).fill(PW);
  await p.getByRole('button', { name: 'Giriş yap', exact: true }).filter({ visible: true }).click();
  await p.waitForTimeout(5000);
  const s = await c.storageState();
  await c.close();
  return s;
}
const DEALER = 'Bayi / Danışman girişi';
const FARMER = 'Çiftçi girişi';

const v = (loc) => loc.filter({ visible: true });
function helpers(p) {
  const pause = (ms = 900) => p.waitForTimeout(ms);
  const tap = async (loc, wait = 900) => {
    const l = loc.first();
    await l.waitFor({ timeout: 20000 });
    await l.scrollIntoViewIfNeeded();
    await pause(700);
    await l.click();
    await pause(wait);
  };
  const text = (s, o) => v(p.getByText(s, o));
  const btn = (s, o) => v(p.getByRole('button', { name: s, ...o }));
  const label = (s) => v(p.getByLabel(s));
  const type = async (loc, s) => {
    const l = loc.first();
    await l.scrollIntoViewIfNeeded();
    await pause(500);
    await l.click();
    await l.fill('');
    await l.pressSequentially(s, { delay: 65 });
    await pause(500);
  };
  const see = async (s, o, ms = 1500) => {
    await text(s, o).first().waitFor({ timeout: 20000 });
    await pause(ms);
  };
  /** Yavaş kaydırma (parmakla kaydırır gibi). */
  const scroll = async (dy, steps = 12) => {
    await p.mouse.move(195, 500);
    for (let i = 0; i < steps; i++) {
      await p.mouse.wheel(0, dy / steps);
      await p.waitForTimeout(45);
    }
    await pause(700);
  };
  return { pause, tap, text, btn, label, type, see, scroll };
}

const made = [];
/**
 * Bir sahne. Görüntü CDP ekran yayınından alınır (telefon çözünürlüğü 780×1688; Playwright'ın kendi video
 * kaydı küçük kalıyor). Kareler zaman damgasıyla saklanır, ffmpeg 30 fps MP4 yapar.
 */
async function scene(name, state, start, fn) {
  if (ONLY.length && !ONLY.some((n) => name.startsWith(n))) return;
  const dir = `${TMP}/${name}`;
  mkdirSync(dir, { recursive: true });
  const c = await browser.newContext(ctxOpts({ storageState: state ?? undefined }));
  await c.addInitScript(TOUCH);
  const p = await c.newPage();
  const h = helpers(p);
  const frames = [];
  let rec = false;
  const cdp = await c.newCDPSession(p);
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    if (!rec) return;
    const f = `${dir}/${String(frames.length).padStart(6, '0')}.jpg`;
    writeFileSync(f, Buffer.from(data, 'base64'));
    frames.push([f, metadata.timestamp]);
  });
  try {
    await p.goto(`${APP}${start.path}`);
    await h.text(start.wait).first().waitFor({ timeout: 60000 });
    await p.waitForTimeout(2500); // açılış hareketleri bitsin
    rec = true;
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 780, maxHeight: 1688 });
    await p.waitForTimeout(800);
    await fn(p, h);
    await p.waitForTimeout(1500);
    const end = Date.now() / 1000;
    await cdp.send('Page.stopScreencast');
    rec = false;
    await c.close();
    if (frames.length < 2) throw new Error('kare gelmedi');
    let list = '';
    frames.forEach(([f, t], i) => {
      const next = i + 1 < frames.length ? frames[i + 1][1] : end;
      list += `file '${f}'\nduration ${Math.max(0.001, next - t).toFixed(4)}\n`;
    });
    list += `file '${frames.at(-1)[0]}'\n`;
    writeFileSync(`${dir}/list.txt`, list);
    execSync(
      `ffmpeg -y -loglevel error -f concat -safe 0 -i ${dir}/list.txt -vf "fps=30,scale=780:1688:flags=lanczos,format=yuv420p" -c:v libx264 -preset veryfast -crf 18 -movflags +faststart ${OUT}/${name}.mp4`,
    );
    rmSync(dir, { recursive: true, force: true });
    made.push(name);
    console.log(`TAMAM  ${name}`);
    return true;
  } catch (e) {
    await p.screenshot({ path: `${TMP}/${name}-HATA.png` }).catch(() => {});
    console.log(`HATA   ${name}: ${String(e.message).split('\n')[0]}`);
    await c.close().catch(() => {});
    return false;
  }
}

async function mailCode(email) {
  for (let i = 0; i < 40; i++) {
    const list = await (
      await fetch(`http://127.0.0.1:54324/api/v1/search?query=to:${encodeURIComponent(email)}`)
    ).json();
    const m = list.messages?.[0];
    if (m) {
      const full = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${m.ID}`)).json();
      const code = /\b(\d{6})\b/.exec(full.Text ?? '')?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`e-posta kodu gelmedi: ${email}`);
}

// =============================================================== SAHNELER
const owner = await session(DEALER, 'sahip@ornek.test');

await scene('01-bayi-kaydi-basvuru-inceleniyor', null, { path: '/', wait: DEALER }, async (p, h) => {
  await h.tap(h.text(DEALER));
  await h.tap(h.text('Hesap oluştur').last());
  await h.type(h.label('Adınız soyadınız'), 'Ali Toprak');
  await h.type(h.label('E-posta adresiniz'), 'ali@ornek.test');
  await h.type(h.label('Yeni şifreniz'), PW);
  await h.tap(h.btn('Hesap oluştur'));
  await h.see('E-postanızı doğrulayın');
  await h.type(h.label(/6 haneli kod/), await mailCode('ali@ornek.test'));
  await h.tap(h.btn('Doğrula'), 1500);
  await h.label('Bayi adı').first().waitFor({ timeout: 20000 });
  await h.pause(1200);
  await h.type(h.label('Bayi adı'), 'Toprak Tarım');
  await h.type(h.label('Bayi telefonu'), '0242 111 22 33');
  await h.type(p.getByLabel('İl', { exact: true }).filter({ visible: true }), 'Antalya');
  await h.type(p.getByLabel('İlçe', { exact: true }).filter({ visible: true }), 'Kumluca');
  await h.tap(h.btn(/Başvur/), 1500);
  // Başvuru otomatik onaylanır (canlıdaki gibi): bayi menüsü hemen açılır.
  await h.see('Gübreleme Planlaması', undefined, 3500);
});

/** Bayi: alt çubuktan bölüm, ya da "Diğer" panelinden öğe. */
async function menu(p, h, item) {
  if (['Planlar', 'Çiftçiler', 'Ziyaret', 'Diğer'].includes(item)) {
    await h.tap(v(p.getByRole('tab', { name: item, exact: true })));
    return;
  }
  await h.tap(v(p.getByRole('tab', { name: 'Diğer', exact: true })), 1200);
  await h.tap(v(p.getByRole('button', { name: item, exact: true })).last(), 1500);
}
/** Uygulamadaki "Geri" düğmesiyle n ekran geri (sayfa yeniden yüklenmez, açılış ekranı görünmez). */
async function back(p, h, n = 1) {
  for (let i = 0; i < n; i++) await h.tap(h.btn('Geri', { exact: true }).last(), 1200);
}
const PLANS = { path: '/dealer/plans', wait: 'Gübreleme Planlaması' };

await scene('02a-calisan-davet-sahip', owner, PLANS, async (p, h) => {
  const no = sql(
    "select p.member_no from public.profiles p join auth.users u on u.id = p.id where u.email = 'yeni-calisan@ornek.test'",
  );
  await menu(p, h, 'Çalışanlar');
  await h.see('Çalışanın üye numarası', undefined, 2500);
  await h.type(h.label(/üye numarası/i), String(no));
  await h.tap(h.btn(/Çalışan ekle/), 1500);
  await h.see(/Onay bekliyor/, undefined, 3000);
});
await scene(
  '02b-calisan-davet-onay',
  await session(DEALER, 'yeni-calisan@ornek.test'),
  { path: '/', wait: /sizi çalışan olarak eklemek istiyor/ },
  async (p, h) => {
    await h.pause(1500);
    await h.tap(h.btn('Onayla'), 2000);
    await h.see('Gübreleme Planlaması', undefined, 3000);
  },
);

await scene('03-musteri-arazi-ekleme-harita-konum', owner, PLANS, async (p, h) => {
  await menu(p, h, 'Çiftçiler');
  await h.see('Ayşe Arslan', undefined, 1200);
  await h.tap(h.text('Çiftçi ekle', { exact: true }).last(), 1500);
  await h.type(h.label(/Ad soyad/), 'Ali Öztürk');
  await h.type(h.label(/^Telefon/), '0532 444 55 66');
  await h.type(h.label(/Köy/), 'Beykonak');
  await h.tap(h.btn(/Kaydet/), 2000);
  await h.tap(h.text('Ali Öztürk'), 2000);
  await h.tap(h.text('Arazi ekle'), 1500);
  await h.type(h.label(/Arazi \/ sera adı/), 'Yeni Sera');
  await h.type(h.label(/Alan \(dekar\)/), '4,5');
  await h.tap(h.text('Biber', { exact: true }));
  await h.tap(h.btn(/Kaydet/), 2000);
  await h.tap(h.text('Yeni Sera'), 2000);
  await h.tap(h.btn(/Konumu belirle/), 5000);
  // Haritada araziye dokunur, iğne oraya gelir.
  await p.mouse.click(230, 430);
  await h.pause(1500);
  await h.tap(h.btn('Bu konumu kaydet'), 2500);
  await h.see(/Konum kayıtlı/, undefined, 2500);
});

// 07 önce kaydedilir: Mehmet Demir uygulamaya bağlanınca 04'te "Çiftçiye gönder" çıkar.
let code = '';
await scene('07a-ciftci-baglama-kodu-bayi', owner, PLANS, async (p, h) => {
  await menu(p, h, 'Çiftçiler');
  await h.type(h.label('Çiftçi ara'), 'Mehmet');
  await h.tap(h.text('Mehmet Demir').last(), 2000);
  await h.tap(h.text('Bağlantı kodu oluştur'), 2500);
  await h.see(/30 dakika/, undefined, 1000);
  code = (
    /(\d)\s*(\d)\s*(\d)\s*(\d)/.exec((await p.innerText('body')).split('Bağlantı kodu').slice(1).join(' ')) ??
    []
  )
    .slice(1, 5)
    .join('');
  await h.scroll(350);
  await h.pause(3000);
});
await scene(
  '07b-ciftci-kodla-baglanma-plan-gorme',
  await session(FARMER, 'ciftci@ornek.test'),
  { path: '/', wait: 'Bayi kodunu gir' },
  async (p, h) => {
    if (!code) throw new Error('kod yok');
    await h.tap(h.text('Bayi kodunu gir'), 1500);
    await h.type(h.label('Bağlantı kodu'), code);
    await h.tap(h.btn('Bağlan'), 2000);
    await h.see(/bayisine bağlandınız/, undefined, 2500);
    await h.tap(h.btn(/Planlarım/), 2000);
    await h.see('Domates Serası', undefined, 2000);
    await h.tap(h.btn('Planı aç'), 2000);
    await h.see('1. Sulama', undefined, 1500);
    await h.scroll(500, 16);
    await h.pause(2000);
  },
);

await scene('04-gubreleme-plani-yazma', owner, PLANS, async (p, h) => {
  await h.tap(h.btn('Yeni plan', { exact: true }), 1500);
  await h.see('Hangi müşteri?', undefined, 1200);
  await h.tap(h.text('Mehmet Demir').last(), 2000);
  await h.see('Yeni gübreleme planı', undefined, 1500);
  await h.tap(h.btn('Gübre ekle'), 1500);
  await h.see(/1\. Sulama için gübre seçin/, undefined, 1000);
  await h.see(/Sık kullanılanlar/, undefined, 1500);
  await h.tap(v(p.getByRole('checkbox', { name: /16-8-24/ })));
  await h.type(h.label('Gübre ara'), 'humik');
  await h.tap(v(p.getByRole('checkbox', { name: /Humik asit/ })));
  await h.tap(h.btn('2 gübreyi 1. Sulamaya ekle'), 1500);
  await h.type(h.label('16-8-24: Dekara miktar'), '2,5');
  await h.type(h.label('Humik asit: Dekara miktar'), '1');
  await h.tap(h.label(/Humik asit.*: Birim L/));
  await h.tap(h.btn('Sulama ekle'), 1200);
  await h.tap(h.btn('Gübre ekle').last(), 1500);
  await h.see(/2\. Sulama için gübre seçin/, undefined, 1000);
  await h.tap(v(p.getByRole('checkbox', { name: /20-10-20/ })));
  await h.tap(h.btn('1 gübreyi 2. Sulamaya ekle'), 1500);
  await h.type(h.label('20-10-20: Dekara miktar'), '3');
  await h.type(h.label(/^Not/), 'Gübrelemeyi sabah erken saatlerde yapınız.');
  await h.tap(h.btn(/^Kaydet$/), 2000);
  await h.see('Bu plan henüz çiftçiye gönderilmedi.', undefined, 1500);
  await h.tap(h.btn('Çiftçiye gönder'), 1500);
  await h.see('Plan çiftçiye gönderildi.', undefined, 3000);
});

await scene('05-bayiye-ozel-urun-katalog', owner, PLANS, async (p, h) => {
  await menu(p, h, 'Gübre kataloğu');
  await h.see('NPK ve saf gübreler', undefined, 1500);
  await h.tap(h.text('NPK ve saf gübreler'), 1500);
  await h.scroll(400);
  await h.scroll(-400);
  await h.tap(h.text('NPK ve saf gübreler'), 1000);
  await h.tap(h.text('Kendi ürününü ekle'), 1500);
  await h.type(h.label(/Ürün adı/), 'Yeşil Vadi Sıvı Karışım');
  await h.tap(h.btn(/Kaydet/), 2000);
  await h.type(h.label('Gübre ara'), 'yeşil vadi');
  await h.see('Yeşil Vadi Sıvı Karışım', undefined, 3000);
});

await scene('06-plan-duzenleme-iptal-iptal-edilenler', owner, PLANS, async (p, h) => {
  await menu(p, h, 'Çiftçiler');
  await h.tap(h.text('Ayşe Arslan').last(), 2000);
  await h.tap(h.text('Büyük Sera'), 2000);
  await h.scroll(450);
  await h.tap(h.text(/Yazan: Emre Kaya/).first(), 2000);
  await h.see('1. Sulama', undefined, 1000);
  await h.tap(h.btn('Düzenle'), 1500);
  await h.see(/Kaydedince güncellenmiş plan oluşur/, undefined, 1500);
  await h.type(h.label('20-10-20: Dekara miktar'), '2,5');
  await h.tap(h.btn(/^Kaydet$/), 2000);
  await h.scroll(500);
  await h.tap(h.btn('Planı iptal et'), 1500);
  await h.tap(h.btn('Evet, iptal et'), 1500);
  await h.see('Plan iptal edildi.', undefined, 2000);
  // Alt çubuk görünene kadar geri (iptal sonrası ekran sayısı değişebilir).
  for (let i = 0; i < 4 && !(await v(p.getByRole('tab', { name: 'Diğer', exact: true })).count()); i++)
    await back(p, h);
  await menu(p, h, 'İptal Edilenler');
  await h.tap(h.text('Tümü', { exact: true }).first(), 1500);
  await h.see('Ayşe Arslan', undefined, 3000);
});

await scene('08-harita', owner, PLANS, async (p, h) => {
  await menu(p, h, 'Harita');
  await h
    .text(/arazi haritada/)
    .first()
    .waitFor({ timeout: 60000 });
  await h.pause(4000);
  // İğneler haritanın içindeki çerçevede; birbirinden ayrık üç iğne seçilir, parmakla dokunur gibi tıklanır.
  const hits = p.frameLocator('iframe').locator('.hit');
  // Yalnız çevresinde başka iğne olmayan (üst üste binmeyen) iğneler seçilir.
  const all = [];
  for (let i = 0; i < (await hits.count()); i++) {
    const bb = await hits.nth(i).boundingBox();
    if (bb) all.push({ i, x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 });
  }
  const picks = all
    .filter((a) => all.every((o) => o === a || Math.hypot(o.x - a.x, o.y - a.y) > 50))
    .map((a) => a.i);
  if (picks.length < 3) throw new Error(`iğne bulunamadı (${picks.length})`);
  // Harita seçilen iğneye kayar: her dokunuştan önce iğnenin yeri yeniden okunur.
  const pin = async (k) => {
    await h.pause(900);
    const bb = await hits.nth(picks[k]).boundingBox();
    await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await h.pause(2000);
  };
  await pin(0);
  await h.tap(h.btn('Rotaya ekle'), 1500);
  await pin(1);
  await h.tap(h.btn('Rotaya ekle'), 1500);
  await pin(2);
  const pop = p
    .context()
    .waitForEvent('page', { timeout: 8000 })
    .catch(() => null);
  await h.tap(h.btn('Yol tarifi'), 1000);
  const tab = await pop;
  if (tab) await tab.close();
  await h.pause(1500);
  await h
    .text(/Rota: 2 arazi/)
    .first()
    .waitFor({ timeout: 8000 })
    .catch(() => {});
  await h.pause(2500);
  await h.tap(h.text('Renkleri ayarla'), 2000);
  await h.see('Harita renkleri', undefined, 1500);
  await h.tap(h.label(/Ziyaret sınırını aştı: renk seçin/), 1500);
  await h.tap(v(p.getByLabel('Sarı', { exact: true })).last(), 1200); // renk paleti gösterilir, sarı kalır (Ramazan: mor istemiyor)
  await h.type(h.label('Ziyaret sınırını aştı: kaç güne kadar?'), '12');
  await h.tap(h.btn('Kaydet'), 1500);
  await h.see('Harita renkleri kaydedildi.', undefined, 2000);
  await h.tap(h.btn('Geri', { exact: true }), 3500);
});

await scene('09-ziyaret-kaydi-ziyaret-tarihleri', owner, PLANS, async (p, h) => {
  await menu(p, h, 'Ziyaret');
  await h.see(/arazi/, undefined, 2000);
  await h.tap(h.text('Sınırı aşan', { exact: true }), 1800);
  await h.tap(h.text('Uzun süredir', { exact: true }), 1800);
  await h.tap(h.text('Hiç gidilmeyen', { exact: true }), 1800);
  await h.tap(h.text('Tümü', { exact: true }).first(), 1500);
  await h.tap(h.text('Osman Koç').last(), 2000);
  await h.see('Son ziyaret', undefined, 1500);
  await h.scroll(900, 20);
  await h.see('Ziyaret geçmişi', undefined, 3000);
});

await scene('10a-eski-planlar-gecmis-sezonlar-bayi', owner, PLANS, async (p, h) => {
  await menu(p, h, 'Çiftçiler');
  await h.type(h.label('Çiftçi ara'), 'Mehmet');
  await h.tap(h.text('Mehmet Demir').last(), 2000);
  await h.tap(h.text('Domates Serası'), 2000);
  await h.scroll(600, 16);
  await h.scroll(600, 16);
  await h.see('Sezonlar', undefined, 2500);
  await h.scroll(-400);
  await h.tap(h.text(/Yazan: Hasan Yıldız/).first(), 2000);
  await h.see('1. Sulama', undefined, 3000);
});
await scene(
  '10b-eski-planlar-ciftci',
  await session(FARMER, 'ciftci@ornek.test'),
  { path: '/farmer/plans', wait: 'Domates Serası' },
  async (p, h) => {
    await h.scroll(500);
    await h.tap(h.text(/Eski planlar/).first(), 2000);
    await h.see('Eski planlar', undefined, 2000);
    await h.scroll(300);
    await h.pause(1500);
  },
);

await scene('11-ilac-bilgisi-gubre-karisimi', owner, PLANS, async (p, h) => {
  await menu(p, h, 'İlaç Bilgisi');
  await h.see(/Son ilaçlama/, undefined, 1500);
  await h.tap(h.text('Biber', { exact: true }), 2000);
  await h.scroll(500);
  await h.type(h.label(/Ticari isim veya etkili madde/), 'abamectin');
  await h.pause(2500);
  await h.scroll(300);
  await back(p, h);
  await menu(p, h, 'Gübre Karışımı');
  await h.see('Aynı bidona konur mu?', undefined, 1500);
  await h.tap(h.text('Kalsiyum nitrat', { exact: true }), 2500);
  await h.scroll(400);
  await h.pause(2000);
});

await scene('12-ayarlar', owner, PLANS, async (p, h) => {
  await menu(p, h, 'Ayarlar');
  await h.tap(h.text('Sık kullanılanlar').first(), 1500);
  await h.tap(h.text('15 gün', { exact: true }), 1200);
  await h.tap(h.text('5 gübre', { exact: true }), 1500);
  await h.tap(h.btn('Geri', { exact: true }), 1500);
  await h.tap(h.text('Yazı boyutu').first(), 1500);
  await h.tap(v(p.getByRole('radio', { name: 'Büyük' })), 1800);
  await h.tap(v(p.getByRole('radio', { name: 'Çok büyük' })), 1800);
  await h.tap(v(p.getByRole('radio', { name: 'Normal' })), 1500);
  await back(p, h, 2);
  await menu(p, h, 'Bayi bilgileri');
  await h.see('Bayi adı', undefined, 2500);
  await back(p, h);
  await menu(p, h, 'Hesabım');
  await h.see(/Üye no:/, undefined, 3500);
});

console.log(`\n${made.length} sahne: ${made.join(', ')}`);
await browser.close();
