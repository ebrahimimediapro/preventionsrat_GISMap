
// ---------- Zahlen ----------
const CHORO = {
  keine: ["Keine Einfärbung", null, null],
  unter18: ["Kinder und Jugendliche", n => KZ.stadtteile[n].unter18_pct, v => `${v.toFixed(1).replace(".", ",")} % unter 18 Jahre`],
  transfer: ["Transferleistungen", n => KZ.stadtteile[n].transfer_pct, v => `${v.toFixed(1).replace(".", ",")} % beziehen Transferleistungen`],
  unfall: ["Unfälle mit Personenschaden", n => KZ.stadtteile[n].unfaelle / KZ.stadtteile[n].einwohner * 1000, v => `${v.toFixed(1).replace(".", ",")} je 1.000 Einwohner*innen (2024)`],
  rad: ["Unfälle mit Radfahrenden", n => KZ.stadtteile[n].unfall_rad_pct, v => `${v.toFixed(1).replace(".", ",")} % der Unfälle mit Radbeteiligung (2024)`],
};
const CHORO_NOTE = () => {
  const S = KZ.stadtteile, B = KZ.bezirk, d1 = v => v.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const hi = f => Object.entries(S).filter(([, v]) => v[f] != null).sort((x, y) => y[1][f] - x[1][f]);
  const kleef = S["Kleefeld"], gb = S["Groß-Buchholz"], hv = S["Heideviertel"];
  return {
    keine: "",
    unter18: `Im Bezirk sind ${d1(B.unter18_pct)} % der Einwohner*innen unter 18 Jahre alt (Ende 2025). Groß-Buchholz ${d1(gb.unter18_pct)} %, Heideviertel ${d1(hv.unter18_pct)} %, Kleefeld ${d1(kleef.unter18_pct)} %.`,
    transfer: `Im Bezirk beziehen ${d1(B.transfer_pct)} % Transferleistungen (Ende 2024). Der Anteil reicht von ${d1(hv.transfer_pct)} % im Heideviertel bis ${d1(gb.transfer_pct)} % in Groß-Buchholz.`,
    unfall: `Absolute Zahlen 2024: Groß-Buchholz ${gb.unfaelle}, Kleefeld ${kleef.unfaelle}, Heideviertel ${hv.unfaelle}. Je 1.000 Einwohner*innen liegen die drei Stadtteile nah beieinander. Kleine Fallzahlen schwanken stark.`,
    rad: `Bei ${kleef.unfall_rad} von ${kleef.unfaelle} Unfällen in Kleefeld war eine Person auf dem Rad beteiligt (Bezirk: ${B.unfall_rad} von ${B.unfaelle}). Hinweis auf Radfahrausbildung und sichere Radrouten zur Schule. Im Heideviertel sind es nur ${hv.unfaelle} Unfälle insgesamt.`,
  };
};
let choroKey = "keine";
function choroStats() {
  const c = CHORO[choroKey]; if (!c || !c[1] || $("viewZahlen").hidden) return null;
  const val = {}; stadtteile.forEach(f => { const n = f.properties.name; if (KZ.stadtteile[n]) val[n] = c[1](n); });
  const vs = Object.values(val).filter(v => v != null);
  return { val, min: Math.min(...vs), max: Math.max(...vs), fmt: c[2] };
}
const SRC_STAND = { strukt26: "Stand Juli 2026; Einwohner und Migration Ende 2025, Transfer Ende 2024, Unfälle 2024", stat22: "Stand 2022", sozial23: "Stand 2023", sich25: "Stand 2025" };
const srcList = () => Object.entries(KZ.sources).map(([k, s]) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>${SRC_STAND[k] ? ` <span class="meta">(${SRC_STAND[k]})</span>` : ""}</li>`).join("");
function renderZahlen() {
  if (!DD.has_kennzahlen) { renderZahlenPartial(); return; }
  $("choroSel").innerHTML = Object.entries(CHORO).map(([k, c]) => `<button type="button" data-k="${k}" aria-pressed="${choroKey === k}">${c[0]}</button>`).join("");
  $("choroNote").textContent = CHORO_NOTE()[choroKey];
  const S = KZ.stadtteile, B = KZ.bezirk, f1 = v => v == null ? "–" : v.toFixed(1).replace(".", ","), n0 = v => v.toLocaleString("de-DE");
  const names = Object.keys(S), de1 = v => v.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  // Ein Block je Kennzahl: je Stadtteil ein großer Wert mit Balken, darunter der ganze Bezirk. Reihenfolge fest, kein Ranking.
  const card = (title, hint, vals, fmt, bez, bezLabel = "Ganzer Bezirk") => {
    const nums = [...vals.map(x => x[1]), bez == null ? null : bez[0]].filter(v => v != null), max = Math.max(...nums) || 1;
    const rows = vals.map(([n, v, extra]) => v == null
      ? `<div class="kz-row"><span class="nm">${esc(n)}</span><span class="v na">keine Angabe</span></div>`
      : `<div class="kz-row"><span class="nm">${esc(n)}</span><span class="v">${fmt(v)}${extra ? ` <small>${esc(extra)}</small>` : ""}</span><span class="bar" aria-hidden="true"><i style="width:${Math.max(2, v / max * 100)}%"></i></span></div>`).join("");
    const b = bez ? `<div class="kz-row bez"><span class="nm">${bezLabel}</span><span class="v">${fmt(bez[0])}${bez[1] ? ` <small>${esc(bez[1])}</small>` : ""}</span></div>` : "";
    return `<div class="kz-card"><h5>${title}</h5><p class="hint">${hint}</p>${rows}${b}</div>`;
  };
  const pct = v => de1(v) + " %", cnt = v => n0(v);
  const per = k => names.map(n => [n, S[n][k]]);
  const perK = n => S[n].unfaelle / S[n].einwohner * 1000;
  $("zTable").innerHTML = `<h4>Bevölkerung</h4>
    ${card("Einwohner*innen", "Wie viele Menschen leben dort? (Ende 2025)", per("einwohner"), cnt, [B.einwohner])}
    ${card("Kinder und Jugendliche unter 18", "Anteil an allen Einwohner*innen, Ende 2025", names.map(n => [n, S[n].unter18_pct, n0(S[n].unter18) + " Pers."]), pct, [B.unter18_pct, n0(B.unter18) + " Pers."])}
    ${card("Kinder im Grundschulalter (6–9)", "Anzahl, wichtig für Schulwege (Stand 2022)", per("grundschulalter"), cnt, null)}
    ${card("Migrationshintergrund", "Anteil an allen Einwohner*innen, Ende 2025", per("migration_pct"), pct, [B.migration_pct])}
    <h4>Soziales</h4>
    ${card("Transferleistungen", "Anteil der Menschen, die Bürgergeld, Grundsicherung oder Asylbewerberleistungen beziehen (Ende 2024)", per("transfer_pct"), pct, [B.transfer_pct])}
    <h4>Verkehrsunfälle mit Personenschaden (2024)</h4>
    ${card("Unfälle je 1.000 Einwohner*innen", "So lassen sich unterschiedlich große Stadtteile vergleichen. Kleine Fallzahlen schwanken stark.", names.map(n => [n, perK(n), n0(S[n].unfaelle) + " Unfälle"]), de1, [B.unfaelle / B.einwohner * 1000, n0(B.unfaelle) + " Unfälle"])}
    ${card("Unfälle mit Radfahrenden", "Anteil der Unfälle, an denen mindestens eine Person auf dem Rad beteiligt war", names.map(n => [n, S[n].unfall_rad_pct, S[n].unfall_rad + " von " + S[n].unfaelle]), pct, [B.unfall_rad_pct, B.unfall_rad + " von " + B.unfaelle])}
    ${card("Unfälle mit Fußgänger*innen", "Anteil der Unfälle, an denen mindestens eine Person zu Fuß beteiligt war", names.map(n => [n, S[n].unfall_fuss_pct, S[n].unfall_fuss + " von " + S[n].unfaelle]), pct, [B.unfall_fuss_pct, B.unfall_fuss + " von " + B.unfaelle])}`;
  const O = KZ.ordnungsamt_2025;
  const od = (label, k) => { const d = O[k], a = d["2024"], b = d["2025"], ch = a >= 50 ? ` (${b >= a ? "+" : "−"}${Math.round(Math.abs(b - a) / a * 100)} %)` : ""; return `<div class="od-row"><span class="nm">${label}</span><span class="v">${n0(a)} → ${n0(b)}</span><span class="ch">2024 → 2025${ch}</span></div>`; };
  $("zOrd").innerHTML = `<div class="group-label">Ordnungsdienst: Einsätze 2024 und 2025</div>
    <div class="od">${od("Verkehrsordnungswidrigkeiten", "verkehrsordnungswidrigkeiten")}${od("Abschleppmaßnahmen", "abschleppmassnahmen")}${od("Kontrollen", "kontrollen")}${od("Platzverweise", "platzverweise")}${od("Verstöße gegen die Spielplatzsatzung", "spielplatzsatzung")}</div>
    <p class="note" style="margin-top:6px">${esc(O.einordnung)}</p>`;
  $("zMeaning").innerHTML = `<div class="group-label">Was die Zahlen für die AGs bedeuten</div><div class="callout" style="display:grid;gap:6px">
    <div><b>AG Wohnen:</b> Bei ${Math.round(B.unfall_rad_pct)} % der Unfälle mit Personenschaden war 2024 eine Person auf dem Rad beteiligt, in Kleefeld bei ${KZ.stadtteile["Kleefeld"].unfall_rad} von ${KZ.stadtteile["Kleefeld"].unfaelle}. Das spricht für sichere Radrouten und Tempo 30 am Schulumfeld. Parken und Verkehr sind laut Sicherheitsbericht der Schwerpunkt des Ordnungsdienstes.</div>
    <div><b>AG Bildung und Gesundheit:</b> ${n0(B.unter18)} Kinder und Jugendliche leben im Bezirk, ${n0(KZ.stadtteile["Groß-Buchholz"].unter18)} davon in Groß-Buchholz. Dort beziehen auch ${KZ.stadtteile["Groß-Buchholz"].transfer_pct.toLocaleString("de-DE", { minimumFractionDigits: 1 })} % Transferleistungen: Angebote wie „Sport im Park“ und der Mittagstisch erreichen diese Gruppe.</div>
    <div><b>AG Demokratie:</b> Fast die Hälfte der Einwohner*innen hat einen Migrationshintergrund (${B.migration_pct.toLocaleString("de-DE", { minimumFractionDigits: 1 })} %, Ende 2025). Das Schulkonzept sollte mehrsprachig denken: häufigste Alltagssprachen nach Deutsch laut Sozialbericht 2023 sind Arabisch (5,5 %), Polnisch (3,1 %), Russisch (2,7 %).</div></div>`;
  $("zSrc").innerHTML = srcList();
}
function renderZahlenPartial() {
  document.querySelector("#viewZahlen > .callout").innerHTML = "<b>Zahlen aus den Berichten der Stadt.</b> Für diesen Bezirk bisher nur der Ordnungsdienst aus dem Sicherheitsbericht 2025."; $("choroSel").parentElement.hidden = true; $("zTable").parentElement.hidden = true; $("zMeaning").hidden = true;
  const O = KZ.ordnungsamt_2025, n0 = v => v.toLocaleString("de-DE");
  const L = { verkehrsordnungswidrigkeiten: "Verkehrsordnungswidrigkeiten", abschleppmassnahmen: "Abschleppmaßnahmen", kontrollen: "Kontrollen", platzverweise: "Platzverweise" };
  $("zOrd").innerHTML = (O ? `<div class="group-label">Ordnungsdienst 2025 (Vorjahr → 2025)</div><table class="zt"><tbody>${Object.entries(L).filter(([k]) => O[k]).map(([k, l]) => `<tr><td>${l}</td><td>${n0(O[k]["2024"])} → ${n0(O[k]["2025"])}</td></tr>`).join("")}</tbody></table><p class="note" style="margin-top:6px">${esc(O.einordnung || "")}</p>` : "")
    + `<div class="callout" style="margin-top:12px">Stadtteil-Kennzahlen (Bevölkerung, Kinder, Transferleistungen, Unfälle) sind für ${esc(DD.name)} noch nicht eingepflegt. Sie stehen in den Statistischen Profilen der Stadt, siehe Quellen.</div>`;
  $("zSrc").innerHTML = srcList();
}
$("choroSel").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; choroKey = b.dataset.k; renderZahlen(); drawBounds(); });
