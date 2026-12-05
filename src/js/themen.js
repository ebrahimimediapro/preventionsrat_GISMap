
// ---------- Themen, Meldungen, Vorschlag ----------
const LEGAL_ROOT = "__ROOT__";
const REPO = "FreeXYZ-HalfPI/preventionsrat_GISMap";
const URL_LICHT = "https://www.hannover.de/Leben-in-der-Region-Hannover/Verwaltungen-Kommunen/Die-Verwaltung-der-Landeshauptstadt-Hannover/Dezernate-und-Fachbereiche-der-LHH/Stadtentwicklung-und-Bauen/Fachbereich-Tiefbau/Service/St%C3%B6rungen-der-Stra%C3%9Fenbeleuchtung-melden";
const URL_MAENGEL = "https://www.hannover.de/Leben-in-der-Region-Hannover/B%C3%BCrger-Service/B%C3%BCrger-Service-in-der-Landeshauptstadt-Hannover/Ideen-und-Beschwerden/M%C3%A4ngelhinweiskarte";
const URL_PBK = DD.praeventionsrat.url;
const STATUS = { neu: ["Neu gemeldet", "--st-neu"], offen: ["Offen", "--st-offen"], in_bearbeitung: ["In Bearbeitung", "--st-bearb"], umgesetzt: ["Umgesetzt", "--st-umgesetzt"] };
const ISS = DATA.issues;
const iState = { status: "alle", type: "alle" };
let liveIssues = [];
const issueTitle = it => it.layer === "unlit" ? `${DATA.unlit.features.length} Wegeabschnitte ohne Beleuchtung` : it.title;
const issueSummary = it => it.layer === "unlit"
  ? `In OpenStreetMap sind ${DATA.unlit.features.length} Fuß- und Radwegabschnitte im Bezirk als unbeleuchtet erfasst. Nicht jeder davon ist ein Problem, aber sie zeigen, wo sich Begehungen lohnen.`
  : it.summary;
// Neue Meldungen aus dem Formular. Prototyp: nur im Browser dieses Geräts gespeichert; mit Server später für alle sichtbar.
const LOCAL_KEY = "pa-lokal-" + DD.slug;
const loadLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch (e) { return []; } };
const localToIssue = r => ({ id: r.id, local: true, live: true, type: "problem", status: "neu", title: r.ort,
  summary: [r.thema, r.beschreibung, r.seit ? "Seit wann: " + r.seit : "", r.vorschlag ? "Vorschlag: " + r.vorschlag : ""].filter(Boolean).join(" · "),
  stadtteil: r.stadtteil, coords: [r.lat, r.lon], owner: "Noch nicht zugeordnet", since: new Date(r.ts).toLocaleDateString("de-DE"), next: "Wird vom Präventionsrat gelesen und geprüft." });
let localIssues = loadLocal().map(localToIssue);

function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const stadtteilAt = (lat, lon) => (stadtteile.find(f => f.geometry.coordinates.some(p => inRing(lon, lat, p[0]))) || {}).properties?.name || null;
const inBezirk = (lat, lon) => bezirk.geometry.coordinates.some(p => inRing(lon, lat, p[0]));
// Abstand (m) zu einem Ring, für GPS-Toleranz am Rand und für die Benennung knapp außerhalb liegender Punkte
function ringDist(lat, lon, ring) {
  const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110540; let best = 1e9;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = (ring[j][0] - lon) * kx, ay = (ring[j][1] - lat) * ky, bx = (ring[i][0] - lon) * kx, by = (ring[i][1] - lat) * ky;
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}
const distToBezirk = (lat, lon) => inBezirk(lat, lon) ? 0 : Math.min(...bezirk.geometry.coordinates.map(p => ringDist(lat, lon, p[0])));
const nearestStadtteil = (lat, lon) => stadtteilAt(lat, lon) || (stadtteile.map(f => [Math.min(...f.geometry.coordinates.map(p => ringDist(lat, lon, p[0]))), f.properties.name]).sort((a, b) => a[0] - b[0])[0] || [])[1] || null;
// GPS liegt oft ein paar Dutzend Meter daneben: Punkte bis zur Genauigkeit des Geräts (höchstens 300 m) am Rand zählen noch als drin
const gpsInside = (lat, lon, acc) => distToBezirk(lat, lon) <= Math.min(Math.max(acc || 0, 30), 300);

const allIssues = () => [...ISS.items, ...liveIssues, ...localIssues];
function filteredIssues() {
  return allIssues().filter(it =>
    (iState.status === "alle" || it.status === iState.status) &&
    (iState.type === "alle" || it.type === iState.type) &&
    (state.district === "alle" || !it.stadtteil || it.stadtteil === state.district));
}
const pill = it => `<span class="pill ${it.type}" style="--sc:var(${STATUS[it.status][1]})">${it.type === "problem" ? (it.live ? "Meldung" : "Problem") : "Maßnahme"} · ${STATUS[it.status][0]}</span>`;
const srcLinks = it => it.local ? "Neue Meldung, noch nicht geprüft. Im Prototyp nur auf diesem Gerät gespeichert." : it.live
  ? `<a href="${esc(it.url)}" target="_blank" rel="noopener">Meldung #${esc(it.number)} auf GitHub</a>`
  : (it.sources || []).map(k => ISS.sources[k]).filter(Boolean).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join(" · ");

function issuePopup(it) {
  return `<div class="pop" style="--cc:var(${STATUS[it.status][1]})">${pill(it)}<div class="pop-name">${esc(issueTitle(it))}</div>
    <p style="margin:0 0 6px">${esc(issueSummary(it))}</p>
    <dl>${it.stadtteil ? `<dt>Stadtteil</dt><dd>${esc(it.stadtteil)}</dd>` : ""}${it.owner ? `<dt>Zuständig</dt><dd>${esc(it.owner)}</dd>` : ""}${it.since ? `<dt>Seit</dt><dd>${esc(it.since)}</dd>` : ""}${it.next ? `<dt>Nächster Schritt</dt><dd>${esc(it.next)}</dd>` : ""}</dl>
    ${it.approx ? `<div class="src">Lage ungefähr.</div>` : ""}<div class="src">Quelle: ${srcLinks(it)}</div></div>`;
}

const issueGroup = L.layerGroup().addTo(map);
const issueMarkers = {};
function drawIssues() {
  issueGroup.clearLayers();
  for (const it of filteredIssues()) {
    if (!it.coords) continue;
    const icon = L.divIcon({ className: "", html: `<div class="imark ${it.type}${it.live ? " live" : ""}" style="--sc:var(${STATUS[it.status][1]})"></div>`, iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -10] });
    const m = L.marker(it.coords, { icon, pane: "issues", title: it.title, keyboard: true }).bindPopup(() => issuePopup(it), { maxWidth: 300 });
    issueGroup.addLayer(m); issueMarkers[it.id] = m;
  }
}

function renderIssueFilters() {
  const all = allIssues();
  const cnt = f => all.filter(f).length;
  const seg = (el, opts, key) => {
    $(el).innerHTML = opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${iState[key] === v}">${l}</button>`).join("");
  };
  seg("statusFilter", [["alle", "Alle"], ...(cnt(i => i.status === "neu") ? [["neu", `Neu gemeldet (${cnt(i => i.status === "neu")})`]] : []), ["offen", `Offen (${cnt(i => i.status === "offen")})`], ["in_bearbeitung", `In Bearbeitung (${cnt(i => i.status === "in_bearbeitung")})`], ["umgesetzt", `Umgesetzt (${cnt(i => i.status === "umgesetzt")})`]], "status");
  seg("typeFilter", [["alle", "Alle"], ["problem", "Probleme"], ["massnahme", "Maßnahmen"]], "type");
  $("issueSummary").innerHTML = `<span><b>${cnt(i => i.type === "problem" && !i.live && !i.local)}</b> Themen</span><span><b>${cnt(i => i.type === "massnahme")}</b> Maßnahmen</span><span><b>${liveIssues.length}</b> geprüfte Meldungen</span>${localIssues.length ? `<span><b>${localIssues.length}</b> neu gemeldet</span>` : ""}`;
  $("localNote").innerHTML = localIssues.length ? `Neu gemeldete Probleme sind auf der Karte sichtbar. Im Prototyp nur auf diesem Gerät. <button class="btn small ghost" type="button" id="localClear">Meine Test-Meldungen löschen</button>` : "";
}
function renderIssues() {
  renderIssueFilters();
  const order = { neu: -1, offen: 0, in_bearbeitung: 1, umgesetzt: 2 };
  const list = filteredIssues().sort((a, b) => order[a.status] - order[b.status] || (a.type > b.type ? 1 : -1));
  const card = it => `<li class="issue" style="--sc:var(${STATUS[it.status][1]})">
      ${pill(it)}<h3>${esc(issueTitle(it))}</h3>
      <div class="meta">${[it.stadtteil || "ganzer Stadtbezirk", it.owner ? `Zuständig: ${it.owner}` : "", it.since ? `Zeitraum: ${it.since}` : ""].filter(Boolean).map(esc).join(" · ")}</div>
      <p><b>${it.status === "umgesetzt" ? "Ergebnis:" : "Worum geht es?"}</b> ${esc(issueSummary(it))}</p>
      ${it.next ? `<p class="next"><b>${it.status === "umgesetzt" ? "Weiter geht’s mit:" : "Nächster Schritt:"}</b> ${esc(it.next)}</p>` : ""}
      <div class="acts">${it.coords ? `<button class="btn small ghost" type="button" data-show="${esc(it.id)}">Auf Karte</button>` : ""}${it.layer === "unlit" ? `<button class="btn small ghost" type="button" data-layer="unlit">Ebene zeigen</button>` : ""}</div>
    </li>`;
  const official = list.filter(it => !it.local), mine = list.filter(it => it.local);
  $("issueList").innerHTML = (official.map(card).join("") || (mine.length ? "" : `<li class="note">Keine Einträge für diese Auswahl.</li>`))
    + (mine.length ? `<li class="mine-h"><b>Meine Test-Meldungen</b><span>nur auf diesem Gerät gespeichert, nicht öffentlich</span></li>${mine.map(card).join("")}` : "");
  drawIssues();
}
$("localNote").addEventListener("click", e => {
  if (e.target.id !== "localClear" || !confirm("Alle auf diesem Gerät gespeicherten Test-Meldungen löschen?")) return;
  try { localStorage.removeItem(LOCAL_KEY); } catch (err) {}
  localIssues = []; if (iState.status === "neu") iState.status = "alle"; renderIssues();
});
$("statusFilter").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { iState.status = b.dataset.v; renderIssues(); } });
$("typeFilter").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { iState.type = b.dataset.v; renderIssues(); } });
$("issueList").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.show) showIssue(b.dataset.show);
  if (b.dataset.layer === "unlit") showUnlit();
});
function showIssue(id) {
  const it = allIssues().find(i => i.id === id), m = issueMarkers[id];
  if (!it || !m) return;
  map.setView(it.coords, Math.max(map.getZoom(), 16), { animate: false });
  m.openPopup();
  if (matchMedia("(max-width: 760px)").matches) setSheet(false);
}
function showUnlit() {
  state.unlit = true; save(); drawUnlit(); render();
  map.setView(DD.home_view, 16, { animate: false });
  if (matchMedia("(max-width: 760px)").matches) setSheet(false);
}

// live reports from GitHub issues: only those the Präventionsrat has reviewed (label geprueft, in-bearbeitung or umgesetzt)
function field(body, label) {
  const m = new RegExp("### " + label + "\\s*\\n+([\\s\\S]*?)(?=\\n### |$)").exec(body || "");
  const v = m ? m[1].trim() : "";
  return v === "_No response_" ? "" : v;
}
function parseIssue(i) {
  const names = i.labels.map(l => l.name);
  const c = /(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/.exec(field(i.body, "Koordinaten"));
  const coords = c ? [+c[1], +c[2]] : null;
  const desc = field(i.body, "Was ist das Problem\\?"), idea = field(i.body, "Was schlagen Sie vor\\?");
  return {
    id: "GH" + i.number, number: i.number, live: true, url: i.html_url, type: "problem",
    status: names.includes("umgesetzt") || i.state === "closed" ? "umgesetzt" : names.includes("in-bearbeitung") ? "in_bearbeitung" : "offen",
    title: i.title.replace(/^\[Meldung\]\s*/, "") || field(i.body, "Ort") || "Meldung",
    summary: [field(i.body, "Thema"), field(i.body, "Ort"), desc.length > 280 ? desc.slice(0, 277) + "…" : desc, idea ? "Vorschlag: " + (idea.length > 160 ? idea.slice(0, 157) + "…" : idea) : ""].filter(Boolean).join(" · "),
    stadtteil: coords ? stadtteilAt(coords[0], coords[1]) : null, outside: !!coords && !inBezirk(coords[0], coords[1]), coords: coords && inBezirk(coords[0], coords[1]) ? coords : null,
    owner: "Präventionsrat", since: new Date(i.created_at).toLocaleDateString("de-DE"), next: "",
  };
}
async function loadLive() {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/issues?labels=meldung&state=all&per_page=100`, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error(r.status);
    const list = (await r.json()).filter(i => !i.pull_request);
    const ok = i => i.labels.some(l => ["geprueft", "in-bearbeitung", "umgesetzt"].includes(l.name));
    liveIssues = list.filter(ok).map(parseIssue).filter(it => !it.outside && (it.coords || IS_BK));
    const pending = list.filter(i => i.state === "open" && !ok(i)).length;
    $("liveNote").textContent = pending ? `${pending} neue Meldung${pending > 1 ? "en werden" : " wird"} gerade geprüft.` : "";
    renderIssues();
  } catch (e) {
    $("liveNote").textContent = "Demo: Geprüfte Meldungen könnten später hier erscheinen.";
  }
}
