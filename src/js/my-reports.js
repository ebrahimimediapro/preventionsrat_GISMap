
// ---------- Meine Meldungen: Stand verfolgen ----------
const mineBox = $("mineBox");
async function mineOpen() {
  setView("themen"); setSheet(true); mineBox.hidden = false;
  const list = myReports();
  mineBox.innerHTML = `<h3>Meine Meldungen</h3><div id="mineList">${list.length ? "Stand wird abgerufen …" : "<p class='note'>Noch keine Meldung gespeichert.</p>"}</div>
    <form id="mineAdd" class="mine-add"><label for="mineNr">Meldungsnummer eintragen</label><div class="row"><input id="mineNr" inputmode="numeric" pattern="[0-9]*" placeholder="zum Beispiel 12"><button class="btn" type="submit">Hinzufügen</button></div></form>
    <div class="row"><button class="btn ghost" type="button" id="mineClose">Schließen</button></div>`;
  const rows = await Promise.all(list.map(async r => {
    try {
      const x = await fetch(`https://api.github.com/repos/${REPO}/issues/${r.number}`, { headers: { Accept: "application/vnd.github+json" } });
      if (!x.ok) throw new Error(x.status);
      const i = await x.json(), st = reportStatus(i);
      const steps = ["gemeldet", "eingegangen", "geprueft", st === "abgelehnt" ? "abgelehnt" : "umgesetzt"];
      return `<li class="mine st-${st}"><div class="mine-top"><b>#${r.number}</b> ${esc(i.title.replace(/^\[Meldung\]\s*/, "") || r.title || "")}</div>
        <div class="mine-steps" aria-hidden="true">${steps.map(k => `<i class="${RSTATUS[k][2] <= RSTATUS[st][2] ? "on" : ""}"></i>`).join("")}</div>
        <div class="mine-st"><b>${RSTATUS[st][0]}</b>: ${RSTATUS[st][1]}</div><a href="${esc(i.html_url)}" target="_blank" rel="noopener">${st === "abgelehnt" ? "Begründung lesen" : "Meldung ansehen"}</a></li>`;
    } catch (e) { return `<li class="mine"><div class="mine-top"><b>#${r.number}</b> ${esc(r.title || "")}</div><div class="mine-st">Der Stand konnte gerade nicht abgerufen werden.</div></li>`; }
  }));
  if (list.length) $("mineList").innerHTML = `<ul class="mine-list">${rows.join("")}</ul>`;
}
mineBox.addEventListener("click", e => { if (e.target.id === "mineClose") mineBox.hidden = true; });
mineBox.addEventListener("submit", e => {
  e.preventDefault(); const n = parseInt($("mineNr").value, 10);
  if (n > 0) { myReportAdd(n, ""); mineOpen(); }
});
$("myReportsBtn").addEventListener("click", mineOpen);
$("myReportsBtn").hidden = PROTO;

