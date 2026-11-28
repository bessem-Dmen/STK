const STORAGE_KEY = "stk-database-v1";

const demoArticles = [
  { reference: "PVC-001", designation: "PVC Poudre", quantity: 29497.49, pmp: 160.99, category: "MP", unit: "KG" },
  { reference: "MAT-COL", designation: "Matieres Colorants", quantity: 9298.42, pmp: 1458.05, category: "MP", unit: "KG" },
  { reference: "REC-001", designation: "RECETTES MATIERES PREMIERES 05/G", quantity: 136520, pmp: 2.05, category: "SF", unit: "Unité" },
  { reference: "REC-002", designation: "RECETTES MATIERES PREMIERES 180G-250G-350G", quantity: 8000, pmp: 2.04, category: "SF", unit: "Unité" },
  { reference: "SLIME GEL", designation: "SLIME CRYSTAL", quantity: 3000.14, pmp: 88.57, category: "SF", unit: "KG" },
  { reference: "JG-1225", designation: "SLIME CRYSTALE POT DE 150G", quantity: 7680, pmp: 49.98, category: "PF", unit: "Unité" },
  { reference: "JG-1025", designation: "SLIME CRYSTALE POT DE 250G", quantity: 720, pmp: 93.28, category: "PF", unit: "Unité" }
];

const demoBom = {
  "REC-001": [
    { reference: "PVC-001", designation: "PVC Poudre", quantity: 0.0075, unit: "KG" },
    { reference: "MAT-COL", designation: "Matieres Colorants", quantity: 0.00015, unit: "KG" }
  ],
  "REC-002": [
    { reference: "PVC-001", designation: "PVC Poudre", quantity: 0.0075, unit: "KG" },
    { reference: "MAT-COL", designation: "Matieres Colorants", quantity: 0.0001, unit: "KG" }
  ],
  "JG-1225": [
    { reference: "SLIME GEL", designation: "SLIME CRYSTAL", quantity: 0.150, unit: "KG" },
    { reference: "POT 150ML", designation: "POT 70O ROND 150ML", quantity: 1, unit: "Unité" },
    { reference: "ETQ 150G", designation: "ETQ GELLY GO 150G", quantity: 1, unit: "Unité" }
  ]
};

function loadDatabase() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved);
  const database = { articles: demoArticles, bom: demoBom, movements: [] };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
  return database;
}

let database = loadDatabase();

function parseFrenchNumber(value) {
  return Number(String(value || "0").replace(/\s/g, "").replace(".", "").replace(",", ".")) || 0;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function fillArticles(filter = "") {
  const normalized = filter.trim().toLower().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const rows = database.articles.filter(article =>
    `${article.reference} ${article.designation}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(normalized)
  );

  document.getElementById("articlesTable").innerHTML = rows.map(article => `
    <tr>
      <td>${escapeHtml(article.reference)}</td>
      <td>${escapeHtml(article.designation)}</td>
      <td class="${article.quantity <= 0 ? "low" : ""}">${article.quantity.toLocaleString("fr-FR")}</td>
      <td>${article.pmp.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DA</td>
      <td>${escapeHtml(article.category)}</td>
      <td>${escapeHtml(article.unit)}</td>
    </tr>`).join("");
}

function fillProductLists() {
  const products = database.articles.filter(article => article.category === "PF" || article.category === "SF")
    .sort((a, b) => a.reference.localeCompare(b.reference));

  const options = products.map(article => `<option value="${escapeHtml(article.reference)}">${escapeHtml(article.reference)} - ${escapeHtml(article.designation)}</option>`).join("");
  document.getElementById("bomProduct").innerHTML = options;
  document.getElementById("productionProduct").innerHTML = options;
}

function fillBom() {
  const reference = document.getElementById("bomProduct").value;
  const lines = database.bom[reference] || [];
  document.getElementById("bomTable").innerHTML = lines.map(line => `
    <tr><td>${escapeHtml(line.reference)} - ${escapeHtml(line.designation)}</td><td>${line.quantity}</td><td>${escapeHtml(line.unit)}</td></tr>`).join("") || '<tr><td colspan="3">Aucune nomenclature importée</td></tr>';
}

function calculateProduction() {
  const reference = document.getElementById("productionProduct").value;
  const quantity = Number(document.getElementById("productionQuantity").value);
  if (!reference || quantity <= 0) return;

  const lines = database.bom[reference] || [];
  const consumption = lines.map(line => {
    const article = database.articles.find(item => item.reference === line.reference);
    const required = line.quantity * quantity;
    const remaining = article ? article.quantity - required : null;
    return { ...line, required, remaining };
  });

  document.getElementById("productionResult").innerHTML = `
    <h3>${quantity.toLocaleString("fr-FR")} unité(s) de ${escapeHtml(reference)}</h3>
    <table><thead><tr><th>Composant</th><th>Besoin</th><th>Stock restant</th></tr></thead>
    <tbody>${consumption.map(line => `<tr>
      <td>${escapeHtml(line.reference)} - ${escapeHtml(line.designation)}</td>
      <td>${line.required.toLocaleString("fr-FR", { maximumFractionDigits: 6 })} ${escapeHtml(line.unit)}</td>
      <td class="${line.remaining !== null && line.remaining < 0 ? "low" : ""}">${line.remaining === null ? "Article absent" : line.remaining.toLocaleString("fr-FR", { maximumFractionDigits: 6 }) + " " + escapeHtml(line.unit)}</td>
    </tr>`).join("")}</tbody></table>`;
}

function switchView(name) {
  ["articles", "bom", "production", "import"].forEach(view => {
    document.getElementById(view + "View").hidden = view !== name;
  });
}

document.querySelectorAll("nav button").forEach(button => button.addEventListener("click", () => switchView(button.dataset.view)));
document.getElementById("articleSearch").addEventListener("input", event => fillArticles(event.target.value));
document.getElementById("bomProduct").addEventListener("change", fillBom);
document.getElementById("calculateProduction").addEventListener("click", calculateProduction);

document.getElementById("articleCsv").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const lines = reader.result.split(/\r?\n/).filter(Boolean);
    const imported = lines.slice(1).map(line => {
      const columns = line.split("\t");
      if (columns.length < 6) return null;
      return { reference: columns[0].trim(), designation: columns[1].trim(), quantity: parseFrenchNumber(columns[2]), pmp: parseFrenchNumber(columns[3]), category: columns[4].trim(), unit: columns[5].trim() };
    }).filter(Boolean);

    for (const article of imported) {
      const index = database.articles.findIndex(item => item.reference === article.reference);
      if (index >= 0) database.articles[index] = article;
      else database.articles.push(article);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
    fillArticles();
    fillProductLists();
    alert(`${imported.length} articles importés ou mis à jour.`);
  };
  reader.readAsText(file);
});

function updateConnectionStatus() {
  document.getElementById("connectionStatus").textContent = navigator.onLine ? "En ligne" : "Hors ligne";
}
window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);

fillArticles();
fillProductLists();
fillBom();
updateConnectionStatus();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("service-worker.js");
