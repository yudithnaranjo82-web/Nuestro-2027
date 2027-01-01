import { fetchMemories, MONTHS, TYPE_LABELS, formatDate, escapeHTML, imageUrl, configured, connectionMessage } from "./storage.js";

const params = new URLSearchParams(location.search);
const month = Number(params.get("month"));
const isWrapped = params.get("view") === "wrapped";
const monthView = document.querySelector("#month-view"), wrappedView = document.querySelector("#wrapped-view");
const countBy = (arr, type) => arr.filter(x => x.type === type).length;

function entryCard(item) {
  const img = item.image_path ? `<img class="memory-image" src="${escapeHTML(imageUrl(item.image_path))}" alt="${escapeHTML(item.title)}" loading="lazy">` : "";
  return `<article class="memory-card ${item.featured ? "featured-memory" : ""}">${img}<div class="memory-card-body"><div class="memory-meta"><span>${escapeHTML(TYPE_LABELS[item.type] || "Recuerdo")}</span><time>${formatDate(item.memory_date)}</time></div><h3>${escapeHTML(item.title)}</h3>${item.description ? `<p>${escapeHTML(item.description).replace(/\n/g,"<br>")}</p>` : ""}${item.location ? `<p class="memory-location">⌖ ${escapeHTML(item.location)}</p>` : ""}${item.featured ? `<span class="featured-label">✦ Destacado</span>` : ""}</div></article>`;
}
function stats(items) {
  const uniqueDays = new Set(items.filter(x => x.type === "together").map(x => x.memory_date)).size;
  return `<div class="mini-stats"><div><strong>${uniqueDays}</strong><span>Días juntos</span></div><div><strong>${countBy(items,"plan")}</strong><span>Planes</span></div><div><strong>${items.filter(x=>x.image_path).length}</strong><span>Fotos</span></div><div><strong>${items.length}</strong><span>Recuerdos</span></div></div>`;
}
function renderMonth(items) {
  const name = MONTHS[month-1], photos = items.filter(x => x.image_path).length;
  monthView.innerHTML = `<p class="eyebrow">CAPÍTULO ${String(month).padStart(2,"0")} · 2027</p><h1>${name}<em>.</em></h1><p class="month-lead">Lo que vivimos, lo que guardamos y lo que queremos recordar.</p>${stats(items)}
  <div class="month-nav">${month>1?`<a href="./mes.html?month=${month-1}">← ${MONTHS[month-2]}</a>`:"<span></span>"}<a href="./index.html#meses">Todos los meses</a>${month<12?`<a href="./mes.html?month=${month+1}">${MONTHS[month]} →</a>`:"<span></span>"}</div>
  <div class="memory-list">${items.length?items.map(entryCard).join(""):`<div class="empty-large"><span>✦</span><h2>Este capítulo aún está en blanco.</h2><p>Los recuerdos de ${name} aparecerán aquí cuando los agregues desde el panel privado.</p></div>`}</div>`;
}
function renderWrapped(items) {
  wrappedView.hidden = false; monthView.hidden = true;
  const uniqueDays = new Set(items.filter(x=>x.type==="together").map(x=>x.memory_date)).size;
  const plans=countBy(items,"plan"), photos=items.filter(x=>x.image_path).length;
  const places=[...new Set(items.map(x=>x.location).filter(Boolean))];
  const byMonth=MONTHS.map((name,i)=>({name,items:items.filter(x=>new Date(`${x.memory_date}T12:00:00`).getMonth()===i)}));
  const active=byMonth.reduce((best,m)=>m.items.length>best.items.length?m:best,{name:"",items:[]});
  const first=items[0], last=items[items.length-1], featured=items.filter(x=>x.featured);
  const metric=(v,l)=>`<div class="wrapped-metric"><strong>${v}</strong><span>${l}</span></div>`;
  wrappedView.innerHTML=`<p class="eyebrow">NUESTRO AÑO · 2027</p><h1>Wrapped<em>.</em></h1><p class="month-lead">Un año contado a través de los momentos que decidimos guardar.</p>
  <div class="wrapped-metrics">${metric(uniqueDays,"Días que nos vimos")}${metric(plans,"Planes")}${metric(photos,"Fotografías")}${metric(items.length,"Recuerdos")}</div>
  <section class="wrapped-block"><p class="eyebrow">EL MES CON MÁS HISTORIA</p><h2>${active.items.length?escapeHTML(active.name):"Aún por descubrir"}</h2><p>${active.items.length?`${active.items.length} entradas guardadas en ese mes.`:"Cuando haya recuerdos registrados, aquí aparecerá el mes más activo."}</p></section>
  <div class="wrapped-columns"><section class="wrapped-block"><p class="eyebrow">PRIMER RECUERDO</p><h3>${first?escapeHTML(first.title):"Todavía no hay recuerdos"}</h3><p>${first?formatDate(first.memory_date):"Este dato aparecerá al guardar la primera entrada."}</p></section><section class="wrapped-block"><p class="eyebrow">ÚLTIMO RECUERDO</p><h3>${last?escapeHTML(last.title):"Todavía no hay recuerdos"}</h3><p>${last?formatDate(last.memory_date):"Este dato aparecerá al guardar la primera entrada."}</p></section></div>
  <section class="wrapped-block"><p class="eyebrow">LUGARES QUE GUARDAMOS</p><div class="place-tags">${places.length?places.map(p=>`<span>${escapeHTML(p)}</span>`).join(""):"<p>Aún no se han registrado lugares.</p>"}</div></section>
  <section class="wrapped-block"><p class="eyebrow">RECUERDOS DESTACADOS</p><div class="featured-list">${featured.length?featured.map(x=>`<p>✦ ${escapeHTML(x.title)} <small>· ${formatDate(x.memory_date)}</small></p>`).join(""):"<p>Todavía no hay recuerdos destacados.</p>"}</div></section>
  <section class="wrapped-block"><p class="eyebrow">EL AÑO EN 12 MOMENTOS</p><div class="twelve-list">${byMonth.map((m,i)=>`<a href="./mes.html?month=${i+1}"><span>${String(i+1).padStart(2,"0")}</span><strong>${m.name}</strong><small>${m.items.length?`${m.items.length} ${m.items.length===1?"entrada":"entradas"}`:"Sin entradas aún"}</small></a>`).join("")}</div></section>`;
}
async function init(){
  if(!configured){const msg=connectionMessage(); monthView.innerHTML=`<div class="empty-large"><h2>Conecta tu álbum</h2><p>${escapeHTML(msg)}</p></div>`; return;}
  const {data,error}=await fetchMemories();
  if(error){monthView.innerHTML=`<div class="empty-large"><h2>No se pudieron cargar los recuerdos</h2><p>${escapeHTML(error.message)}</p></div>`;return;}
  if(isWrapped){document.title="Wrapped 2027 — Nuestro 2027";renderWrapped(data);return;}
  if(!Number.isInteger(month)||month<1||month>12){monthView.innerHTML="<h1>Mes no encontrado.</h1><a href='./index.html'>Volver a la portada</a>";return;}
  document.title=`${MONTHS[month-1]} — Nuestro 2027`;
  renderMonth(data.filter(x=>new Date(`${x.memory_date}T12:00:00`).getMonth()===month-1));
}
init();