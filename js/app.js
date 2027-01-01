import { fetchMemories, MONTHS, formatDate, escapeHTML, imageUrl, configured, connectionMessage } from "./storage.js";
const grid=document.querySelector("#month-grid"), gallery=document.querySelector("#gallery-grid"), cover=document.querySelector("#cover-photo");
const monthCounts=Array.from({length:12},()=>[]);
function showError(target,msg){target.innerHTML=`<p class="empty-state">${escapeHTML(msg)}</p>`;}
async function init(){
  if(!configured){showError(grid,connectionMessage());showError(gallery,"Cuando conectes Supabase, las fotografías aparecerán aquí.");return;}
  const {data,error}=await fetchMemories();
  if(error){showError(grid,`No se pudieron cargar los recuerdos: ${error.message}`);showError(gallery,"Intenta recargar la página dentro de un momento.");return;}
  data.forEach(item=>monthCounts[new Date(`${item.memory_date}T12:00:00`).getMonth()].push(item));
  renderMonths();const photos=data.filter(x=>x.image_path).slice().sort((a,b)=>b.memory_date.localeCompare(a.memory_date));
  if(photos[0])cover.innerHTML=`<img src="${escapeHTML(imageUrl(photos[0].image_path))}" alt="${escapeHTML(photos[0].title)}">`;
  renderGallery(photos.slice(0,6));
}
function renderMonths(){
  grid.innerHTML=MONTHS.map((name,i)=>{const entries=monthCounts[i],n=entries.length;return `<a class="month-card ${n?"has-memories":""}" href="./mes.html?month=${i+1}"><span class="month-number">${String(i+1).padStart(2,"0")}</span><span class="month-ornament" aria-hidden="true">${["✿","♡","✦","❀","☼","❋","✧","❀","☆","♡","✿","✦"][i]}</span><strong>${name}</strong><small>${n?`${n} ${n===1?"recuerdo":"recuerdos"}`:"Un capítulo por escribir"}</small></a>`;}).join("");
}
function renderGallery(items){if(!items.length){gallery.innerHTML=`<p class="empty-state">Aún no hay fotografías. Las imágenes que agregues desde el panel aparecerán aquí.</p>`;return;}gallery.innerHTML=items.map((item,i)=>`<a class="gallery-item polaroid polaroid-${i%3}" href="./mes.html?month=${new Date(`${item.memory_date}T12:00:00`).getMonth()+1}"><img src="${escapeHTML(imageUrl(item.image_path))}" alt="${escapeHTML(item.title)}" loading="lazy"><span>${escapeHTML(item.title)}</span><small>${formatDate(item.memory_date)}</small></a>`).join("");}
init();
