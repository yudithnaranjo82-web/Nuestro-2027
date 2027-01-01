import { fetchMemories, MONTHS, TYPE_LABELS, formatDate, escapeHTML, imageUrl, configured, connectionMessage } from "./storage.js";

const grid = document.querySelector("#month-grid");
const gallery = document.querySelector("#gallery-grid");
const monthCounts = Array.from({ length: 12 }, () => []);
function showError(target, message) { target.innerHTML = `<p class="empty-state">${escapeHTML(message)}</p>`; }

async function init() {
  if (!configured) { showError(grid, connectionMessage()); showError(gallery, "Cuando conectes Supabase, las fotografías guardadas aparecerán aquí."); return; }
  const { data, error } = await fetchMemories();
  if (error) { showError(grid, `No se pudieron cargar los recuerdos: ${error.message}`); showError(gallery, "Intenta recargar la página dentro de un momento."); return; }
  data.forEach(item => monthCounts[new Date(`${item.memory_date}T12:00:00`).getMonth()].push(item));
  renderMonths(); renderGallery(data.filter(x => x.image_path).slice().reverse().slice(0, 8));
}
function renderMonths() {
  grid.innerHTML = MONTHS.map((name, i) => {
    const entries = monthCounts[i], n = entries.length, photos = entries.filter(x => x.image_path).length;
    const featured = entries.find(x => x.image_path);
    const style = featured ? `style="--month-image:url('${escapeHTML(imageUrl(featured.image_path))}')"` : "";
    return `<a class="month-card ${n ? "has-memories" : ""}" href="./mes.html?month=${i+1}" ${style}>
      <span class="month-number">${String(i+1).padStart(2,"0")}</span><span class="month-card-bottom"><strong>${name}</strong><small>${n ? `${n} ${n===1?"recuerdo":"recuerdos"} · ${photos} ${photos===1?"foto":"fotos"}` : "Un capítulo por escribir"}</small></span><span class="month-arrow">↗</span></a>`;
  }).join("");
}
function renderGallery(items) {
  if (!items.length) { gallery.innerHTML = `<p class="empty-state">Aún no hay fotografías. Las imágenes que agregues desde el panel aparecerán aquí.</p>`; return; }
  gallery.innerHTML = items.map(item => `<a class="gallery-item" href="./mes.html?month=${new Date(`${item.memory_date}T12:00:00`).getMonth()+1}">
    <img src="${escapeHTML(imageUrl(item.image_path))}" alt="${escapeHTML(item.title)}" loading="lazy"><span class="gallery-overlay"><strong>${escapeHTML(item.title)}</strong><small>${formatDate(item.memory_date)}</small></span></a>`).join("");
}
init();