const DEFAULT_RESOURCES = [
  { title: "BibleGateway", category: "Scripture", url: "https://www.biblegateway.com/", notes: "Fast search across many translations." },
  { title: "Blue Letter Bible", category: "Scripture", url: "https://www.blueletterbible.org/", notes: "Strong’s, lexicons, interlinear tools." },

  { title: "New Advent: Fathers", category: "Fathers", url: "https://www.newadvent.org/fathers/", notes: "Patristic library (English translations)." },
  { title: "CCEL Early Church Fathers", category: "Fathers", url: "https://www.ccel.org/fathers.html", notes: "Public domain patristic texts." },

  { title: "Papal Encyclicals: Councils", category: "Councils", url: "https://www.papalencyclicals.net/councils/index.htm", notes: "Council documents and collections." },

  { title: "Orthodox Study Bible (info)", category: "Apologetics", url: "https://orthodoxstudybible.com/", notes: "Background and study notes (site info)." },

  { title: "Prayers (GOARCH Chapel)", category: "Prayer", url: "https://www.goarch.org/chapel", notes: "Prayer resources and liturgical texts." },

  { title: "STEP Bible", category: "Tools", url: "https://www.stepbible.org/", notes: "Free Bible study tool with original languages." },
  { title: "Perseus Digital Library", category: "Tools", url: "https://www.perseus.tufts.edu/hopper/", notes: "Greek tools, helpful for word studies." },
];

const LS_KEY = "ltg_resources_v1";

const $ = (sel) => document.querySelector(sel);

const navToggle = $("#navToggle");
const nav = $("#nav");

navToggle?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

function loadLocalResources(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    if(!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  }catch{
    return [];
  }
}

function saveLocalResources(list){
  localStorage.setItem(LS_KEY, JSON.stringify(list));
}

function normalize(str){
  return (str || "").toLowerCase().trim();
}

function allResources(){
  const local = loadLocalResources();
  return [...DEFAULT_RESOURCES, ...local];
}

function makeItemCard(r){
  const div = document.createElement("div");
  div.className = "item";
  div.innerHTML = `
    <h4>${escapeHtml(r.title)}</h4>
    <p>${escapeHtml(r.notes || "")}</p>
    <div class="meta">
      <span class="chip">${escapeHtml(r.category)}</span>
      <a class="link" href="${escapeAttr(r.url)}" target="_blank" rel="noopener">Open</a>
    </div>
  `;
  return div;
}

function renderCategoryGrids(){
  const res = allResources();
  const byCat = (cat) => res.filter(x => x.category === cat).slice(0, 6);

  const grids = [
    ["Scripture", "#scriptureGrid"],
    ["Fathers", "#fathersGrid"],
    ["Councils", "#councilsGrid"],
    ["Apologetics", "#apologeticsGrid"],
    ["Prayer", "#prayerGrid"],
    ["Tools", "#toolsGrid"],
  ];

  for(const [cat, sel] of grids){
    const grid = $(sel);
    if(!grid) continue;
    grid.innerHTML = "";
    const items = byCat(cat);
    if(items.length === 0){
      grid.innerHTML = `<div class="item"><h4>No items yet</h4><p>Add resources using Quick Add.</p></div>`;
      continue;
    }
    items.forEach(r => grid.appendChild(makeItemCard(r)));
  }
}

function renderLibrary(){
  const tbody = $("#libraryBody");
  const q = normalize($("#searchInput")?.value);
  const filter = $("#categoryFilter")?.value || "All";
  const res = allResources();

  const filtered = res.filter(r => {
    const inCat = (filter === "All") || (r.category === filter);
    if(!inCat) return false;
    if(!q) return true;
    const hay = normalize(`${r.title} ${r.category} ${r.notes} ${r.url}`);
    return hay.includes(q);
  });

  tbody.innerHTML = "";
  filtered.forEach((r, idx) => {
    const tr = document.createElement("tr");
    const isLocal = !DEFAULT_RESOURCES.some(d => d.title === r.title && d.url === r.url && d.category === r.category);
    tr.innerHTML = `
      <td>${escapeHtml(r.title)}</td>
      <td><span class="chip">${escapeHtml(r.category)}</span></td>
      <td>${escapeHtml(r.notes || "")}</td>
      <td><a class="link" href="${escapeAttr(r.url)}" target="_blank" rel="noopener">Open</a></td>
      <td>
        ${isLocal ? `<div class="row-actions"><button class="icon-btn" data-del="${idx}">Delete</button></div>` : ""}
      </td>
    `;
    tbody.appendChild(tr);
  });

  const status = $("#statusLine");
  if(status){
    status.textContent = `${filtered.length} shown. Default resources: ${DEFAULT_RESOURCES.length}. Local resources: ${loadLocalResources().length}.`;
  }

  tbody.querySelectorAll("[data-del]").forEach(btn => {
    btn.addEventListener("click", () => {
      const indexInFiltered = Number(btn.getAttribute("data-del"));
      const item = filtered[indexInFiltered];
      if(!item) return;

      const local = loadLocalResources();
      const next = local.filter(x => !(x.title === item.title && x.url === item.url && x.category === item.category && (x.notes||"") === (item.notes||"")));
      saveLocalResources(next);
      renderAll();
    });
  });
}

function renderAll(){
  renderCategoryGrids();
  renderLibrary();
}

function isValidUrl(str){
  try{
    const u = new URL(str);
    return u.protocol === "http:" || u.protocol === "https:";
  }catch{
    return false;
  }
}

const addForm = $("#addForm");
addForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(addForm);
  const title = String(fd.get("title") || "").trim();
  const category = String(fd.get("category") || "Other").trim();
  const url = String(fd.get("url") || "").trim();
  const notes = String(fd.get("notes") || "").trim();

  if(!title || !url){
    alert("Title and link are required.");
    return;
  }
  if(!isValidUrl(url)){
    alert("Please enter a valid URL starting with http or https.");
    return;
  }

  const local = loadLocalResources();
  local.unshift({ title, category, url, notes });
  saveLocalResources(local);

  addForm.reset();
  renderAll();
});

$("#exportBtn")?.addEventListener("click", () => {
  const data = {
    exported_at: new Date().toISOString(),
    local_resources: loadLocalResources()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "lets-talk-god-export.json";
  a.click();
  URL.revokeObjectURL(a.href);
});

$("#clearLocalBtn")?.addEventListener("click", () => {
  const ok = confirm("Clear locally added resources? Default resources will remain.");
  if(!ok) return;
  localStorage.removeItem(LS_KEY);
  renderAll();
});

$("#searchInput")?.addEventListener("input", renderLibrary);
$("#categoryFilter")?.addEventListener("change", renderLibrary);

function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}
function escapeAttr(str){
  return escapeHtml(str).replaceAll("`","&#096;");
}

renderAll();
