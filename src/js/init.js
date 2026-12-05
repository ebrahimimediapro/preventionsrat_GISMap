$("bezNr").textContent = DD.nr;
if (DD.districts.length < 2) {
  // single public district: plain title instead of the switcher (switcher code stays for later)
  $("districtSwitch").outerHTML = `<span class="dtitle">${esc(DD.name)}</span>`;
} else {
$("districtSwitch").innerHTML = DD.districts.map(d => `<option value="${esc(d.href)}"${d.slug === DD.slug ? " selected" : ""}>${esc(d.name)}</option>`).join("");
$("districtSwitch").addEventListener("change", e => { location.href = e.target.value + (location.hash || ""); });
}
$("openProposal").hidden = !DD.has_proposal;
$("districtNote").innerHTML = `<b>Präventionsgremium:</b> ${esc(DD.praeventionsrat.text)} <a href="${esc(DD.praeventionsrat.url)}" target="_blank" rel="noopener">Seite der Stadt</a>`;
$("issuesAsof").textContent = new Date(ISS.updated).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
const startHash = location.hash.slice(1);
if (startHash === "themen") setView("themen");
if (startHash === "vorschlag") openProposal();
if (startHash === "schulweg" || startHash === "zahlen" || startHash === "ueber") setView(startHash);

$("ueMail").innerHTML = DD.kontakt ? `<a href="mailto:${esc(DD.kontakt)}">${esc(DD.kontakt)}</a>` : "siehe Impressum";
$("ueIss").textContent = $("issuesAsof").textContent;
$("ueOsm").textContent = new Date(DATA.meta.fetched).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
$("asof").textContent = new Date(DATA.meta.fetched).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });

function restyle() { drawBase(); drawBounds(); drawUnlit(); styleMarkers(); if (!$("viewSchulweg").hidden) drawSw(); }
new MutationObserver(restyle).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", restyle);

// the container may have no size yet at init; fit once layout has settled
const fitHome = () => { map.invalidateSize(); map.fitBounds(bounds, { padding: [10, 10] }); lastZ = Math.floor(map.getZoom()); };
fitHome();
restyle(); render(); renderIssues(); loadLive(); loadPerception(); drawLabels(); centerWhere();
requestAnimationFrame(() => { fitHome(); drawBase(); });
