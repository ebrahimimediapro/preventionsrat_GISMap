const DATA = /*__DATA__*/null;
// basemap is shipped delta-encoded; expand to GeoJSON once
for (const [name, L0] of Object.entries(DATA.basemap)) {
  DATA.basemap[name] = { type: "FeatureCollection", features: L0.shapes.map(([ki, poly, d]) => {
    const c = []; let x = 0, y = 0;
    for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; c.push([x / 1e5, y / 1e5]); }
    return { type: "Feature", properties: { k: L0.kinds[ki] }, geometry: poly ? { type: "Polygon", coordinates: [c] } : { type: "LineString", coordinates: c } };
  }) };
}

const DD = DATA.district;
// Darstellung: automatisch (Gerät), hell oder dunkel; die Karte zeichnet sich über den data-theme-Beobachter neu
const THEMES = [["auto", "Automatisch", "◐"], ["light", "Hell", "☀"], ["dark", "Dunkel", "☾"]];
let themeNow = "auto"; try { themeNow = localStorage.getItem("pa-theme") || "auto"; } catch (e) {}
if (!THEMES.some(t => t[0] === themeNow)) themeNow = "auto";
function applyTheme(t, say) {
  themeNow = t;
  if (t === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", t);
  try { t === "auto" ? localStorage.removeItem("pa-theme") : localStorage.setItem("pa-theme", t); } catch (e) {}
  const m = THEMES.find(x => x[0] === t);
  $("themeIcon").textContent = m[2];
  $("themeBtn").title = "Darstellung: " + m[1];
  if (say) showWhere("Darstellung: <b>" + m[1] + "</b>", 2500);
}
