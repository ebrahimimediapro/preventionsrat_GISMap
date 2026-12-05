
// ---------- Orientierung: Straßennamen, Standort, Kartenmitte ----------
map.createPane("labels"); map.getPane("labels").style.zIndex = 475; map.getPane("labels").style.pointerEvents = "none";
const labelGroup = L.layerGroup().addTo(map);
L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);
map.attributionControl.addAttribution(`<a href="${LEGAL_ROOT}impressum.html">Impressum</a> · <a href="${LEGAL_ROOT}datenschutz.html">Datenschutz</a>`);
function drawLabels() {
  labelGroup.clearLayers();
  const z = map.getZoom(); if (z < 14.5) return;
  const maxRank = z < 15.5 ? 2 : z < 16.5 ? 3 : 4, minLen = z < 16 ? 250 : z < 17 ? 100 : 0;
  const view = map.getBounds().pad(0.05), placed = [];
  const cand = DATA.streets.filter(s => s[4] <= maxRank && s[5] >= minLen && view.contains([s[1], s[2]])).sort((a, b) => a[4] - b[4] || b[5] - a[5]);
  for (const [name, lat, lon, ang, rank] of cand) {
    const major = rank <= 2, w = name.length * (major ? 7.2 : 6.5) + 6, h = 14, r = ang * Math.PI / 180;
    const bw = Math.abs(w * Math.cos(r)) + Math.abs(h * Math.sin(r)), bh = Math.abs(w * Math.sin(r)) + Math.abs(h * Math.cos(r));
    const p = map.latLngToContainerPoint([lat, lon]);
    if (placed.some(q => Math.abs(q.x - p.x) < (q.w + bw) / 2 && Math.abs(q.y - p.y) < (q.h + bh) / 2)) continue;
    placed.push({ x: p.x, y: p.y, w: bw, h: bh });
    labelGroup.addLayer(L.marker([lat, lon], { pane: "labels", interactive: false, keyboard: false, icon: L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="slabel${major ? " major" : ""}" style="transform:translate(-50%,-50%) rotate(${ang}deg)">${esc(name)}</div>` }) }));
  }
}
map.on("zoomend moveend", drawLabels);

const whereEl = $("where");
let whereMsgUntil = 0;
function showWhere(html, hold) { whereEl.innerHTML = html; whereEl.hidden = false; if (hold) whereMsgUntil = Date.now() + hold; }
function centerWhere() {
  if (Date.now() < whereMsgUntil) return;
  const c = map.getCenter(), st = stadtteilAt(c.lat, c.lng);
  showWhere(st ? `Kartenmitte: <b>${esc(st)}</b>` : "Kartenmitte außerhalb des Stadtbezirks");
}
map.on("moveend", centerWhere);
let meLayer = null;
applyTheme(themeNow, false);
$("themeBtn").addEventListener("click", () => applyTheme(THEMES[(THEMES.findIndex(t => t[0] === themeNow) + 1) % THEMES.length][0], true));
$("locateBtn").addEventListener("click", () => {
  showWhere("Standort wird gesucht …", 4000);
  map.locate({ enableHighAccuracy: true, timeout: 12000 });
});
map.on("locationfound", e => {
  if (meLayer) map.removeLayer(meLayer);
  const { lat, lng } = e.latlng, acc = Math.round(e.accuracy);
  meLayer = L.layerGroup([
    L.circle(e.latlng, { radius: Math.min(e.accuracy, 1500), color: "#2563eb", weight: 1, fillOpacity: 0.1, interactive: false }),
    L.marker(e.latlng, { icon: L.divIcon({ className: "", html: '<div class="me-dot"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), keyboard: false, interactive: false }),
  ]).addTo(map);
  if (gpsInside(lat, lng, acc)) {
    const st = nearestStadtteil(lat, lng);
    map.setView(e.latlng, Math.max(map.getZoom(), acc > 150 ? 16 : 17), { animate: false });
    showWhere(`Sie sind hier: <b>${esc(st)}</b>${acc > 100 ? ` · ungenau, ±${acc} m` : ""}`, 8000);
  } else {
    const d = Math.round(distToBezirk(lat, lng));
    map.fitBounds(L.latLngBounds([e.latlng]).extend(bounds).pad(0.05), { animate: false });
    showWhere(acc > 300 ? `Ihr Gerät kann den Standort nur grob bestimmen (±${acc} m). Bitte tippen Sie den Ort auf der Karte an.` : `Ihr Standort (blauer Punkt) liegt etwa ${d} m außerhalb des Stadtbezirks. Stimmt das nicht, ist die Ortung ungenau.`, 12000);
  }
});
map.on("locationerror", () => showWhere("Standort nicht verfügbar. Bitte Ortungsfreigabe im Browser erlauben.", 8000));
$("homeBtn").addEventListener("click", () => { whereMsgUntil = 0; map.flyToBounds(bounds, { padding: [10, 10], duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.5 }); });
$("fabReport").addEventListener("click", () => wizOpen());
