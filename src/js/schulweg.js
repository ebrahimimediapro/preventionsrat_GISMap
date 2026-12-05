
// ---------- Schulwege & Licht ----------
const SW = DATA.schulwege, KZ = DATA.kennzahlen;
const RISK = { hoch: ["Prüfbedarf hoch", "--risk-hoch"], mittel: ["Prüfbedarf mittel", "--risk-mittel"], gering: ["Prüfbedarf gering", "--risk-gering"] };
const rcol = k => `var(${RISK[k][1]})`;
const SRC = {
  plan: ["Stadt Hannover: Schulwegpläne", "https://www.hannover.de/Leben-in-der-Region-Hannover/Soziales/Kinder-Jugendliche/Grundschulzeit/Schulwegpläne"],
  lvw: ["Landesverkehrswacht: Wissensblatt Schulwegplan", "https://landesverkehrswacht.de/fileadmin/user_upload/LVW/Wissensblatt/2023_WB_15_Schulwegplan.pdf"],
  uba: ["Umweltbundesamt: StVO-Novelle 2024", "https://www.umweltbundesamt.de/themen/verkehrswende-endlich-mehr-spielraeume-fuer-staedte"],
  sich: ["Sicherheitsbericht 2025, Hannover", "https://www.hannover.de/content/download/1071587/file/Sicherheitsbericht%202025.pdf"],
  eltern: ["Innenministerium Niedersachsen: Elternhaltestelle Salzweg", "https://www.landesverkehrswacht.de/fileadmin/user_upload/LVW/Presse/2025/MI_PI_069_Innenministerin_Daniela_Behrens_Sicherer_Schulweg.pdf"],
  ss: ["news4teachers: Schulstraßen und Elterntaxis", "https://www.news4teachers.de/2025/09/fuer-mehr-sicherheit-elterntaxis-werden-ausgebremst-mit-fuer-autos-gesperrten-schulstrassen/"],
  msk: ["Stadt Hannover: Mobile Sicherheitskonferenz", "https://www.hannover.de/Service/Presse-Medien/Landeshauptstadt-Hannover/Aktuelle-Meldungen-und-Veranstaltungen/Mobile-Sicherheitskonferenz-in-Ricklingen"],
  maengel: ["Stadt Hannover: Mängelhinweiskarte", URL_MAENGEL],
  licht: ["Stadt Hannover: Störung Straßenbeleuchtung melden", URL_LICHT],
  hinweis: ["Stadt Hannover: hannover-hinweis.de", "https://www.hannover-hinweis.de/"],
};
const MEAS = {
  schulwegplan: ["Schulwegplan prüfen", "Der Schulwegplan markiert gefährliche Stellen auf dem Weg zur Grundschule und soll jede Familie erhalten. Die Stadt Hannover stellt Pläne für Grundschulen bereit. Bei dieser Schule prüfen, ob es einen aktuellen Plan gibt und ob die Stellen aus der Karte darin stehen.", ["plan", "lvw"]],
  tempo30: ["Tempo 30 vor der Schule beantragen", "Seit der StVO-Novelle 2024 können Kommunen Tempo 30 vor Schulen, Kitas und Spielplätzen auch an Hauptstraßen leichter anordnen, ohne dass erst eine besondere Gefahrenlage nachgewiesen werden muss. Antrag über die Straßenverkehrsbehörde, Anregung über den Stadtbezirksrat.", ["uba"]],
  querung: ["Sichere Querung schaffen", "Zebrastreifen, Mittelinsel oder Ampel an den Stellen, an denen Kinder die Hauptstraße queren. Die Novelle 2024 erweitert auch das Ermessen bei Zebrastreifen. Vor Ort zählen, wo Kinder tatsächlich queren.", ["uba"]],
  unfallkommission: ["Unfallkommission einbinden", "Die Polizei hat den Vorsitz der Unfallkommission und führt mit Verkehrs- und Baubehörden Ortstermine durch, um den Verkehrsraum sicherer zu gestalten. Die Karte liefert die Orte, die Schule und Eltern nennen.", ["sich"]],
  elternhaltestelle: ["Elternhaltestelle einrichten", "Eine Halte- und Ausstiegsstelle in 200 bis 300 m Abstand zur Schule, von der Kinder die letzten Meter laufen. In Hannover wurde 2025 eine neu gestaltete Elternhaltestelle an der Friedrich-Ebert-Schule am Salzweg eingeweiht.", ["eltern"]],
  schulstrasse: ["Schulstraße als Pilot prüfen", "Die Straße vor der Schule wird zu Schulbeginn und Schulschluss für Autos gesperrt. Laut Medienbericht gab es in Hannover bisher nur eine Schulstraße (seit 2017). Ein Pilot braucht Zustimmung von Schule, Anliegern und Stadt.", ["ss"]],
  radausbildung: ["Radfahrausbildung und Verkehrserziehung", "Die Polizeidirektion nennt für 2025 stadtweit 3.097 Veranstaltungen zur Verkehrssicherheit für Kinder und Jugendliche, darunter Radfahrausbildung, Verkehrserziehung und Elternabende. In Kleefeld sind 47 % der an Unfällen mit Personenschaden Beteiligten Radfahrende (2020).", ["sich"]],
  schulwegueberwachung: ["Schulwegüberwachung anfragen", "Die Polizei überwacht Schulwege und Orte mit erhöhtem Gefährdungsrisiko wie Grundschulen. Wunsch an die " + DD.polizeistation + " oder über die Schule melden.", ["sich"]],
  licht_melden: ["Beleuchtung melden", "Defekte Lampe: Störung melden. Fehlende Beleuchtung an einem Weg: über die Mängelhinweiskarte melden (anonym möglich) und die Stelle in dieser Karte als Meldung eintragen, damit der Präventionsrat sie gebündelt an Stadtbezirksrat und Fachbereich gibt.", ["licht", "maengel"]],
  abendbegehung: ["Abendbegehung machen", "Nach dem Vorbild der mobilen Sicherheitskonferenz: Hinweise sammeln, eine Route von etwa zwei Stunden festlegen und die Stellen gemeinsam mit Anwohnenden, Stadtbezirksrat, Polizei und zuständigen Fachbereichen ablaufen. Auch Orte nennen, an denen man sich sicher fühlt.", ["msk"]],
};
const swState = { zones: true, hot: true, perc: true };
// ---- Wahrnehmung: Antworten von Anwohnenden (GitHub-Issues mit Label wahrnehmung, erst nach Prüfung gezählt)
const PERC_MIN = 3;
const PERC = {};   // ort-key -> { safe, unsafe, reasons }
let percTotal = 0;
const percKey = o => { const m = /^((?:[A-Z]{2}-)?L\d+)\b/.exec(o.trim()); if (m) return m[1]; const s = SW.schools.find(x => o.trim().startsWith(x.name)); return s ? s.name : null; };
async function loadPerception() {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/issues?labels=wahrnehmung&state=all&per_page=100`, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error(r.status);
    const list = (await r.json()).filter(i => !i.pull_request && i.labels.some(l => ["geprueft", "umgesetzt"].includes(l.name)));
    for (const k in PERC) delete PERC[k];
    percTotal = 0;
    for (const i of list) {
      const k = percKey(field(i.body, "Ort")), g = field(i.body, "Gefühl am Abend"), why = field(i.body, "Hauptgrund");
      if (!k || !/sicher/i.test(g)) continue;
      const e = PERC[k] || (PERC[k] = { safe: 0, unsafe: 0, reasons: {} });
      /unsicher/i.test(g) ? e.unsafe++ : e.safe++;
      if (why) e.reasons[why] = (e.reasons[why] || 0) + 1;
      percTotal++;
    }
  } catch (e) { /* offline or rate limited: layer simply stays empty */ }
  if (!$("viewSchulweg").hidden) { renderSw(); drawSw(); }
}
function percInfo(k) {
  const e = PERC[k]; if (!e) return { n: 0 };
  const n = e.safe + e.unsafe, top = Object.entries(e.reasons).sort((a, b) => b[1] - a[1])[0];
  return { n, ok: n >= PERC_MIN, share: e.unsafe / n, unsafe: e.unsafe, top: top && top[0] };
}
const percColor = s => s >= 0.5 ? "--risk-hoch" : s >= 0.25 ? "--risk-mittel" : "--risk-gering";
const percLine = k => {
  const p = percInfo(k);
  if (!p.n) return "Noch keine Antworten von Anwohnenden.";
  if (!p.ok) return `${p.n} Antwort${p.n > 1 ? "en" : ""}. Ein Ergebnis erscheint ab ${PERC_MIN} geprüften Antworten.`;
  return `${p.n} Antworten: ${Math.round(p.share * 100)} % fühlen sich abends eher unsicher${p.top ? ", häufigster Grund: " + p.top : ""}.`;
};
const PERC_WHY = { unsicher: ["Zu dunkel", "Blendendes oder kaltes Licht", "Menschenleer", "Gebüsch oder schlechte Sicht", "Verkehr oder Schulweg", "Anderes"], sicher: ["Gute Beleuchtung", "Belebt, andere Menschen in der Nähe", "Übersichtlich", "Anderes"] };
const percForm = { key: null, label: "", gefuehl: "", grund: "", zeit: "Abend" };
function startPerception(key, label) {
  Object.assign(percForm, { key, label, gefuehl: "", grund: "", zeit: "Abend" });
  setView("schulweg"); setSheet(true); renderPerception();
  $("viewSchulweg").scrollTop = 0;
}
function renderPerception() {
  const b = $("percBox"); if (!percForm.key) { b.hidden = true; return; }
  b.hidden = false;
  const seg = (name, opts, cur) => `<div class="seg" role="group" aria-label="${name}">${opts.map(o => `<button type="button" data-pf="${name}" data-v="${esc(o)}" aria-pressed="${cur === o}">${esc(o)}</button>`).join("")}</div>`;
  const reasons = percForm.gefuehl ? PERC_WHY[percForm.gefuehl === "Eher unsicher" ? "unsicher" : "sicher"] : [];
  const ready = percForm.gefuehl && percForm.grund;
  const ort = `${percForm.key}${percForm.key !== percForm.label ? " · " + percForm.label : ""}`;
  const gh = `https://github.com/${REPO}/issues/new?template=wahrnehmung.yml&title=${encodeURIComponent("[Wahrnehmung] " + ort)}&ort=${encodeURIComponent(ort)}&gefuehl=${encodeURIComponent(percForm.gefuehl)}&grund=${encodeURIComponent(percForm.grund)}&zeit=${encodeURIComponent(percForm.zeit)}`;
  const text = `Wahrnehmung, Stadtbezirk ${DD.name}\nOrt: ${ort}\nGefühl am Abend: ${percForm.gefuehl}\nHauptgrund: ${percForm.grund}\nTageszeit: ${percForm.zeit}\n`;
  b.innerHTML = `<h3>Wie fühlt sich dieser Ort abends an?</h3>
    <p class="picked">${esc(ort)}</p>
    <div><div class="group-label">1. Gefühl</div>${seg("gefuehl", ["Eher sicher", "Eher unsicher"], percForm.gefuehl)}</div>
    ${reasons.length ? `<div><div class="group-label">2. Hauptgrund</div>${seg("grund", reasons, percForm.grund)}</div>` : ""}
    ${ready ? `<div><div class="group-label">3. Tageszeit</div>${seg("zeit", ["Dämmerung", "Abend", "Nacht"], percForm.zeit)}</div>
    <div class="row"><a class="btn" href="${esc(gh)}" target="_blank" rel="noopener">Antwort auf GitHub abgeben</a><button class="btn ghost" type="button" id="copyPerc">Text kopieren</button></div>
    <textarea id="percText" readonly rows="5" style="width:100%;box-sizing:border-box;font:inherit;font-size: 14px;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:6px" hidden>${esc(text)}</textarea>` : ""}
    <p class="note"><b>Idee und Demo:</b> So könnte eine Befragung zum Sicherheitsgefühl funktionieren. Bitte nur zum Ausprobieren: Was Sie auf GitHub absenden, wäre öffentlich sichtbar. Ergebnisse sind Hinweise für Begehungen, kein Ranking von Stadtteilen. Zur Einordnung: In der Befragung der Stadt 2023 fühlten sich stadtweit 49,5 % im eigenen Stadtteil abends und nachts sicher (tagsüber 76,9 %).</p>
    <p class="note">Nur Zahlen pro Ort erscheinen auf der Karte, und erst ab ${PERC_MIN} geprüften Antworten. Keine Namen, keine Fotos von Personen. GitHub braucht ein kostenloses Konto. Ohne Konto: Text kopieren und an das Stadtbezirksmanagement schicken.</p>
    <div class="row"><button class="btn small ghost" type="button" id="cancelPerc">Schließen</button></div>`;
}
$("percBox").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.pf) { percForm[b.dataset.pf] = b.dataset.v; if (b.dataset.pf === "gefuehl") percForm.grund = ""; renderPerception(); }
  if (b.id === "cancelPerc") { percForm.key = null; renderPerception(); }
  if (b.id === "copyPerc") { const ta = $("percText"); try { await navigator.clipboard.writeText(ta.value); b.textContent = "Kopiert"; } catch (err) { ta.hidden = false; ta.focus(); ta.select(); b.textContent = "Text markiert, bitte kopieren"; } }
});
document.addEventListener("click", e => { const b = e.target.closest("[data-perc]"); if (b) startPerception(b.dataset.perc, b.dataset.label); });
const swGroup = L.layerGroup();
const mLinks = ids => ids.map(k => `<a href="${esc(SRC[k][1])}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`).join(" · ");
const mList = ids => ids.map(k => `<li>${esc(MEAS[k][0])}</li>`).join("");
function schoolFacts(s) {
  const f = [];
  f.push(`${s.unbeleuchtet_m.toLocaleString("de-DE")} m unbeleuchtete Wege im Umfeld`);
  if (s.hauptstrassen && s.hauptstrassen.length) f.push(`${s.hauptstrassen.length === 1 ? "Hauptstraße" : "Hauptstraßen"}: ` + s.hauptstrassen.join(", "));
  if (s.haltestellen) f.push(`${s.haltestellen} ${s.haltestellen === 1 ? "Haltestelle" : "Haltestellen"}`);
  if (s.kitas) f.push(`${s.kitas} ${s.kitas === 1 ? "Kita" : "Kitas"}`);
  if (s.spielplaetze) f.push(`${s.spielplaetze} ${s.spielplaetze === 1 ? "Spielplatz" : "Spielplätze"}`);
  return f;
}
function schoolPopup(s) {
  return `<div class="pop" style="--cc:${rcol(s.pruefbedarf)}"><div class="pop-cat">${esc(s.art)} · ${esc(s.stadtteil || "")}</div><div class="pop-name">${esc(s.name)}</div>
    <div class="risk" style="--rc:${rcol(s.pruefbedarf)}">${RISK[s.pruefbedarf][0]} · ${s.punkte} Punkte</div>
    <ul>${s.gruende.map(g => `<li>${esc(g)}</li>`).join("") || "<li>keine Auffälligkeiten in den Daten</li>"}</ul>
    <div class="meas-list"><b>Wahrnehmung der Anwohnenden</b><p style="margin:2px 0 6px">${esc(percLine(s.name))}</p><button class="btn small" type="button" data-perc="${esc(s.name)}" data-label="${esc(s.name)}">Meine Einschätzung abgeben</button></div>
    <div class="meas-list"><b>Mögliche Maßnahmen</b><ul>${mList(s.massnahmen)}</ul></div>
    <div class="src">Kernzone 100 m und Schulumfeld 300 m. Hinweis aus OSM-Daten, keine Unfallstatistik. Details im Tab „Schulwege &amp; Licht“.</div></div>`;
}
function hotPopup(h) {
  const n = h.naehe, parts = [];
  if (n.Schule) parts.push(`${n.Schule} Schule${n.Schule > 1 ? "n" : ""}`);
  if (n.Kita) parts.push(`${n.Kita} Kita${n.Kita > 1 ? "s" : ""}`);
  if (n.Spielplatz) parts.push(`${n.Spielplatz} Spielplatz${n.Spielplatz > 1 ? "e" : ""}`);
  if (n.Haltestelle) parts.push(`${n.Haltestelle} Haltestelle${n.Haltestelle > 1 ? "n" : ""}`);
  return `<div class="pop" style="--cc:var(--map-unlit)"><div class="pop-cat">Beleuchtungs-Schwerpunkt · ${esc(h.stadtteil || "")}</div><div class="pop-name">${esc(h.id)}: ${h.unbeleuchtet_m} m unbeleuchtet</div>
    <p style="margin:0 0 4px">In der Nähe (200 m): ${esc(parts.join(", ") || "nichts erfasst")}${h.orte.length ? "<br>" + esc(h.orte.join(", ")) : ""}</p>
    <div class="meas-list"><b>Wahrnehmung der Anwohnenden</b><p style="margin:2px 0 6px">${esc(percLine(h.id))}</p><button class="btn small" type="button" data-perc="${esc(h.id)}" data-label="${esc(h.id)}">Meine Einschätzung abgeben</button></div>
    <div class="meas-list"><b>Nächste Schritte</b><ul><li>Abendbegehung mit Anwohnenden</li><li>Beleuchtungsbedarf melden</li></ul></div>
    <div class="src">Nicht jeder unbeleuchtete Weg ist ein Problem. Die Begehung klärt, ob Handlungsbedarf besteht.</div></div>`;
}
function drawSw() {
  swGroup.clearLayers();
  const district = s => state.district === "alle" || s.stadtteil === state.district;
  if (swState.zones) for (const s of SW.schools.filter(district)) {
    const c = css(RISK[s.pruefbedarf][1]);
    swGroup.addLayer(L.circle(s.coords, { pane: "zones", radius: 300, color: c, weight: 1.5, dashArray: "5 4", fillColor: c, fillOpacity: 0.09, interactive: false }));
    swGroup.addLayer(L.circle(s.coords, { pane: "zones", radius: 100, color: c, weight: 2, fillColor: c, fillOpacity: 0.2, interactive: false }));
    const icon = L.divIcon({ className: "", html: `<div class="smark" style="--rc:${rcol(s.pruefbedarf)}">S</div>`, iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -12] });
    swGroup.addLayer(L.marker(s.coords, { icon, pane: "issues", title: s.name, keyboard: true }).bindPopup(() => schoolPopup(s), { maxWidth: 320 }));
    schoolMarkers[s.name] = swGroup.getLayers()[swGroup.getLayers().length - 1];
  }
  if (swState.perc) {
    const ring = (key, ll, r) => {
      const p = percInfo(key); if (!p.n) return;
      const c = p.ok ? css(percColor(p.share)) : css("--ink-2");
      swGroup.addLayer(L.circle(ll, { pane: "zones", radius: r, color: c, weight: p.ok ? 5 : 2, dashArray: p.ok ? null : "3 6", fillOpacity: 0, interactive: false }));
      swGroup.addLayer(L.marker(ll, { pane: "issues", interactive: false, keyboard: false, icon: L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="pbadge" style="--pc:${c}">${p.ok ? Math.round(p.share * 100) + " % unsicher" : p.n + " Antw."}</div>` }) }));
    };
    SW.hotspots.filter(district).forEach(h => ring(h.id, h.coords, h.radius_m + 14));
    SW.schools.filter(district).forEach(s => ring(s.name, s.coords, 114));
  }
  if (swState.hot) for (const h of SW.hotspots.filter(district)) {
    const c = css("--map-unlit");
    swGroup.addLayer(L.circle(h.coords, { pane: "zones", radius: h.radius_m, color: c, weight: 2, dashArray: "2 5", fillColor: c, fillOpacity: 0.12, interactive: false }));
    const icon = L.divIcon({ className: "", html: `<div class="lmark">${esc(h.id)}</div>`, iconSize: [0, 0], popupAnchor: [0, -14] });
    const m = L.marker(h.coords, { icon, pane: "issues", title: "Beleuchtungs-Schwerpunkt " + h.id, keyboard: true }).bindPopup(() => hotPopup(h), { maxWidth: 300 });
    swGroup.addLayer(m); hotMarkers[h.id] = m;
  }
}
const schoolMarkers = {}, hotMarkers = {};
function renderSw() {
  $("swLayers").innerHTML = `<label class="cat" style="--cc:var(--zone)"><input type="checkbox" data-sw="zones" ${swState.zones ? "checked" : ""}><span class="sw"></span><span class="nm">Schulzonen<small>Kernzone 100 m und Umfeld 300 m</small></span><span class="ct">${SW.schools.length}</span></label>
    <label class="cat" style="--cc:var(--map-unlit)"><input type="checkbox" data-sw="hot" ${swState.hot ? "checked" : ""}><span class="sw"></span><span class="nm">Beleuchtungs-Schwerpunkte<small>viel unbeleuchteter Weg nahe Schulen, Kitas, Spielplätzen</small></span><span class="ct">${SW.hotspots.length}</span></label>
    <label class="cat" style="--cc:var(--risk-hoch)"><input type="checkbox" data-sw="perc" ${swState.perc ? "checked" : ""}><span class="sw"></span><span class="nm">Wahrnehmung (Antworten)<small>Anteil „abends eher unsicher“, ab ${PERC_MIN} Antworten. Hinweise für Begehungen, kein Ranking von Stadtteilen.</small></span><span class="ct">${percTotal}</span></label>
    <label class="cat line" style="--cc:var(--map-unlit)"><input type="checkbox" data-sw="unlit" ${state.unlit ? "checked" : ""}><span class="sw"></span><span class="nm">Unbeleuchtete Wege<small>alle in OSM erfassten Abschnitte</small></span><span class="ct">${DATA.unlit.features.length}</span></label>`;
  $("swLegend").innerHTML = Object.keys(RISK).map(k => `<span><i style="--rc:${rcol(k)}"></i>${RISK[k][0]}</span>`).join("");
  const dist = s => state.district === "alle" || s.stadtteil === state.district;
  $("schoolList").innerHTML = SW.schools.filter(dist).map(s => `<li class="school" style="--rc:${rcol(s.pruefbedarf)}">
      <span class="risk" style="--rc:${rcol(s.pruefbedarf)}">${RISK[s.pruefbedarf][0]} · ${s.punkte} P.</span>
      <h3>${esc(s.name)}</h3><div class="meta">${esc(s.art)} · ${esc(s.stadtteil || "")}</div>
      <div class="chips">${schoolFacts(s).map(x => `<span>${esc(x)}</span>`).join("")}</div>
      <details class="meas"><summary>${s.massnahmen.length} mögliche Maßnahmen</summary><ul style="margin:6px 0 0;padding-left:18px">${s.massnahmen.map(k => `<li>${esc(MEAS[k][0])}</li>`).join("")}</ul></details>
      <div class="meta">${esc(percLine(s.name))}</div>
      <div class="acts"><button class="btn small ghost" type="button" data-school="${esc(s.name)}">Auf Karte</button><button class="btn small" type="button" data-perc="${esc(s.name)}" data-label="${esc(s.name)}">Einschätzung abgeben</button></div></li>`).join("") || `<li class="note">Keine Schulen in dieser Auswahl.</li>`;
  $("hotNote").textContent = `Die ${SW.hotspots.length} Felder mit dem meisten unbeleuchteten Weg in der Nähe von Schulen, Kitas, Spielplätzen und Haltestellen. Gedacht als Vorschlag für die ersten Abendbegehungen.`;
  $("hotList").innerHTML = SW.hotspots.filter(dist).map(h => `<li class="school" style="--rc:var(--map-unlit)"><h3>${esc(h.id)} · ${esc(h.stadtteil || "")}</h3>
      <div class="meta">${h.unbeleuchtet_m} m unbeleuchtet${h.orte.length ? " · " + esc(h.orte.slice(0, 3).join(", ")) : ""}</div>
      <div class="meta">${esc(percLine(h.id))}</div>
      <div class="acts"><button class="btn small ghost" type="button" data-hot="${esc(h.id)}">Auf Karte</button><button class="btn small" type="button" data-perc="${esc(h.id)}" data-label="${esc(h.id)}">Einschätzung abgeben</button></div></li>`).join("");
  $("measList").innerHTML = Object.entries(MEAS).map(([k, [t, d, s]]) => `<details class="meas"><summary>${esc(t)}</summary><p>${esc(d)}</p><p class="note">Quelle: ${mLinks(s)}</p></details>`).join("");
  $("swAsof").textContent = new Date(SW.updated).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
  $("swStand").textContent = `Datenstand: Schulzonen, Beleuchtung und unbeleuchtete Wege aus OpenStreetMap, Stand ${$("swAsof").textContent}. Wahrnehmung: laufende Antworten, erst ab ${PERC_MIN} Antworten sichtbar.`;
}
$("swLayers").addEventListener("change", e => {
  const k = e.target.dataset.sw; if (!k) return;
  if (k === "unlit") { state.unlit = e.target.checked; save(); drawUnlit(); renderCats(); } else { swState[k] = e.target.checked; drawSw(); }
});
function flyOpen(m, ll, z) {
  map.setView(ll, z, { animate: false }); m.openPopup();
  if (matchMedia("(max-width: 760px)").matches) setSheet(false);
}
$("viewSchulweg").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.school) { const s = SW.schools.find(x => x.name === b.dataset.school); if (s && schoolMarkers[s.name]) flyOpen(schoolMarkers[s.name], s.coords, 17); }
  if (b.dataset.hot) { const h = SW.hotspots.find(x => x.id === b.dataset.hot); if (h && hotMarkers[h.id]) flyOpen(hotMarkers[h.id], h.coords, 17); }
});
