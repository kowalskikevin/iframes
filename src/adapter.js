// Accès aux données. À l'étape 2, seul ce fichier change :
// il appellera une Azure Function au lieu de lire un CSV publié avec la page.
const CSV_URL = "data/ventes.csv";
const COLUMNS = ["market_code", "market_label", "month", "scenario_code", "scenario_label", "currency", "sales_amount"];

async function loadSales() {
  const response = await fetch(CSV_URL, { cache: "no-cache" });
  if (!response.ok) throw new Error("Lecture du CSV refusée (HTTP " + response.status + ")");
  const lines = (await response.text()).replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  if (lines[0] !== COLUMNS.join(";")) throw new Error("Colonnes du CSV inattendues");
  return lines.slice(1).map((line, i) => {
    const cells = line.split(";");
    const row = Object.fromEntries(COLUMNS.map((name, k) => [name, cells[k]]));
    row.sales_amount = Number(row.sales_amount);
    if (cells.length !== COLUMNS.length || !cells[6] || !Number.isFinite(row.sales_amount)) {
      throw new Error("Ligne " + (i + 2) + " du CSV non valide");
    }
    return row;
  });
}
