
// ---------- panel ----------
const $ = id => document.getElementById(id);
const DISTRICTS = ["alle", ...stadtteile.map(f => f.properties.name).sort()];
$("districts").innerHTML = DISTRICTS.map(d => `<button type="button" data-d="${esc(d)}">${d === "alle" ? "Ganzer Bezirk" : esc(d)}</button>`).join("");
$("districts").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  state.district = b.dataset.d; save(); drawBounds(); render(); if (typeof renderIssues === "function") renderIssues(); if (!$("viewSchulweg").hidden) { renderSw(); drawSw(); }
  const f = stadtteile.find(s => s.properties.name === state.district) || bezirk;
  map.flyToBounds(L.geoJSON(f).getBounds(), { padding: [20, 20], duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.6 });
});

const FAMILIES = [
  ["Kinder, Bildung & Soziales", ["jugend", "bildung", "soziales", "religion"]],
  ["Sicherheit & Gesundheit", ["sicherheit", "gesundheit"]],
  ["Freizeit & Natur", ["spielplatz", "sport", "gruen"]],
  ["Alltag & Verkehr", ["oepnv", "nachtleben", "infra"]],
];
const LIST_STEP = 30; let listKey = "", listShown = LIST_STEP, pickOpen = false;
// Orte der Auswahl (Stadtteil, Suche), unabhängig davon, ob die Art auf der Karte an ist
function inScope(m) {
  const p = m.feature.properties;
  if (state.district !== "alle" && p.stadtteil !== state.district) return false;
  const q = state.q.trim().toLowerCase();
  return !q || p._search.includes(q);
}
function placeRow(m) {
  const p = m.feature.properties;
  const sub = [p.name ? typeOf(p) : null, addr(p).split(",")[0], state.district === "alle" ? p.stadtteil : null].filter(Boolean).join(" · ");
  return `<li><button type="button" data-i="${markers.indexOf(m)}"><span class="rico">${ico(p.category, 22)}</span><span class="t">${esc(titleOf(p))}${sub ? `<small>${esc(sub)}</small>` : ""}</span></button></li>`;
}
function setPick(open) {
  pickOpen = open; $("pickPanel").hidden = !open; $("pickBtn").setAttribute("aria-expanded", open);
}
function renderCats() {
  const q = state.q.trim() !== "";
  const scoped = markers.filter(inScope);
  const inDistrict = markers.filter(m => state.district === "alle" || m.feature.properties.stadtteil === state.district);
  const cnt = {}; inDistrict.forEach(m => cnt[m.feature.properties.category] = (cnt[m.feature.properties.category] || 0) + 1);
  const tile = (k, name, n, on) => `<button type="button" class="tile" data-k="${k}" aria-pressed="${on}">${ico(k, 30)}<span class="tl">${name}</span><span class="tc">${n}</span><span class="tick" aria-hidden="true">✓</span></button>`;
  const active = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k;
  $("pickGrid").innerHTML = FAMILIES.map(([title, keys]) => `<div class="pick-fam"><h4>${title}</h4><div class="pick-tiles">${keys.map(k => tile(k, LABEL[k], cnt[k] || 0, state.on.has(k))).join("")}</div></div>`).join("")
    + `<div class="pick-fam"><h4>Zusätzlich</h4><div class="pick-tiles">${tile("unlit", "Unbeleuchtete Wege", DATA.unlit.features.length, state.unlit)}</div></div>`;
  if (active) $("pickGrid").querySelector(`[data-k="${active}"]`)?.focus({ preventScroll: true });
  const n = state.on.size;
  $("pickSummary").textContent = n === 0 ? "Nichts ausgewählt" : n === CATS.length ? "Alle Arten ausgewählt" : `${n} von ${CATS.length} Arten ausgewählt`;
  $("selIcons").innerHTML = [...state.on].map(k => `<span class="si">${ico(k, 18)}</span>`).join("") + (state.unlit ? `<span class="si">${ico("unlit", 18)}</span>` : "");

  const key = [state.q, state.district, [...state.on].sort().join()].join("|");
  if (key !== listKey) { listKey = key; listShown = LIST_STEP; }
  const list = scoped.filter(m => state.on.has(m.feature.properties.category)).sort((a, b) => titleOf(a.feature.properties).localeCompare(titleOf(b.feature.properties), "de"));
  const other = scoped.length - list.length;
  let html = list.slice(0, listShown).map(placeRow).join("");
  if (list.length > listShown) html += `<li class="more"><button type="button" class="more-btn" data-more="1">Weitere ${Math.min(LIST_STEP, list.length - listShown)} von ${list.length - listShown} anzeigen</button></li>`;
  if (!list.length) {
    html = !n ? `<li class="empty"><b>Keine Art ausgewählt.</b> Wählen Sie, was auf der Karte erscheinen soll.<div class="row"><button class="btn" type="button" data-openpick="1">Auswahl öffnen</button></div></li>`
      : q && other ? `<li class="empty"><b>In den gewählten Arten nichts gefunden.</b> In den anderen Arten gibt es ${other} Treffer.<div class="row"><button class="btn" type="button" data-all="1">Alle Arten durchsuchen</button></div></li>`
      : `<li class="empty"><b>Keine Treffer.</b> Prüfen Sie die Schreibweise oder suchen Sie nach einem Teil des Namens.<div class="row"><button class="btn" type="button" id="resetSearch">Suche und Filter zurücksetzen</button></div></li>`;
  }
  $("cats").innerHTML = html;
  const dflt = n === DEFAULT_ON.size && [...state.on].every(k => DEFAULT_ON.has(k)) && !state.unlit && state.district === "alle" && !q;
  $("resetRow").hidden = dflt;
  $("emptyHint").textContent = "";
  $("resTitle").textContent = q || state.district !== "alle" ? `${list.length} Orte gefunden` : `${list.length} Orte im Bezirk`;
}
$("pickBtn").addEventListener("click", () => setPick(!pickOpen));
$("pickDone").addEventListener("click", () => { setPick(false); $("pickBtn").focus(); });
$("pickAll").addEventListener("click", () => { state.on = new Set(CATS.map(c => c[0])); save(); render(); });
$("pickNone").addEventListener("click", () => { state.on = new Set(); save(); render(); });
$("pickGrid").addEventListener("click", e => {
  const b = e.target.closest("[data-k]"); if (!b) return;
  const k = b.dataset.k;
  if (k === "unlit") { state.unlit = !state.unlit; drawUnlit(); }
  else state.on.has(k) ? state.on.delete(k) : state.on.add(k);
  save(); render();
});
$("cats").addEventListener("click", e => {
  if (e.target.closest("[data-more]")) { listShown += LIST_STEP; renderCats(); return; }
  if (e.target.closest("[data-openpick]")) { setPick(true); return; }
  if (e.target.closest("[data-all]")) { state.on = new Set(CATS.map(c => c[0])); save(); render(); return; }
  if (e.target.id === "resetSearch") { state.q = ""; $("q").value = ""; state.district = "alle"; state.on = new Set(DEFAULT_ON); save(); render(); return; }
  const b = e.target.closest("button[data-i]"); if (!b) return;
  const m = markers[+b.dataset.i]; map.setView(m.getLatLng(), Math.max(map.getZoom(), 17)); m.openPopup();
  if (matchMedia("(max-width: 760px)").matches) setSheet(false);
});
$("resetView").addEventListener("click", () => {
  state.on = new Set(DEFAULT_ON); state.unlit = false; state.district = "alle"; state.q = ""; $("q").value = "";
  save(); drawUnlit(); drawBounds(); render(); map.fitBounds(bounds, { padding: [10, 10] });
});
let qT; $("q").addEventListener("input", e => { clearTimeout(qT); qT = setTimeout(() => { state.q = e.target.value; render(); fitToMatches(); }, 120); });


// Suche: Karte auf die Treffer ausrichten (ein Treffer = nah heranzoomen, viele = deren Ausschnitt)
function fitToMatches() {
  if (!state.q.trim() || !lastVis.length) return;
  const b = L.latLngBounds(lastVis.map(m => m.getLatLng()));
  if (lastVis.length === 1) map.setView(b.getCenter(), Math.max(map.getZoom(), 17), { animate: false });
  else map.fitBounds(b, { padding: [40, 40], maxZoom: 17, animate: false });
}
// Zoomabhängige Gruppen: Orte, die auf dem Bildschirm näher als clPx(z) beieinander liegen, werden zu einem Kreis mit Zahl
// zusammengefasst. Weit weg = wenige Kreise (Wo ist viel?), nah dran = einzelne Symbole (Was ist genau hier?).
// Ein Kreis sieht bewusst anders aus als ein Ort: Zahl statt Symbol, farbiger Ring zeigt die Mischung der Arten.
const CL_OFF = 16.5;   // ab Zoom 16,5 immer einzeln
const clPx = z => z < 14.5 ? 60 : z < 15.5 ? 44 : 36;   // Fangradius in Bildschirmpixeln: nah dran nur noch, was sich wirklich überdeckt
let lastVis = [];
const clusterLayers = [];
function clusterIcon(ms) {
  const n = ms.length, cnt = {};
  ms.forEach(m => { const k = m.feature.properties.category; cnt[k] = (cnt[k] || 0) + 1; });
  const parts = CATS.filter(c => cnt[c[0]]);
  let a = 0;
  const ring = parts.map(c => { const from = a; a += cnt[c[0]] / n * 360; return `var(--c-${c[0]}) ${from.toFixed(1)}deg ${a.toFixed(1)}deg`; }).join(", ");
  const s = n < 10 ? 40 : n < 30 ? 48 : 56;
  return { icon: L.divIcon({ className: "ccl-wrap", html: `<span class="ccl" style="width:${s}px;height:${s}px;background:conic-gradient(${ring})"><b>${n}</b></span>`, iconSize: [s, s], iconAnchor: [s / 2, s / 2] }),
    label: `${n} Orte: ` + parts.map(c => `${cnt[c[0]]} × ${c[1]}`).join(", ") };
}
function groupPoints(ms, z) {
  if (z >= CL_OFF) return ms.map(m => [m]);
  const R = clPx(z);
  const pts = ms.map(m => ({ m, p: map.project(m.getLatLng(), z), used: false }));
  const out = [];
  for (const a of pts) {
    if (a.used) continue;
    a.used = true; const g = [a];
    for (const b of pts) if (!b.used && Math.abs(b.p.x - a.p.x) < R && Math.abs(b.p.y - a.p.y) < R && a.p.distanceTo(b.p) < R) { b.used = true; g.push(b); }
    out.push(g.map(x => x.m));
  }
  return out;
}
function drawPois() {
  const z = map.getZoom(), far = z < 14.5;
  const openM = lastVis.find(m => m.isPopupOpen && m.isPopupOpen());   // Popup überlebt das Neuzeichnen (z. B. nach Klick in der Liste)
  poiGroup.clearLayers(); clusterLayers.length = 0;
  let grouped = 0;
  for (const g of groupPoints(lastVis, z)) {
    if (g.length === 1 || (openM && g.includes(openM))) {
      for (const m of g) { if (m._small !== far) { m.setIcon(pinIcon(m.feature.properties.category, far)); m._small = far; } poiGroup.addLayer(m); }
      continue;
    }
    grouped++;
    const b = L.latLngBounds(g.map(m => m.getLatLng())), { icon, label } = clusterIcon(g);
    const c = L.marker(b.getCenter(), { icon, pane: "pois", title: label + ". Antippen zum Heranzoomen.", riseOnHover: true });
    c.bindTooltip(label, { direction: "top", offset: [0, -24], className: "ccl-tip" });
    c.on("click", () => {
      const zf = map.getBoundsZoom(b.pad(0.15));
      map.setView(b.getCenter(), Math.min(19, Math.max(zf, Math.floor(z) + 2)), { animate: !matchMedia("(prefers-reduced-motion: reduce)").matches });
    });
    clusterLayers.push(c); poiGroup.addLayer(c);
  }
  $("zoomNote").hidden = !grouped;
  if (openM && poiGroup.hasLayer(openM)) openM.openPopup();
}
map.on("zoomend", drawPois);
function render() {
  document.querySelectorAll("#districts button").forEach(b => b.setAttribute("aria-pressed", b.dataset.d === state.district));
  renderCats();
  lastVis = visible(); drawPois();
}

function setSheet(open) {
  $("panel").classList.toggle("collapsed", !open);
  $("sheetToggle").setAttribute("aria-expanded", open);
  $("sheetToggle").textContent = open ? "Karte" : "Filter & Liste";
  setTimeout(() => map.invalidateSize(), 50);
}
$("sheetToggle").addEventListener("click", () => setSheet($("panel").classList.contains("collapsed")));
if (matchMedia("(max-width: 760px)").matches) setSheet(false);
