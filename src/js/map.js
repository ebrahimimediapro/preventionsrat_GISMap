
// ---------- map + self-drawn basemap ----------
const bezirk = DATA.boundaries.features.find(f => f.properties.level === "bezirk");
const stadtteile = DATA.boundaries.features.filter(f => f.properties.level === "stadtteil");
const map = L.map("map", { preferCanvas: true, fadeAnimation: false, zoomSnap: 0.25, minZoom: 11, maxZoom: 19, attributionControl: true });
map.attributionControl.setPrefix(false).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>');
const bounds = L.geoJSON(bezirk).getBounds();
map.fitBounds(bounds, { padding: [10, 10] });
map.setMaxBounds(bounds.pad(0.6));

const panes = ["base", "bounds", "zones", "unlit", "pois", "issues"];
panes.forEach((p, i) => { map.createPane(p); map.getPane(p).style.zIndex = 300 + i * 50; });
map.getPane("base").style.pointerEvents = "none";
const baseR = L.canvas({ pane: "base", padding: 0.5 });
const poiR = L.canvas({ pane: "pois", padding: 0.5, tolerance: 6 });

const ROAD = {
  motorway: [5, 7, 11], trunk: [5, 7, 11], primary: [4, 6, 11], secondary: [3.5, 5.5, 11], tertiary: [3, 5, 13],
  unclassified: [2, 4, 14], residential: [2, 4, 14], living_street: [2, 3.5, 14], pedestrian: [2, 3.5, 14], service: [1, 2.2, 15],
};
const PATHS = new Set(["footway", "path", "cycleway", "track", "steps"]);
// Hintergrundkarte: MapLibre GL zeichnet die lokalen OSM-Daten als Vektoren (kein Kachelserver, keine Fremdanfragen).
// Zoomwerte im Stil = Leaflet-Zoom minus 1 (die Anbindung rechnet so).
const MAJOR = ["motorway", "trunk", "primary", "secondary"];
// Linienbreite je Straßenklasse wächst mit dem Zoom (wie vorher auf dem Canvas: Faktor 1,45 pro Stufe, mindestens 0,5)
const zw = w => ["interpolate", ["exponential", 1.45], ["zoom"], 12, w * 0.5, 18, w * Math.pow(1.45, 4)];
function baseSpecs() {
  const specs = [
    { id: "green", type: "fill", source: "green", paint: c => ({ "fill-color": ["match", ["get", "k"], ["forest", "wood"], c.forest, c.green] }) },
    { id: "water-a", type: "fill", source: "water", filter: ["==", ["geometry-type"], "Polygon"], paint: c => ({ "fill-color": c.water }) },
    { id: "water-l", type: "line", source: "water", filter: ["==", ["geometry-type"], "LineString"], layout: { "line-cap": "round" }, paint: c => ({ "line-color": c.water, "line-width": 3 }) },
    { id: "buildings", type: "fill", source: "buildings", minzoom: 14, paint: c => ({ "fill-color": c.building }) },
    { id: "paths", type: "line", source: "roads", minzoom: 14, filter: ["in", ["get", "k"], ["literal", [...PATHS]]], paint: c => ({ "line-color": c.path, "line-width": 1, "line-dasharray": [3, 3] }) },
  ];
  const classes = Object.entries(ROAD);
  for (const [k, v] of classes) specs.push({ id: "road-edge-" + k, type: "line", source: "roads", minzoom: v[2] - 1, filter: ["==", ["get", "k"], k], layout: { "line-cap": "round", "line-join": "round" }, paint: c => ({ "line-color": c.edge, "line-width": zw(v[1]) }) });
  for (const [k, v] of classes) specs.push({ id: "road-" + k, type: "line", source: "roads", minzoom: v[2] - 1, filter: ["==", ["get", "k"], k], layout: { "line-cap": "round", "line-join": "round" }, paint: c => ({ "line-color": MAJOR.includes(k) ? c.major : c.road, "line-width": zw(v[0]) }) });
  specs.push(
    { id: "rail", type: "line", source: "rail", filter: ["==", ["get", "k"], "rail"], paint: c => ({ "line-color": c.rail, "line-width": 2 }) },
    { id: "rail-light", type: "line", source: "rail", filter: ["!=", ["get", "k"], "rail"], paint: c => ({ "line-color": c.rail, "line-width": 1.2, "line-dasharray": [4, 3] }) });
  return specs;
}
const baseColors = () => ({ forest: css("--map-forest"), green: css("--map-green"), water: css("--map-water"), building: css("--map-building"), path: css("--map-path"), edge: css("--map-road-edge"), major: css("--map-road-major"), road: css("--map-road"), rail: css("--map-rail") });
const BASE_SPECS = baseSpecs();
let baseGL = null, glOK = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();
function drawBaseGL() {
  const c = baseColors();
  if (!baseGL) {
    const style = { version: 8, sources: Object.fromEntries(["green", "water", "buildings", "roads", "rail"].map(n => [n, { type: "geojson", data: DATA.basemap[n], tolerance: 0.6 }])),
      layers: BASE_SPECS.map(({ id, type, source, filter, minzoom, layout, paint }) => ({ id, type, source, ...(filter ? { filter } : {}), ...(minzoom ? { minzoom } : {}), ...(layout ? { layout } : {}), paint: paint(c) })) };
    try { baseGL = L.maplibreGL({ style, pane: "base", interactive: false, attributionControl: false, fadeDuration: 0 }).addTo(map); }
    catch (e) { if (baseGL) { try { map.removeLayer(baseGL); } catch (e2) {} } baseGL = null; glOK = false; drawBaseCanvas(); }
    return;
  }
  const g = baseGL.getMaplibreMap(); if (!g) return;
  const apply = () => BASE_SPECS.forEach(s => g.getLayer(s.id) && Object.entries(s.paint(c)).forEach(([k, v]) => g.setPaintProperty(s.id, k, v)));
  g.isStyleLoaded() ? apply() : g.once("load", apply);
}
let baseLayers = [];
function drawBaseCanvas() {
  baseLayers.forEach(l => map.removeLayer(l)); baseLayers = [];
  const z = map.getZoom(), B = DATA.basemap;
  const add = l => { l.addTo(map); baseLayers.push(l); };
  add(L.geoJSON(B.green, { renderer: baseR, interactive: false, style: f => ({ stroke: false, fillOpacity: 1, fillColor: /forest|wood/.test(f.properties.k) ? css("--map-forest") : css("--map-green") }) }));
  add(L.geoJSON(B.water, { renderer: baseR, interactive: false, style: f => f.geometry.type === "Polygon" ? { stroke: false, fillOpacity: 1, fillColor: css("--map-water") } : { color: css("--map-water"), weight: 3 } }));
  if (z >= 15) add(L.geoJSON(B.buildings, { renderer: baseR, interactive: false, style: { stroke: false, fillOpacity: 1, fillColor: css("--map-building") } }));
  if (z >= 15) add(L.geoJSON(B.roads, { renderer: baseR, interactive: false, filter: f => PATHS.has(f.properties.k), style: { color: css("--map-path"), weight: 1, dashArray: "3 3" } }));
  const scale = Math.max(0.5, Math.pow(1.45, z - 15));
  const roads = B.roads.features.filter(f => ROAD[f.properties.k] && ROAD[f.properties.k][2] <= z);
  const major = f => ["motorway", "trunk", "primary", "secondary"].includes(f.properties.k);
  add(L.geoJSON(roads, { renderer: baseR, interactive: false, style: f => ({ color: css("--map-road-edge"), weight: ROAD[f.properties.k][1] * scale, lineCap: "round" }) }));
  add(L.geoJSON(roads, { renderer: baseR, interactive: false, style: f => ({ color: major(f) ? css("--map-road-major") : css("--map-road"), weight: ROAD[f.properties.k][0] * scale, lineCap: "round" }) }));
  add(L.geoJSON(B.rail, { renderer: baseR, interactive: false, style: f => ({ color: css("--map-rail"), weight: f.properties.k === "rail" ? 2 : 1.2, dashArray: f.properties.k === "rail" ? null : "4 3" }) }));
}
function drawBase() { glOK ? drawBaseGL() : drawBaseCanvas(); }
let lastZ = null;
map.on("zoomend", () => { const z = Math.floor(map.getZoom()); if (z !== lastZ) { lastZ = z; if (!glOK) drawBaseCanvas(); drawUnlit(); } });

// boundaries: dim everything outside the Bezirk
const world = [[90, -180], [90, 180], [-90, 180], [-90, -180]];
const holes = bezirk.geometry.coordinates.map(p => p[0].map(([x, y]) => [y, x]));
let mask, stLayer, bzLayer;
function drawBounds() {
  [mask, stLayer, bzLayer].forEach(l => l && map.removeLayer(l));
  mask = L.polygon([world, ...holes], { pane: "bounds", interactive: false, stroke: false, fillColor: css("--paper"), fillOpacity: 0.62 }).addTo(map);
  const ch = choroStats();
  stLayer = L.geoJSON(stadtteile, { pane: "bounds", interactive: false, style: f => {
    const v = ch && ch.val[f.properties.name];
    return { color: css("--map-boundary"), weight: state.district === f.properties.name ? 3 : 1.3, dashArray: "6 5",
      fillColor: ch ? css("--map-unlit") : css("--map-boundary"),
      fillOpacity: ch && v != null ? 0.12 + 0.5 * (ch.max > ch.min ? (v - ch.min) / (ch.max - ch.min) : 0.5) : (state.district === f.properties.name ? 0.06 : 0) };
  } }).addTo(map);
  stLayer.eachLayer(l => l.bindTooltip(l.feature.properties.name + (ch && ch.val[l.feature.properties.name] != null ? `<br>${ch.fmt(ch.val[l.feature.properties.name])}` : ""), { permanent: true, direction: "center", className: "st-label", interactive: false }));
  bzLayer = L.geoJSON(bezirk, { pane: "bounds", interactive: false, style: { color: css("--map-boundary"), weight: 3, fill: false } }).addTo(map);
  placeStLabels();
}

// Stadtteil-Namen nicht über Kreise und Symbole legen: Namen in die nächste freie Lage schieben
const ST_SHIFT = [];
for (const x of [0, -45, 45, -90, 90]) for (const y of [0, -30, 30, -60, 60, -90, 90]) ST_SHIFT.push([x, y]);
ST_SHIFT.sort((a, b) => Math.hypot(a[0], a[1] * 1.5) - Math.hypot(b[0], b[1] * 1.5));
function placeStLabels() {
  if (!stLayer) return;
  const obs = [...document.querySelectorAll(".leaflet-pois-pane .leaflet-marker-icon")].map(e => e.getBoundingClientRect());
  const hit = (r, o) => Math.max(0, Math.min(r.right, o.right) - Math.max(r.left, o.left) + 4) * Math.max(0, Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) + 4);   // 4px Abstand
  const box = map.getContainer().getBoundingClientRect();
  const out = r => (Math.max(0, box.left + 4 - r.left) + Math.max(0, r.right - box.right + 4) + Math.max(0, box.top + 4 - r.top) + Math.max(0, r.bottom - box.bottom + 4)) * 1000;   // Name bleibt sichtbar
  stLayer.eachLayer(l => {
    const t = l.getTooltip(), el = t && t.getElement();
    if (!el || !el.offsetWidth) return;
    let best = null;
    for (const [x, y] of ST_SHIFT) {
      t.options.offset = L.point(x, y); t.update();
      const r = el.getBoundingClientRect(), cost = obs.reduce((a, o) => a + hit(r, o), out(r));
      if (!best || cost < best.cost) best = { x, y, cost };
      if (!cost) break;
    }
    t.options.offset = L.point(best.x, best.y); t.update();
  });
}

// unlit paths
let unlitLayer;
function drawUnlit() {
  if (unlitLayer) map.removeLayer(unlitLayer);
  if (!state.unlit) return;
  unlitLayer = L.geoJSON(DATA.unlit, { pane: "unlit", style: { color: css("--map-unlit"), weight: map.getZoom() >= 16 ? 2.5 : 1.3, opacity: 0.7 } })
    .bindPopup(l => `<div class="pop" style="--cc:${css("--map-unlit")}"><div class="pop-cat">Unbeleuchteter Weg</div><div class="pop-name">${esc(l.feature.properties.name || wayName(l.feature.properties.highway))}</div><div class="src">In OpenStreetMap als „nicht beleuchtet“ erfasst · <a href="https://www.openstreetmap.org/${l.feature.properties.osm}" target="_blank" rel="noopener">Quelle</a></div></div>`)
    .addTo(map);
}
const wayName = h => ({ footway: "Fußweg", path: "Weg", cycleway: "Radweg", track: "Feldweg", steps: "Treppe", pedestrian: "Fußgängerzone", living_street: "Spielstraße" })[h] || "Weg";
