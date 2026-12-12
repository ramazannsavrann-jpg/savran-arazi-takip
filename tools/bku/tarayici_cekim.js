// BKÜ tam çekim — https://bku.tarimorman.gov.tr/ sayfasında (Türkiye IP'si) tarayıcı konsolunda çalışır.
// Kaldığı yerden devam eder: ilerleme localStorage'da (bku_l_*, bku_ltotal, bku_idx, bku_p_<id>, bku_fail).
// Alınan: ürün adı, etkili madde, bitki, zararlı/hastalık, hasat arası süre, tavsiye durumu. Doz alınmaz.
window.__delay = 1000;
const sleep = ms => new Promise(r => setTimeout(r, ms));

window.bkuQ = function (path, cols, order, start, length, extra) {
  const p = new URLSearchParams({ draw: '1' });
  cols.forEach((c, i) => {
    p.set(`columns[${i}][data]`, c); p.set(`columns[${i}][name]`, ''); p.set(`columns[${i}][searchable]`, 'true');
    p.set(`columns[${i}][orderable]`, 'true'); p.set(`columns[${i}][search][value]`, ''); p.set(`columns[${i}][search][regex]`, 'false');
  });
  p.set('order[0][column]', String(order)); p.set('order[0][dir]', 'desc'); p.set('start', String(start));
  p.set('length', String(length)); p.set('search[value]', ''); p.set('search[regex]', 'false');
  for (const k in (extra || {})) p.set(k, extra[k]);
  p.set('_', Date.now());
  return fetch(path + '?' + p, { credentials: 'same-origin', headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json, text/javascript, */*; q=0.01' } })
    .then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
};

const decode = s => s.replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

// Ürün tavsiyeleri oturuma bağlı: önce detay sayfası açılır, sonra tavsiye servisi çağrılır. Paralel çalıştırmayın.
window.bkuFetchOne = async function (id, name) {
  const T = ['bitkiAdi', 'zararliAdi', 'tavsiyeDurumu', 'dozu', 'ilacHasatArasiSure', 'tavsiyeTarihi', 'id'];
  const h = await fetch('/BKURuhsat/Details/' + id, { credentials: 'same-origin' }).then(r => { if (!r.ok) throw new Error('detay ' + r.status); return r.text(); });
  const m = h.match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
  const ad = m ? decode(m[1]).replace(/\s+/g, '') : '';
  if (ad && ad !== String(name).replace(/\s/g, '')) throw new Error('ad uyusmuyor: ' + ad);
  await sleep(window.__delay);
  let rows = [], start = 0, tot = 1;
  while (start < tot) {
    const j = await bkuQ('/BKURuhsat/RuhsataAitPublicTavsiyeleriGetir', T, 5, start, 100);
    tot = j.recordsTotal; rows = rows.concat(j.data); start += 100;
    if (start < tot) await sleep(window.__delay);
  }
  const u = {};
  rows.forEach(x => { const k = [(x.bitkiAdi || '').trim(), (x.zararliAdi || '').trim(), (x.ilacHasatArasiSure || '').trim(), (x.tavsiyeDurumu || '').trim()]; u[k.join('\u0001')] = k; });
  localStorage.setItem('bku_p_' + id, JSON.stringify({ v: 2, n: tot, r: Object.values(u) }));
};

// Büyük veri için IndexedDB arşivi (localStorage ~5M karakter sınırı). bkuArsivle() bitmiş kayıtları taşır.
window.bkuDB = () => new Promise((res, rej) => { const r = indexedDB.open('bku', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
window.bkuArsivle = async function () {
  const db = await bkuDB(); const keys = Object.keys(localStorage).filter(k => k.startsWith('bku_p_'));
  await new Promise((res, rej) => { const tx = db.transaction('p', 'readwrite'); const st = tx.objectStore('p'); keys.forEach(k => st.put(localStorage.getItem(k), k)); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
  keys.forEach(k => localStorage.removeItem(k)); return keys.length;
};
window.bkuArsivKeys = async function () { const db = await bkuDB(); return new Promise(res => { const q = db.transaction('p', 'readonly').objectStore('p').getAllKeys(); q.onsuccess = () => res(new Set(q.result)); }); };
window.bkuGet = async function (key) { const v = localStorage.getItem(key); if (v) return v; const db = await bkuDB(); return new Promise(res => { const g = db.transaction('p', 'readonly').objectStore('p').get(key); g.onsuccess = () => res(g.result || null); }); };

window.bkuRun = async function () {
  if (window.__S && window.__S.running) return 'zaten calisiyor';
  const S = window.__S = { running: true, phase: 'liste', ok: 0, fail: 0, consec: 0, stopped: null, last: null, times: [], started: new Date().toISOString() };
  const fails = JSON.parse(localStorage.getItem('bku_fail') || '[]');
  async function proc(id, name) {
    const t0 = Date.now(); let okk = false, err = null;
    for (let t = 0; t < 3 && !okk; t++) { try { await bkuFetchOne(id, name); okk = true; } catch (e) { err = String(e); await sleep(15000); } }
    if (okk) { S.ok++; S.consec = 0; } else { S.fail++; S.consec++; fails.push([id, err]); localStorage.setItem('bku_fail', JSON.stringify(fails)); }
    S.last = [id, name, err]; S.times.push(Date.now() - t0); if (S.times.length > 50) S.times.shift();
    await sleep(window.__delay);
  }
  try {
    // 1) Ürün listesi (sunucu sayfa başına en fazla 100 verir)
    const L = ['compoundName', 'itsRuhsatDurum', 'aktifMaddeName', 'ruhsatSahibiFirma', 'ruhsatTarihi', 'ruhsatNo', 'formulasyonName', 'id'];
    let total = +(localStorage.getItem('bku_ltotal') || 0);
    for (let s = 0; total === 0 || s < total; s += 100) {
      if (localStorage.getItem('bku_l_' + s)) continue;
      let j = null;
      for (let t = 0; t < 3 && !j; t++) { try { j = await bkuQ('/BKURuhsat/RuhsatIndeksGetir', L, 4, s, 100, { param1: '' }); } catch (e) { await sleep(15000); } }
      if (!j) throw new Error('liste parcasi alinamadi ' + s);
      total = j.recordsTotal; localStorage.setItem('bku_ltotal', String(total));
      localStorage.setItem('bku_l_' + s, JSON.stringify(j.data.map(d => [d.id, d.compoundName, d.aktifMaddeName, d.itsRuhsatDurum])));
      await sleep(window.__delay);
    }
    let list = []; for (let s = 0; s < total; s += 100) list = list.concat(JSON.parse(localStorage.getItem('bku_l_' + s)));
    S.total = list.length;
    // 2) Zararlısız (eski biçim) kayıtları yeniden çek
    const done = +(localStorage.getItem('bku_idx') || 0);
    const redo = [];
    for (let i = 0; i < done; i++) { const p = JSON.parse((await bkuGet('bku_p_' + list[i][0])) || 'null'); if (!p || p.v !== 2) redo.push(list[i]); }
    S.phase = 'duzeltme'; S.redoTotal = redo.length; S.redoDone = 0;
    for (const [id, name] of redo) { if (S.pause) { S.stopped = 'durduruldu'; break; } await proc(id, name); S.redoDone++; if (S.consec >= 10) { S.stopped = '10 ardisik hata'; break; } }
    // 3) Kalan ürünler
    if (!S.stopped) {
      S.phase = 'urunler'; S.idx = done;
      for (let i = S.idx; i < list.length; i++) {
        if (S.pause) { S.stopped = 'durduruldu'; break; }
        await proc(list[i][0], list[i][1]); S.idx = i + 1; localStorage.setItem('bku_idx', String(i + 1));
        if (i % 500 === 499) await bkuArsivle();
        if (S.consec >= 10) { S.stopped = '10 ardisik hata'; break; }
      }
      if (!S.stopped) S.phase = 'bitti';
    }
  } catch (e) { S.stopped = String(e); }
  S.running = false; S.finished = new Date().toISOString();
};
