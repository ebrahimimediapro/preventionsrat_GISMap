const IS_BK = DD.slug === "buchholz-kleefeld";
document.title = "Präventionsatlas " + DD.name + " · Entwurf, nicht offiziell";
const CATS = [
  ["jugend", "Kinder & Jugend", "Jugendzentren, Jugendhilfe"],
  ["bildung", "Bildung & Betreuung", "Schulen, Kitas, Bibliotheken"],
  ["soziales", "Soziales & Beratung", "Beratung, Begegnung, Vereine"],
  ["sicherheit", "Sicherheit & Notfall", "Polizei, Feuerwehr, Defibrillatoren"],
  ["gesundheit", "Gesundheit", "Ärzte, Apotheken, Kliniken"],
  ["spielplatz", "Spielplätze", ""],
  ["sport", "Sport", "Sporthallen, Plätze, Bäder"],
  ["gruen", "Parks & Grün", "benannte Parks und Gärten"],
  ["religion", "Religiöse Gemeinden", ""],
  ["oepnv", "Haltestellen", "Stadtbahn, Bus, S-Bahn"],
  ["nachtleben", "Gastronomie & Kioske", "Bars, Kneipen, Kioske, Spielhallen"],
  ["infra", "Öffentliche Infrastruktur", "WCs, Post, Recycling"],
];
const DEFAULT_ON = new Set(["jugend", "bildung", "soziales", "sicherheit", "spielplatz"]);
const LABEL = Object.fromEntries(CATS.map(c => [c[0], c[1]]));
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

const state = { district: "alle", q: "", on: new Set(DEFAULT_ON), unlit: false, sel: null };
try { const s = JSON.parse(localStorage.getItem("pa-" + DD.slug) || "null"); if (s) { state.on = new Set(s.on); state.district = s.district || "alle"; } } catch (e) {}
const save = () => { try { localStorage.setItem("pa-" + DD.slug, JSON.stringify({ on: [...state.on], district: state.district, unlit: state.unlit })); } catch (e) {} };
