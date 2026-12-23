const FILTERS = [
  { param: "market", title: "Marché reçu", code: "market_code", label: "market_label" },
  { param: "month", title: "Mois reçu", code: "month" },
  { param: "scenario", title: "Scénario reçu", code: "scenario_code", label: "scenario_label" }
];

function addCheck(title, value, state) {
  const dt = document.createElement("dt");
  const dd = document.createElement("dd");
  dt.textContent = title;
  dd.textContent = value;
  if (state) dd.className = state;
  document.getElementById("checks").append(dt, dd);
}

// Board envoie la sélection sous forme de texte : "FR", "FR, DE", "All" si tous les membres
// sont sélectionnés, ou un ratio comme "12/84" si la limite d'affichage de la formule est dépassée.
// Une valeur inconnue n'élargit jamais le périmètre.
function applyFilter(rows, filter, received) {
  if (received === null) {
    addCheck(filter.title, "Aucun paramètre : tous les membres du fichier");
    return rows;
  }
  const value = received.trim();
  if (value.toLowerCase() === "all") {
    addCheck(filter.title, value + " (tous les membres du fichier)", "ok");
    return rows;
  }
  if (/^\d+\s*\/\s*\d+$/.test(value)) {
    addCheck(filter.title, value + " (Board envoie un nombre de membres et non leurs codes, aucune donnée affichée)", "ko");
    return [];
  }
  const match = item => {
    const byCode = rows.filter(r => r[filter.code] === item);
    return byCode.length || !filter.label ? byCode : rows.filter(r => r[filter.label] === item);
  };
  // La valeur entière est essayée d'abord, au cas où un libellé contiendrait une virgule.
  const items = match(value).length ? [value] : [...new Set(value.split(",").map(v => v.trim()).filter(Boolean))];
  const found = [], codes = [], unknown = [];
  for (const item of items) {
    const matched = match(item);
    if (!matched.length) { unknown.push(item); continue; }
    found.push(...matched);
    codes.push(matched[0][filter.code] === item ? item : item + " = " + matched[0][filter.code]);
  }
  if (!codes.length) {
    addCheck(filter.title, (value || "valeur vide") + " (inconnu, aucune donnée affichée)", "ko");
  } else if (unknown.length) {
    addCheck(filter.title, codes.join(", ") + " (reconnu) ; sans donnée dans le fichier : " + unknown.join(", "), "ko");
  } else {
    addCheck(filter.title, codes.join(", ") + (codes.length > 1 ? " (" + codes.length + " membres reconnus)" : " (reconnu)"), "ok");
  }
  return found;
}

function showRows(rows) {
  const message = document.getElementById("message");
  if (!rows.length) {
    message.textContent = "Aucune donnée pour cette sélection.";
    return;
  }
  const body = document.querySelector("#table tbody");
  const amount = new Intl.NumberFormat("fr-FR");
  for (const r of rows) {
    const tr = body.insertRow();
    [r.market_label, r.month.slice(4) + "/" + r.month.slice(0, 4), r.scenario_label, amount.format(r.sales_amount)]
      .forEach(text => { tr.insertCell().textContent = text; });
    tr.lastElementChild.className = "num";
  }
  message.textContent = rows.length + (rows.length > 1 ? " lignes affichées" : " ligne affichée");
  document.getElementById("table").hidden = false;
}

async function start() {
  addCheck("Affichage", window.self === window.top ? "Page ouverte seule" : "Page intégrée dans un autre écran", "ok");
  addCheck("Site", location.origin);
  try {
    const all = await loadSales();
    addCheck("Lecture du CSV", "Réussie, " + all.length + " lignes", "ok");
    const params = new URLSearchParams(location.search);
    // Chaque paramètre est contrôlé sur le fichier complet, puis les sélections sont croisées.
    const selections = FILTERS.map(f => new Set(applyFilter(all, f, params.get(f.param))));
    showRows(all.filter(r => selections.every(s => s.has(r))));
  } catch (error) {
    addCheck("Lecture du CSV", error.message, "ko");
    document.getElementById("message").textContent = "Les données n'ont pas pu être chargées.";
  }
}

start();
