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
  "REC-001": [{ reference: "PVC-001", designation: "PVC Poudre", quantity: 0.0075, unit: "KG" }, { reference: "MAT-COL", designation: "Matieres Colorants", quantity: 0.00015, unit: "KG" }],
  "REC-002": [{ reference: "PVC-001", designation: "PVC Poudre", quantity: 0.0075, unit: "KG" }, { reference: "MAT-COL", designation: "Matieres Colorants", quantity: 0.0001, unit: "KG" }],
  "JG-1225": [{ reference: "SLIME GEL", designation: "SLIME CRYSTAL", quantity: 0.150, unit: "KG" }, { reference: "POT 150ML", designation: "POT 70O ROND 150ML", quantity: 1, unit: "Unité" }, { reference: "ETQ 150G", designation: "ETQ GELLY GO 150G", quantity: 1, unit: "Unité" }]
};

function loadDatabase() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (error) { console.warn("Base locale illisible", error); }
  const initial = { articles: demoArticles, bom: demoBom, movements: [] };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}
let database = loadDatabase();

function saveDatabase() { localStorage.setItem(STORAGE_KEY, JSON.stringify(database)); }
function parseFrenchNumber(value) {
  let text = String(value ?? "0").trim().replace(/[\s\u00a0]/g, "");
  if (text.includes(",")) text = text.replace(/\./g, "").replace(",", ".");
  const number = Number(text);
  return Number.isFinite(number) ? number : NaN;
}
function escapeHtml(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}
function normalize(value) { return String(value ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

function fillArticles(filter = "") {
  const query = normalize(filter);
  const rows = database.articles.filter(item => normalize(`${item.reference} ${item.designation}`).includes(query));
  document.getElementById("articlesTable").innerHTML = rows.map(item => `<tr>
    <td>${escapeHtml(item.reference)}</td><td>${escapeHtml(item.designation)}</td>
    <td class="${item.quantity <= 0 ? "low" : ""}">${Number(item.quantity).toLocaleString("fr-FR")}</td>
    <td>${Number(item.pmp).toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DA</td>
    <td>${escapeHtml(item.category)}</td><td>${escapeHtml(item.unit)}</td></tr>`).join("");
}
function fillProductLists() {
  const products = database.articles.filter(item => ["PF", "SF"].includes(item.category)).sort((a, b) => a.reference.localeCompare(b.reference));
  const options = products.map(item => `<option value="${escapeHtml(item.reference)}">${escapeHtml(item.reference)} - ${escapeHtml(item.designation)}</option>`).join("");
  document.getElementById("bomProduct").innerHTML = options;
  document.getElementById("productionProduct").innerHTML = options;
}
function fillBom() {
  const lines = database.bom[document.getElementById("bomProduct").value] || [];
  document.getElementById("bomTable").innerHTML = lines.map(line => `<tr><td>${escapeHtml(line.reference)} - ${escapeHtml(line.designation)}</td><td>${Number(line.quantity).toLocaleString("fr-FR")}</td><td>${escapeHtml(line.unit)}</td></tr>`).join("") || '<tr><td colspan="3">Aucune nomenclature importée</td></tr>';
}
function calculateProduction() {
  const reference = document.getElementById("productionProduct").value;
  const quantity = Number(document.getElementById("productionQuantity").value);
  if (!reference || !Number.isInteger(quantity) || quantity <= 0) return alert("Saisissez une quantité entière positive.");
  const lines = database.bom[reference] || [];
  const result = lines.map(line => {
    const item = database.articles.find(article => article.reference === line.reference);
    return { ...line, required: line.quantity * quantity, remaining: item ? item.quantity - line.quantity * quantity : null };
  });
  document.getElementById("productionResult").innerHTML = `<h3>${quantity.toLocaleString("fr-FR")} unité(s) de ${escapeHtml(reference)}</h3><table><thead><tr><th>Composant</th><th>Besoin</th><th>Stock restant</th></tr></thead><tbody>${result.map(line => `<tr><td>${escapeHtml(line.reference)} - ${escapeHtml(line.designation)}</td><td>${line.required.toLocaleString("fr-FR", { maximumFractionDigits: 6 })} ${escapeHtml(line.unit)}</td><td class="${line.remaining !== null && line.remaining < 0 ? "low" : ""}">${line.remaining === null ? "Article absent" : line.remaining.toLocaleString("fr-FR", { maximumFractionDigits: 6 }) + " " + escapeHtml(line.unit)}</td></tr>`).join("")}</tbody></table>`;
}
function switchView(name) { ["articles", "bom", "production", "import"].forEach(view => { document.getElementById(view + "View").hidden = view !== name; }); }
function detectDelimiter(text) {
  const firstLine = text.split(/\r?\n/, 1)[0] || "";
  return ["\t", ";", ","].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
}
function parseDelimited(text, delimiter) {
  const rows = []; let row = []; let cell = ""; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"' && text[i + 1] === '"' && quoted) { cell += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === delimiter && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim()); if (row.some(value => value !== "")) rows.push(row); row = []; cell = "";
    } else cell += char;
  }
  row.push(cell.trim()); if (row.some(value => value !== "")) rows.push(row);
  return rows;
}
function readRows(file) {
  return file.text().then(text => {
    text = text.replace(/^\uFEFF/, "");
    return parseDelimited(text, detectDelimiter(text));
  });
}
function status(message, error = false) {
  const element = document.getElementById("importStatus");
  element.textContent = message;
  element.className = error ? "error-message" : "success-message";
}
async function importArticles() {
  const file = document.getElementById("articleCsv").files[0];
  if (!file) return status("Choisissez d’abord le fichier CSV des articles.", true);
  try {
    const rows = await readRows(file);
    const header = rows.shift().map(normalize);
    const col = (...names) => header.findIndex(name => names.includes(name));
    const indexes = {
      reference: col("reference", "ref", "code"), designation: col("designation", "desgnation"),
      quantity: col("quantite", "qte", "stock"), pmp: col("pmp"), category: col("categorie", "category"), unit: col("unite", "unit")
    };
    if (Object.values(indexes).some(index => index < 0)) throw new Error("Colonnes attendues : Référence, Désignation, Quantité, PMP, Catégorie, Unité.");
    let count = 0;
    for (const row of rows) {
      const reference = row[indexes.reference]?.trim();
      if (!reference) continue;
      const quantity = parseFrenchNumber(row[indexes.quantity]); const pmp = parseFrenchNumber(row[indexes.pmp]);
      if (!Number.isFinite(quantity) || !Number.isFinite(pmp)) throw new Error(`Quantité ou PMP invalide pour ${reference}.`);
      const article = { reference, designation: row[indexes.designation] || reference, quantity, pmp, category: (row[indexes.category] || "").toUpperCase(), unit: row[indexes.unit] || "Unité" };
      const found = database.articles.findIndex(item => item.reference === reference);
      if (found >= 0) database.articles[found] = article; else database.articles.push(article);
      count++;
    }
    saveDatabase(); fillArticles(document.getElementById("articleSearch").value); fillProductLists(); fillBom();
    status(`${count} article(s) importé(s) ou mis à jour.`);
  } catch (error) { status(`Import impossible : ${error.message}`, true); }
}
async function importBom() {
  const file = document.getElementById("bomCsv").files[0];
  if (!file) return status("Choisissez d’abord le fichier CSV des nomenclatures.", true);
  try {
    const rows = await readRows(file);
    let currentProduct = ""; let count = 0;
    for (const row of rows) {
      const product = (row[0] || "").trim();
      const component = (row[1] || "").trim();
      if (product && normalize(product).includes("produit")) continue;
      if (product) currentProduct = product;
      if (!currentProduct || !component) continue;
      const quantity = parseFrenchNumber(row[3]);
      if (!Number.isFinite(quantity)) continue;
      const unit = row[4] || "Unité";
      const article = database.articles.find(item => item.reference === component);
      const line = { reference: component, designation: row[2] || article?.designation || component, quantity, unit };
      if (!database.bom[currentProduct]) database.bom[currentProduct] = [];
      database.bom[currentProduct].push(line); count++;
    }
    if (!count) throw new Error("Aucune ligne reconnue. Format attendu : Produit;Référence composant;Désignation;Quantité;Unité.");
    saveDatabase(); fillBom(); status(`${count} ligne(s) de nomenclature importée(s).`);
  } catch (error) { status(`Import impossible : ${error.message}`, true); }
}

document.querySelectorAll("nav button").forEach(button => button.addEventListener("click", () => switchView(button.dataset.view)));
document.getElementById("articleSearch").addEventListener("input", event => fillArticles(event.target.value));
document.getElementById("bomProduct").addEventListener("change", fillBom);
document.getElementById("calculateProduction").addEventListener("click", calculateProduction);
document.getElementById("importArticlesBtn").addEventListener("click", importArticles);
document.getElementById("importBomBtn").addEventListener("click", importBom);
function updateConnectionStatus() { document.getElementById("connectionStatus").textContent = navigator.onLine ? "En ligne" : "Hors ligne"; }
window.addEventListener("online", updateConnectionStatus); window.addEventListener("offline", updateConnectionStatus);
fillArticles(); fillProductLists(); fillBom(); updateConnectionStatus();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("service-worker.js");
