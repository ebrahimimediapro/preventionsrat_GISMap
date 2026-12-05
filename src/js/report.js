
// ---------- Problem melden: Schritt-für-Schritt-Formular ----------
// Eine Frage pro Bildschirm, große Schrift, Zurück jederzeit. Die Meldung wird als GitHub-Issue
// gespeichert (Label "gemeldet"); Einsendung über die Schnittstelle DD.report_api (worker/report-worker.js)
// oder, solange keine eingerichtet ist, über das vorbefüllte GitHub-Formular.
const TOPICS = [
  ["Beleuchtung / dunkle Wege", "💡", "Licht & dunkle Wege", "Zum Beispiel: eine Lampe ist defekt oder ein Weg wirkt abends zu dunkel."],
  ["Müll / Verschmutzung", "🗑️", "Sauberkeit & Pflege", "Zum Beispiel: wiederkehrender Müll oder eine ungepflegte Grünfläche."],
  ["Verkehr / Schulweg", "🚸", "Verkehr & Schulwege", "Zum Beispiel: eine schwer einsehbare Querung oder ein unsicherer Schulweg."],
  ["Treffpunkt / Aufenthalt / Grünfläche", "🌳", "Treffpunkte & Grünflächen", "Zum Beispiel: eine Sitzgelegenheit fehlt oder ein Platz könnte einladender sein."],
  ["Barrierefreiheit", "♿", "Barrierefreiheit", "Zum Beispiel: ein Gehweg ist schwer passierbar oder eine Absenkung fehlt."],
  ["Sonstiges", "✎", "Andere Beobachtung oder Idee", "Zum Beispiel: ein Ort fühlt sich unsicher an oder eine gute Lösung sollte bleiben."],
];
const SINCE = ["Seit heute", "Seit einigen Tagen", "Seit einigen Wochen", "Seit einigen Monaten", "Schon sehr lange", "Weiß ich nicht"];
// Stand einer Meldung, so wie die Anwohnenden ihn sehen (aus den Labels des Issues abgeleitet)
const RSTATUS = {
  gemeldet: ["Gemeldet", "Ihre Meldung ist abgeschickt. Das Stadtbezirksmanagement hat sie noch nicht gelesen.", 1],
  eingegangen: ["Eingegangen", "Ihre Meldung ist beim Präventionsrat angekommen und wird gelesen.", 2],
  geprueft: ["Geprüft", "Der Präventionsrat hat Ihre Meldung geprüft. Sie steht jetzt auf der Karte.", 3],
  umgesetzt: ["Erledigt", "Das Problem ist behoben oder die Maßnahme ist umgesetzt.", 4],
  abgelehnt: ["Abgelehnt", "Der Präventionsrat kann hier nichts tun. Die Begründung steht in der Meldung.", 4],
};
function reportStatus(i) {
  const n = (i.labels || []).map(l => l.name);
  return n.includes("abgelehnt") ? "abgelehnt" : n.includes("umgesetzt") || i.state === "closed" ? "umgesetzt"
    : n.includes("geprueft") || n.includes("in-bearbeitung") ? "geprueft" : n.includes("eingegangen") ? "eingegangen" : "gemeldet";
}
const myKey = "pa-meldungen-" + DD.slug;
const myReports = () => { try { return JSON.parse(localStorage.getItem(myKey)) || []; } catch (e) { return []; } };
function myReportAdd(number, title) {
  try { const l = myReports().filter(r => r.number !== number); l.unshift({ number, title }); localStorage.setItem(myKey, JSON.stringify(l.slice(0, 20))); } catch (e) {}
}

let pickMarker = null;
const PROTO = DD.report_mode === "prototype";   // Prototyp: nichts wird gesendet, Status/„Meine Meldungen“ ruhen bis zum Start
const wiz = { mode: "", step: 0, thema: "", lat: null, lon: null, ort: "", beschreibung: "", seit: "", vorschlag: "", ok: false, sending: false, result: null };
const wizEl = $("wiz");
const nearestStreet = (lat, lon) => {
  let best = null, bd = 1e9;
  for (const s of DATA.streets) { const d = (s[1] - lat) ** 2 + ((s[2] - lon) * 0.62) ** 2; if (d < bd) { bd = d; best = s[0]; } }
  return bd < 0.0035 ** 2 ? best : "";
};
const wizTitle = ["Anliegen teilen", "Worum geht es?", "Wo ist der Ort?", "Erzählen Sie mehr", "Bitte prüfen Sie Ihre Angaben", "Vorschau"];
function wizBar(next, nextLabel, nextOk) {
  return `<div class="wiz-nav">${wiz.step > 0 && wiz.step < 5 ? `<button class="btn ghost big" type="button" data-w="back">← Zurück</button>` : ""}
    ${next ? `<button class="btn big${nextOk ? "" : " off"}" type="button" data-w="${next}" aria-disabled="${!nextOk}">${nextLabel}</button>` : ""}</div>
    <p class="wiz-error" id="wizMsg" role="alert" hidden></p>`;
}
function wizRender() {
  $("map").classList.toggle("picking", wiz.step === 2 && !wizEl.hidden && (wiz.mode === "map" || wiz.lat != null));
  const s = wiz.step; let body = "", nav = "";
  if (s === 0) {
    body = `<p class="wiz-proto"><b>Idee und Demo.</b> So könnte eine Meldefunktion aussehen. Es wird nichts gesendet. Später: Meldung, Prüfung durch den Präventionsrat, dann erst Anzeige auf der Karte mit Status.</p><ul class="wiz-list">
      <li><b>Notfall?</b> Polizei <a href="tel:110">110</a>, Feuerwehr und Rettung <a href="tel:112">112</a>.</li>
      <li><b>Städtische Anliegen</b> (Lampe, Müll, Verkehr): <a href="https://www.hannover-hinweis.de/" target="_blank" rel="noopener">hannover-hinweis.de</a>. <i>Möglichkeit: Die Karte könnte von hier direkt dorthin weiterleiten.</i></li>
      <li><b>Straßenlampe aus?</b> <a href="${URL_LICHT}" target="_blank" rel="noopener">Direkt der Stadt melden</a></li>
      <li><b>Schlagloch, Schaden, wilder Müll?</b> <a href="${URL_MAENGEL}" target="_blank" rel="noopener">Mängelhinweiskarte der Stadt</a></li>
      <li><b>Beobachtungen und Ideen</b> (zum Beispiel eine dunkle Ecke, ein schwieriger Schulweg oder ein Wunsch für den Stadtteil) können Sie in dieser Vorschau ausprobieren. Es dauert etwa 3 Minuten; Ihre Eingabe wird nicht übermittelt.</li></ul>`;
    nav = `<div class="wiz-nav"><button class="btn big" type="button" data-w="next">Los geht’s</button></div>`;
  } else if (s === 1) {
    body = `<div class="wiz-topics">${TOPICS.map(t => `<button type="button" class="topic" data-topic="${esc(t[0])}" aria-pressed="${wiz.thema === t[0]}"><span aria-hidden="true">${t[1]}</span><span class="topic-copy"><b>${esc(t[2])}</b><small>${esc(t[3])}</small></span></button>`).join("")}</div>`;
    body += /Beleuchtung|Müll|Verkehr/.test(wiz.thema) ? `<p class="wiz-help">Hinweis: Defekte, Müll und Verkehrsmängel gehören zur Stadt. Möglicher Weg: <a href="https://www.hannover-hinweis.de/" target="_blank" rel="noopener">hannover-hinweis.de</a>.</p>` : "";
    body += `<p class="wiz-help">Bitte nennen Sie keine Personen und keine Nachbarn, es geht um Orte.</p>`;
    nav = wizBar("next", "Weiter", !!wiz.thema);
  } else if (s === 2) {
    const have = wiz.lat != null, manual = wiz.mode === "map";
    body = `${have ? `<p class="wiz-picked">📍 ${esc(wiz.ort)}</p><p class="wiz-help">Stimmt der Ort nicht? Tippen Sie auf die Karte, um den Punkt zu verschieben, oder wählen Sie neu:</p>`
      : manual ? `<p class="wiz-help wiz-instr">👆 Tippen Sie jetzt auf der Karte auf die Stelle, um die es geht. Sie können die Karte vorher verschieben und vergrößern.</p>`
      : `<p class="wiz-help">Wie möchten Sie den Ort angeben?</p>`}
      <div class="wiz-where">
        <button class="btn${have || manual ? " ghost" : ""} big" type="button" data-w="locate"><span aria-hidden="true">📍</span> Meinen Standort nehmen</button>
        <button class="btn${have || !manual ? " ghost" : ""} big" type="button" data-w="pinmode"><span aria-hidden="true">🗺️</span> Auf der Karte markieren</button>
      </div>
      <p class="wiz-error" id="wizErr" role="alert" hidden></p>`;
    nav = wizBar("next", "Weiter", have);
  } else if (s === 3) {
    body = `<label class="wiz-q" for="wText">Was ist das Problem?</label>
      <p class="wiz-help" id="wTextHint">Bitte beschreiben Sie das Problem mit mindestens 10 Zeichen.</p>
      <textarea id="wText" aria-describedby="wTextHint" rows="4" maxlength="1500" placeholder="Schreiben Sie in eigenen Worten, was Sie stört oder beunruhigt.">${esc(wiz.beschreibung)}</textarea>
      <p class="wiz-tip">Tipp: Auf dem Handy können Sie auf der Tastatur das Mikrofon antippen und einfach sprechen.</p>
      <div class="wiz-q" id="sinceQ">Seit wann gibt es das Problem?</div>
      <div class="wiz-since" role="group" aria-labelledby="sinceQ">${SINCE.map(x => `<button type="button" class="chip" data-since="${esc(x)}" aria-pressed="${wiz.seit === x}">${esc(x)}</button>`).join("")}</div>
      <label class="wiz-q" for="wIdea">Was schlagen Sie vor? <span class="opt">(freiwillig)</span></label>
      <textarea id="wIdea" rows="3" maxlength="1000" placeholder="Was würde Ihrer Meinung nach helfen?">${esc(wiz.vorschlag)}</textarea>`;
    nav = wizBar("next", "Weiter", wiz.beschreibung.trim().length >= 10);
  } else if (s === 4) {
    const api = !!DD.report_api;
    body = `${PROTO ? `<p class="wiz-proto"><b>Prototyp.</b> So sieht das Formular später aus. Ihre Eingaben werden noch nicht gesendet.</p>` : ""}<dl class="wiz-sum"><dt>Thema</dt><dd>${esc(wiz.thema)}</dd><dt>Ort</dt><dd>${esc(wiz.ort)}</dd>
      <dt>Problem</dt><dd>${esc(wiz.beschreibung)}</dd>${wiz.seit ? `<dt>Seit wann</dt><dd>${esc(wiz.seit)}</dd>` : ""}${wiz.vorschlag.trim() ? `<dt>Ihr Vorschlag</dt><dd>${esc(wiz.vorschlag)}</dd>` : ""}</dl>
      <label class="wiz-check"><input type="checkbox" id="wOk"${wiz.ok ? " checked" : ""}> Ich weiß: Die Meldung ist <b>öffentlich lesbar</b>, und sie enthält <b>keine Namen oder Daten anderer Personen</b>.</label>
      <p class="wiz-error" id="wizErr" role="alert" hidden></p>
      <p class="note">Dies ist eine Demo. Ein späterer Betrieb würde vorher mit dem Präventionsrat abgestimmt. ${!PROTO && DD.kontakt ? `Löschen lassen können Sie sie jederzeit: Schreiben Sie an <a href="mailto:${esc(DD.kontakt)}">${esc(DD.kontakt)}</a> und nennen Sie die Meldungsnummer.` : ""} Mehr dazu in der <a href="${LEGAL_ROOT}datenschutz.html">Datenschutzerklärung</a>.</p>
      ${api || PROTO ? "" : `<p class="note">Zum Absenden öffnet sich GitHub (kostenloses Konto nötig). Ohne Konto können Sie den Text kopieren und dem Stadtbezirksmanagement schicken.</p>`}`;
    nav = `<div class="wiz-nav"><button class="btn ghost big" type="button" data-w="back">← Zurück</button>
      <button class="btn big" type="button" data-w="send"${wiz.sending ? " disabled" : ""}>${wiz.sending ? "Wird gesendet …" : PROTO ? "Fertig (Vorschau)" : api ? "Meldung absenden" : "Weiter zu GitHub"}</button></div>
      ${api && !PROTO ? "" : `<button class="btn ghost" type="button" data-w="copy">Text kopieren</button>`}`;
  } else {
    const r = wiz.result || {};
    body = PROTO ? `<p class="wiz-big">Ihre Rückmeldung wurde in dieser Vorschau gespeichert.</p>
      <p>Sie können sie auf der Karte dieses Geräts ansehen. Andere Menschen und zuständige Stellen sehen diesen Eintrag nicht.</p>
      <p class="wiz-proto"><b>Wichtig:</b> Die Vorschau wird nicht übermittelt und löst keine Bearbeitung aus. Für einen späteren öffentlichen Ablauf sollten Sie den Stand, die zuständige Stelle, den nächsten Schritt und das Ergebnis nachvollziehen können.</p>
      <p>Der vorgesehene Ablauf: Eingegangen → Prüfung → nächste Schritte abgestimmt → umgesetzt oder mit Begründung abgeschlossen. Ein Abschluss sollte beschreiben, was sich vor Ort verändert hat.</p>`
      : r.number ? `<p class="wiz-big">Ihre Meldung hat die Nummer <b>#${r.number}</b>.</p>
      <p>Aktueller Stand: <b>${RSTATUS.gemeldet[0]}</b>. ${RSTATUS.gemeldet[1]}</p>
      <p>Unter <b>„Meine Meldungen“</b> sehen Sie jederzeit, wie weit es ist.</p>`
      : `<p class="wiz-big">Ihre Meldung wurde auf GitHub vorbereitet.</p>
      <p>Bitte dort auf <b>„Submit new issue“</b> klicken. Danach sehen Sie die Nummer Ihrer Meldung. Tragen Sie sie unter <b>„Meine Meldungen“</b> ein, dann können Sie den Stand verfolgen.</p>`;
    nav = `<div class="wiz-nav">${PROTO ? `<button class="btn big" type="button" data-w="show">Auf der Karte zeigen</button>` : `<button class="btn big" type="button" data-w="mine">Meine Meldungen</button>`}<button class="btn ghost big" type="button" data-w="close">Schließen</button></div>`;
  }
  const prog = s > 0 && s < 5 ? `<div class="wiz-prog" aria-label="Schritt ${s} von 4"><i style="width:${s * 25}%"></i></div><div class="wiz-step">Schritt ${s} von 4</div>` : "";
  wizEl.innerHTML = `<div class="wiz-head"><h2 id="wizTitle" tabindex="-1">${wizTitle[s]}${PROTO ? ` <span class="proto-tag">Prototyp</span>` : ""}</h2>${s < 5 ? `<button class="wiz-x" type="button" data-w="close" aria-label="Abbrechen">✕</button>` : ""}</div>${prog}<div class="wiz-body">${body}</div>${nav}`;
  wizEl.hidden = false;
  document.body.classList.toggle("wiz-pin", s === 2); document.body.classList.add("wiz-open");
  $("wizTitle").focus({ preventScroll: true });
}
function wizSetPoint(lat, lng, acc) {
  if (!(acc ? gpsInside(lat, lng, acc) : inBezirk(lat, lng))) { const e = $("wizErr"); if (e) { e.hidden = false; e.textContent = "Dieser Ort liegt außerhalb von " + DD.name + ". Bitte tippen Sie innerhalb der grünen Grenze."; } return; }
  wiz.lat = +lat.toFixed(5); wiz.lon = +lng.toFixed(5);
  const st = nearestStadtteil(lat, lng) || DD.name, str = nearestStreet(lat, lng);
  wiz.ort = (str ? str + ", " : "") + st;
  if (pickMarker) pickMarker.setLatLng([lat, lng]);
  else {
    pickMarker = L.marker([lat, lng], { pane: "issues", draggable: true, keyboard: false, icon: L.divIcon({ className: "", html: '<div class="pin" aria-hidden="true"></div>', iconSize: [34, 44], iconAnchor: [17, 42] }) }).addTo(map);
    pickMarker.on("dragend", () => { const p = pickMarker.getLatLng(); wizSetPoint(p.lat, p.lng); });
  }
  wizRender();
}
function wizOnMapClick(e) { if (wiz.step === 2 && (wiz.mode === "map" || wiz.lat != null)) wizSetPoint(e.latlng.lat, e.latlng.lng); }
map.on("click", wizOnMapClick);
function wizSetStep(n) {
  wiz.step = n;
  wizRender();
  if (n === 2) { map.closePopup(); if (matchMedia("(max-width: 760px)").matches) setSheet(false); if (wiz.lat != null) map.panTo([wiz.lat, wiz.lon]); }
}
function wizOpen() {
  Object.assign(wiz, { mode: "", step: 0, thema: "", lat: null, lon: null, ort: "", beschreibung: "", seit: "", vorschlag: "", ok: false, sending: false, result: null });
  if (pickMarker) { map.removeLayer(pickMarker); pickMarker = null; }
  $("mineBox").hidden = true;
  wizRender();
}
function wizClose() {
  wizEl.hidden = true; document.body.classList.remove("wiz-pin", "wiz-open"); $("map").classList.remove("picking");
  if (pickMarker && wiz.step !== 5) { map.removeLayer(pickMarker); pickMarker = null; }
}
const reportStart = wizOpen, reportCancel = wizClose;
function issueBody() {
  const osm = `https://www.openstreetmap.org/?mlat=${wiz.lat}&mlon=${wiz.lon}#map=18/${wiz.lat}/${wiz.lon}`;
  return { osm, text: `Meldung an das Stadtbezirksmanagement ${DD.name}\nThema: ${wiz.thema}\nOrt: ${wiz.ort}\nKoordinaten: ${wiz.lat}, ${wiz.lon}\nKarte: ${osm}\n\nWas ist das Problem?\n${wiz.beschreibung}\n\nSeit wann?\n${wiz.seit || "-"}\n\nVorschlag:\n${wiz.vorschlag || "-"}\n` };
}
function wizSaveLocal() {
  const r = { id: "LOK" + Date.now(), ts: Date.now(), thema: wiz.thema, ort: wiz.ort, lat: wiz.lat, lon: wiz.lon, stadtteil: nearestStadtteil(wiz.lat, wiz.lon), beschreibung: wiz.beschreibung.trim(), seit: wiz.seit, vorschlag: wiz.vorschlag.trim() };
  try { const l = loadLocal(); l.unshift(r); localStorage.setItem(LOCAL_KEY, JSON.stringify(l.slice(0, 50))); } catch (e) {}
  localIssues.unshift(localToIssue(r));
  if (pickMarker) { map.removeLayer(pickMarker); pickMarker = null; }
  iState.status = "alle"; iState.type = "alle"; state.district = "alle";
  renderIssues();
  return r.id;
}
async function wizSend() {
  const err = $("wizErr");
  if (PROTO) { wiz.result = { id: wizSaveLocal() }; wizSetStep(5); return; }
  if (!DD.report_api) {
    const q = new URLSearchParams({ template: "meldung.yml", title: "[Meldung] " + wiz.ort, thema: wiz.thema, ort: wiz.ort, koordinaten: `${wiz.lat}, ${wiz.lon}`, beschreibung: wiz.beschreibung, seit_wann: wiz.seit, vorschlag: wiz.vorschlag });
    window.open(`https://github.com/${REPO}/issues/new?${q}`, "_blank", "noopener");
    wiz.result = {}; wizSetStep(5); return;
  }
  wiz.sending = true; wizRender();
  try {
    const r = await fetch(DD.report_api, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ thema: wiz.thema, ort: wiz.ort, lat: wiz.lat, lon: wiz.lon, beschreibung: wiz.beschreibung, seit_wann: wiz.seit, vorschlag: wiz.vorschlag, website: "" }) });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    wiz.sending = false; wiz.result = { number: j.number };
    myReportAdd(j.number, wiz.ort); wizSetStep(5);
  } catch (e) {
    wiz.sending = false; wizRender();
    const x = $("wizErr"); x.hidden = false; x.textContent = "Das Senden hat nicht geklappt. Ihre Eingaben sind noch da. Bitte versuchen Sie es gleich noch einmal oder kopieren Sie den Text.";
    wizEl.querySelector(".wiz-nav").insertAdjacentHTML("afterend", `<button class="btn ghost" type="button" data-w="copy">Text kopieren</button>`);
  }
}
wizEl.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.topic) { wiz.thema = b.dataset.topic; wizRender(); return; }
  if (b.dataset.since) { wiz.beschreibung = $("wText").value; wiz.vorschlag = $("wIdea").value; wiz.seit = wiz.seit === b.dataset.since ? "" : b.dataset.since; wizRender(); return; }
  const w = b.dataset.w; if (!w) return;
  if (w === "close") wizClose();
  else if (w === "back") { if (wiz.step === 3) { wiz.beschreibung = $("wText").value; wiz.vorschlag = $("wIdea").value; } wizSetStep(wiz.step - 1); }
  else if (w === "next") {
    if (wiz.step === 3) { wiz.beschreibung = $("wText").value; wiz.vorschlag = $("wIdea").value; }
    const why = wiz.step === 1 && !wiz.thema ? "Bitte wählen Sie oben ein Thema aus."
      : wiz.step === 2 && wiz.lat == null ? "Bitte setzen Sie zuerst den Ort: mit Ihrem Standort oder per Tipp auf die Karte."
      : wiz.step === 3 && wiz.beschreibung.trim().length < 10 ? "Bitte beschreiben Sie das Problem mit ein paar Worten (mindestens 10 Zeichen)." : "";
    if (why) { const m = $("wizMsg"); m.textContent = why; m.hidden = false; if (wiz.step === 3) $("wText").focus(); }
    else wizSetStep(wiz.step + 1);
  }
  else if (w === "locate") { wiz.mode = "map"; map.once("locationfound", ev => { map.setView(ev.latlng, 18, { animate: false }); wizSetPoint(ev.latlng.lat, ev.latlng.lng, ev.accuracy); const x = $("wizErr"); if (x && !x.hidden) x.textContent = ev.accuracy > 300 ? `Ihr Gerät kann den Standort nur grob bestimmen (±${Math.round(ev.accuracy)} m). Bitte tippen Sie den Ort auf der Karte an.` : x.textContent + " Ihr Standort ist ungefähr, bitte tippen Sie sonst den Ort auf der Karte an."; }); map.once("locationerror", () => { const x = $("wizErr"); if (x) { x.hidden = false; x.textContent = "Der Standort ist nicht verfügbar. Bitte tippen Sie stattdessen auf die Karte."; } }); map.locate({ enableHighAccuracy: true, timeout: 12000 }); }
  else if (w === "pinmode") { wiz.mode = "map"; wizRender(); if (matchMedia("(max-width: 760px)").matches) setSheet(false); }
  else if (w === "send") { if (!wiz.ok) { const m = $("wizErr"); m.hidden = false; m.textContent = "Bitte setzen Sie oben den Haken, damit wir wissen, dass Sie einverstanden sind."; } else wizSend(); }
  else if (w === "show") { const id = wiz.result && wiz.result.id; wizClose(); setView("themen"); if (id) { showIssue(id); } }
  else if (w === "mine") { wizClose(); mineOpen(); }
  else if (w === "copy") {
    const t = issueBody().text;
    try { await navigator.clipboard.writeText(t); b.textContent = "Kopiert"; } catch (err) { b.textContent = "Kopieren nicht möglich"; }
  }
});
wizEl.addEventListener("input", e => {
  if (e.target.id === "wText") { wiz.beschreibung = e.target.value; const nb = wizEl.querySelector('[data-w="next"]'); if (nb) { const ok = wiz.beschreibung.trim().length >= 10; nb.classList.toggle("off", !ok); nb.setAttribute("aria-disabled", !ok); if (ok) $("wizMsg").hidden = true; } }
  if (e.target.id === "wIdea") wiz.vorschlag = e.target.value;
  if (e.target.id === "wOk") { wiz.ok = e.target.checked; if (wiz.ok) $("wizErr").hidden = true; }
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && !wizEl.hidden) wizClose(); });
$("reportBtn").addEventListener("click", wizOpen);
