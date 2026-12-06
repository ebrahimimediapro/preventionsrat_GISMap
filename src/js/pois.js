
// ---------- POIs ----------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const TYPE = {
  school: "Schule", kindergarten: "Kita", childcare: "Kinderbetreuung", library: "Bibliothek", college: "Hochschule/Kolleg", university: "Hochschule",
  music_school: "Musikschule", language_school: "Sprachschule", social_facility: "Soziale Einrichtung", social_centre: "Sozialzentrum",
  community_centre: "Gemeinschaftszentrum", police: "Polizei", fire_station: "Feuerwehr", hospital: "Krankenhaus", clinic: "Klinik",
  doctors: "Arztpraxis", pharmacy: "Apotheke", dentist: "Zahnarzt", place_of_worship: "Gotteshaus", bar: "Bar", pub: "Kneipe",
  nightclub: "Club", biergarten: "Biergarten", casino: "Spielbank", gambling: "Spielhalle", toilets: "Öffentliches WC", townhall: "Rathaus/Bürgeramt",
  post_office: "Post", recycling: "Recycling", playground: "Spielplatz", sports_centre: "Sportzentrum", stadium: "Stadion",
  swimming_pool: "Schwimmbad", fitness_station: "Fitnessgeräte", sports_hall: "Sporthalle", pitch: "Sportplatz", park: "Park", garden: "Garten",
  youth_centre: "Jugendzentrum", tram_stop: "Stadtbahn-Haltestelle", station: "Bahnhof", halt: "Haltepunkt", bus_stop: "Bushaltestelle",
  kiosk: "Kiosk", alcohol: "Getränkemarkt", counselling: "Beratungsstelle", defibrillator: "Defibrillator (AED)",
  ngo: "Verein/Initiative", association: "Verein", charity: "Gemeinnützige Organisation",
};
const FOR = { juvenile: "Jugendliche", child: "Kinder", senior: "Senior:innen", disabled: "Menschen mit Behinderung", homeless: "Wohnungslose", migrant: "Zugewanderte", refugee: "Geflüchtete", drug_addicted: "Suchtkranke", abused: "Gewaltbetroffene", unemployed: "Arbeitslose", diseased: "Erkrankte", mental_health: "psychisch Erkrankte" };
function typeOf(p) {
  if (p.community_centre && /youth/.test(p.community_centre)) return "Jugendzentrum";
  for (const k of ["emergency", "healthcare", "railway", "highway", "shop", "office", "amenity", "leisure"]) if (p[k] && TYPE[p[k]]) return TYPE[p[k]];
  return LABEL[p.category];
}
const titleOf = p => p.name || typeOf(p);
const addr = p => [[p["addr:street"], p["addr:housenumber"]].filter(Boolean).join(" "), p["addr:postcode"] && `${p["addr:postcode"]} Hannover`].filter(Boolean).join(", ");

function popup(p) {
  const rows = [];
  const t = typeOf(p); if (p.name && t) rows.push(["Art", t]);
  if (p.social_facility_for || p["social_facility:for"]) rows.push(["Für", (p["social_facility:for"]).split(";").map(x => FOR[x.trim()] || x).join(", ")]);
  if (p.operator) rows.push(["Träger", p.operator]);
  const a = addr(p); if (a) rows.push(["Adresse", a]);
  if (p.opening_hours) rows.push(["Geöffnet", p.opening_hours]);
  const ph = p.phone || p["contact:phone"]; if (ph) rows.push(["Telefon", ph]);
  if (p.email) rows.push(["E-Mail", p.email]);
  const w = p.website || p["contact:website"];
  if (p.denomination || p.religion) rows.push(["Gemeinde", [p.religion, p.denomination].filter(Boolean).join(" · ")]);
  if (p.wheelchair) rows.push(["Rollstuhl", { yes: "zugänglich", limited: "eingeschränkt", no: "nicht zugänglich" }[p.wheelchair] || p.wheelchair]);
  const dl = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
  const web = w ? `<a href="${esc(/^https?:/.test(w) ? w : "https://" + w)}" target="_blank" rel="noopener">Website</a> · ` : "";
  return `<div class="pop" style="--cc:var(--c-${p.category})"><div class="pop-cat">${ico(p.category, 18)} ${esc(LABEL[p.category])}${p.stadtteil ? " · " + esc(p.stadtteil) : ""}</div><div class="pop-name">${esc(titleOf(p))}</div><dl>${dl}</dl><div class="src">${web}<a href="https://www.openstreetmap.org/${p.osm}" target="_blank" rel="noopener">In OpenStreetMap ansehen</a></div></div>`;
}

const ICONS = {
  jugend: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
  bildung: '<path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"/>',
  soziales: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  sicherheit: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M12 8v7M8.5 11.5h7"/>',
  gesundheit: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  spielplatz: '<path d="M4 21V4M20 21V4M4 4h16M9 4v9M15 4v9M7 13h4M13 13h4"/>',
  sport: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  gruen: '<path d="M12 21v-6"/><path d="M12 3a5 5 0 0 0-4 8 5 5 0 0 0 1 4h6a5 5 0 0 0 1-4 5 5 0 0 0-4-8z"/>',
  religion: '<path d="M3 21h18M5 21V12l7-5 7 5v9M10 21v-5h4v5M12 7V2M10 4h4"/>',
  oepnv: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l1.5-4M16 21l-1.5-4M9 14h.01M15 14h.01"/>',
  nachtleben: '<path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 5h-2M7 3v2M11 3v2"/>',
  infra: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  unlit: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
};
const ico = (k, s = 24) => `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ""}</svg>`;
const pinIcon = (k, small) => L.divIcon({ className: "pin-wrap", html: `<span class="cpin${small ? " sm" : ""}" style="--cc:var(--c-${k})">${ico(k, small ? 14 : 19)}</span>`, iconSize: small ? [24, 24] : [34, 34], iconAnchor: small ? [12, 12] : [17, 17] });
// Ring um den gewählten Ort: sonst geht der kleine Punkt im Gebäude- und Straßengewirr unter
let selRing = null;
function ringAt(m) { ringOff(); selRing = L.circleMarker(m.getLatLng(), { pane: "pois", interactive: false, radius: 24, weight: 3, color: css("--accent"), fill: false, opacity: 0.95 }).addTo(map); }
function ringOff() { if (selRing) { map.removeLayer(selRing); selRing = null; } }
const markers = DATA.pois.features.map(f => {
  const p = f.properties, [lon, lat] = f.geometry.coordinates;
  const m = L.marker([lat, lon], { icon: pinIcon(p.category, false), pane: "pois" }); m._small = false;
  m.feature = f; m.bindPopup(() => popup(p), { maxWidth: 300 });
  m.on("popupopen", () => { ringAt(m); m._icon && m._icon.classList.add("sel"); }); m.on("popupclose", () => { ringOff(); m._icon && m._icon.classList.remove("sel"); });
  p._search = [p.name, typeOf(p), p.operator, p["addr:street"], LABEL[p.category]].filter(Boolean).join(" ").toLowerCase();
  return m;
});
function styleMarkers() {}   // Farben der Symbole kommen aus CSS (--c-<Art> je Ortsart, --pin-ink, --pin-ring)
const poiGroup = L.layerGroup().addTo(map);

function visible() {
  const q = state.q.trim().toLowerCase();
  return markers.filter(m => {
    const p = m.feature.properties;
    if (!state.on.has(p.category)) return false;
    if (state.district !== "alle" && p.stadtteil !== state.district) return false;
    if (q && !p._search.includes(q)) return false;
    return true;
  });
}
