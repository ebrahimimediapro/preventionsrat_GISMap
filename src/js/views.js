
// views: tabs + proposal overlay
function setView(v) {
  document.querySelectorAll(".tabs [role=tab]").forEach(t => t.setAttribute("aria-selected", t.dataset.view === v));
  $("panelBody").hidden = v !== "orte";
  $("viewThemen").hidden = v !== "themen";
  $("viewSchulweg").hidden = v !== "schulweg";
  $("viewZahlen").hidden = v !== "zahlen";
  $("viewUeber").hidden = v !== "ueber";
  $("infoBtn").setAttribute("aria-pressed", v === "ueber");
  if (v !== "themen") reportCancel();
  // each view shows only its own layers, so they don't drown among the places
  v === "orte" ? poiGroup.addTo(map) : map.removeLayer(poiGroup);
  v === "schulweg" ? (drawSw(), swGroup.addTo(map)) : map.removeLayer(swGroup);
  v === "orte" || v === "themen" ? issueGroup.addTo(map) : map.removeLayer(issueGroup);
  if (v === "schulweg") renderSw();
  if (v === "zahlen") renderZahlen();
  drawBounds();
}
let curView = "orte";
document.querySelectorAll(".tabs [role=tab]").forEach(t => t.addEventListener("click", () => {
  const v = t.dataset.view, changed = v !== curView; curView = v;
  setView(v); setSheet(true);
  // Zahlen und Schulwege brauchen den Überblick: nach Heranzoomen zurück auf Bezirk bzw. gewählten Stadtteil
  if (changed && (v === "zahlen" || v === "schulweg") && map.getZoom() > 15) {
    const f = stadtteile.find(x => x.properties.name === state.district) || bezirk;
    map.fitBounds(L.geoJSON(f).getBounds(), { padding: [20, 20], animate: false });
  }
}));
$("infoBtn").addEventListener("click", () => { curView = $("viewUeber").hidden ? "ueber" : "orte"; setView($("viewUeber").hidden ? "ueber" : "orte"); setSheet(true); });
function openProposal() { $("proposal").hidden = false; $("proposal").scrollTop = 0; $("propTitle").setAttribute("tabindex", "-1"); $("propTitle").focus(); }
function closeProposal() { $("proposal").hidden = true; map.invalidateSize(); }
$("openProposal").addEventListener("click", openProposal);
$("proposal").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "closeProposal" || b.hasAttribute("data-close")) closeProposal();
  const go = b.dataset.go; if (!go) return;
  closeProposal();
  if (go === "report") wizOpen();
  if (go === "unlit") showUnlit();
  if (go === "schulweg") { setView("schulweg"); setSheet(true); }
  if (go === "roderbruch") map.setView([52.39296, 9.81052], 16, { animate: false });
  if (go === "schaperplatz") { setView("themen"); renderIssues(); showIssue("T2"); }
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("proposal").hidden) closeProposal(); });

