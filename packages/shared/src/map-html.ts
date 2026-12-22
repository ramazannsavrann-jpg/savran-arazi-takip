/**
 * Harita sayfası (MapLibre GL JS + OpenFreeMap; ücretsiz, anahtarsız — KARARLAR 40).
 * Telefonda WebView, webde iframe içinde AYNI HTML çalışır; iletişim JSON mesajlarla:
 *   harita → uygulama: {type:'ready'} | {type:'tap', id} | {type:'pick', lat, lng} | {type:'error', message}
 *   uygulama → harita: window.__cmd({type:'points', points, selected}) | {type:'select', selected} | {type:'center', lat, lng}
 *     | {type:'focus', lat, lng} (yakınlaştırmadan ortala; alttaki kart açılınca)
 * Kütüphane sürümü sabit ve bütünlük özetiyle (SRI) yüklenir.
 */
export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  color: string;
  /** Yuvarlağın içindeki yazı: kaç gündür gidilmediği ya da "Hiç" (KARARLAR 112). */
  text: string;
  textColor: string;
  label: string;
};
export type MapInit =
  | { mode: 'fields'; points: MapPoint[]; selected: string[] }
  | {
      mode: 'pick';
      pick: { lat: number; lng: number };
      zoom: number;
      /** Kayıtlı konum: gri, sürüklenmez işaret (yeni konum seçilirken eskisi de görünsün). */
      saved?: { lat: number; lng: number } | null;
    };

export const MAPLIBRE = {
  js: 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.js',
  jsSri: 'sha384-nXMl9YiLoSG5KBPTFgvxVuIqQQcqIvo0bFrvoEaGJC6r7IibIzF1S36Zbf/sKBtL',
  css: 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.css',
  cssSri: 'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK',
  style: 'https://tiles.openfreemap.org/styles/liberty',
};

const esc = (json: string) => json.replace(/</g, '\\u003c');

export function mapHtml(init: MapInit): string {
  return `<!DOCTYPE html>
<html lang="tr"><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="${MAPLIBRE.css}" integrity="${MAPLIBRE.cssSri}" crossorigin="anonymous" />
<style>
  html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #E8EEF5; }
  .pin { position: relative; width: 42px; height: 42px; border-radius: 50%; border: 3px solid #fff;
         box-shadow: 0 2px 6px rgba(0,0,0,.45); display: flex; align-items: center; justify-content: center;
         font: 800 17px system-ui, sans-serif; white-space: nowrap; cursor: pointer; box-sizing: border-box; }
  .pin.sel { width: 48px; height: 48px; border-color: #102A43; }
  .pin.t3 { font-size: 14px; } .pin.t4 { font-size: 11px; } .pin.t6 { font-size: 10px; letter-spacing: -.2px; }
  .ord { position: absolute; top: -12px; right: -12px; min-width: 24px; height: 24px; border-radius: 12px; background: #102A43;
         border: 2px solid #fff; color: #fff; font: 800 13px system-ui, sans-serif; display: flex; align-items: center;
         justify-content: center; box-sizing: border-box; } /* rota sırası */
  .hit { padding: 6px; } /* büyük dokunma alanı */
  .maplibregl-ctrl-attrib { font-size: 11px; }
</style>
</head><body>
<div id="map" role="application" aria-label="Harita"></div>
<script src="${MAPLIBRE.js}" integrity="${MAPLIBRE.jsSri}" crossorigin="anonymous"></script>
<script>
(function () {
  var INIT = ${esc(JSON.stringify(init))};
  function send(msg) {
    var s = JSON.stringify(msg);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else if (window.parent !== window) window.parent.postMessage({ source: 'savran-map', data: s }, '*');
  }
  if (!window.maplibregl) { send({ type: 'error', message: 'maplibre_load' }); return; }
  var map = new maplibregl.Map({
    container: 'map', style: '${MAPLIBRE.style}', center: [35.2, 39.0], zoom: 5,
    attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false
  });
  map.touchZoomRotate.disableRotation();
  map.on('error', function (e) { if (e && e.error && /style/i.test(String(e.error.message))) send({ type: 'error', message: 'style' }); });
  var markers = {};

  function pinEl(p, idx) {
    var hit = document.createElement('div'); hit.className = 'hit';
    var n = p.text.length;
    var el = document.createElement('div');
    el.className = 'pin' + (idx >= 0 ? ' sel' : '') + (n >= 6 ? ' t6' : n >= 4 ? ' t4' : n === 3 ? ' t3' : '');
    el.style.background = p.color; el.style.color = p.textColor; el.textContent = p.text;
    if (idx >= 0) { var ord = document.createElement('span'); ord.className = 'ord'; ord.textContent = String(idx + 1); el.appendChild(ord); }
    el.setAttribute('role', 'button'); el.setAttribute('aria-label', p.label);
    el.setAttribute('data-id', p.id);
    hit.appendChild(el);
    hit.addEventListener('click', function (ev) { ev.stopPropagation(); send({ type: 'tap', id: p.id }); });
    return hit;
  }
  function setPoints(points, selected, fit) {
    Object.keys(markers).forEach(function (k) { markers[k].remove(); }); markers = {};
    points.forEach(function (p) {
      markers[p.id] = new maplibregl.Marker({ element: pinEl(p, selected.indexOf(p.id)) }).setLngLat([p.lng, p.lat]).addTo(map);
    });
    if (fit && points.length) {
      var b = new maplibregl.LngLatBounds();
      points.forEach(function (p) { b.extend([p.lng, p.lat]); });
      map.fitBounds(b, { padding: 60, maxZoom: 15, duration: 0 });
    }
  }
  var last = INIT.mode === 'fields' ? INIT.points : [];
  window.__cmd = function (cmd) {
    if (cmd.type === 'points') { last = cmd.points; setPoints(cmd.points, cmd.selected || [], !!cmd.fit); }
    else if (cmd.type === 'select') { setPoints(last, cmd.selected || [], false); }
    else if (cmd.type === 'focus') { map.resize(); map.easeTo({ center: [cmd.lng, cmd.lat], duration: 300 }); }
    else if (cmd.type === 'center') { map.easeTo({ center: [cmd.lng, cmd.lat], zoom: Math.max(map.getZoom(), 16) }); if (pickMarker) { pickMarker.setLngLat([cmd.lng, cmd.lat]); send({ type: 'pick', lat: cmd.lat, lng: cmd.lng }); } }
  };
  var pickMarker = null;
  map.on('load', function () {
    if (INIT.mode === 'fields') setPoints(INIT.points, INIT.selected, true);
    else {
      map.jumpTo({ center: [INIT.pick.lng, INIT.pick.lat], zoom: INIT.zoom });
      if (INIT.saved) new maplibregl.Marker({ color: '#7B8794', scale: 1.1 }).setLngLat([INIT.saved.lng, INIT.saved.lat]).addTo(map);
      pickMarker = new maplibregl.Marker({ draggable: true, color: '#1769D2', scale: 1.6 })
        .setLngLat([INIT.pick.lng, INIT.pick.lat]).addTo(map);
      var report = function () { var c = pickMarker.getLngLat(); send({ type: 'pick', lat: c.lat, lng: c.lng }); };
      pickMarker.on('dragend', report);
      map.on('click', function (e) { pickMarker.setLngLat(e.lngLat); report(); });
    }
    send({ type: 'ready' });
  });
})();
</script>
</body></html>`;
}
