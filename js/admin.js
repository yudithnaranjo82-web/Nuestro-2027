import { supabase, configured, STORAGE_BUCKET, MONTHS, TYPE_LABELS, formatDate, escapeHTML, imageUrl, uploadPhoto, removePhoto } from "./storage.js";

const $ = s => document.querySelector(s);
const loginPanel=$("#login-panel"), dashboard=$("#dashboard"), loginForm=$("#login-form");
let currentUser=null, memories=[], editingImagePath=null;
const monthFilter=$("#month-filter");
MONTHS.forEach((m,i)=>monthFilter.add(new Option(m,String(i+1))));
function message(el,text,isError=false){el.textContent=text;el.classList.toggle("error",isError);}
function setBusy(button,busy,label){button.disabled=busy;button.textContent=busy?"Guardando…":label;}
function resetForm(){
  $("#memory-form").reset();$("#memory-id").value="";editingImagePath=null;
  $("#form-heading").textContent="Agregar un recuerdo";$("#save-button").textContent="Guardar recuerdo";
  $("#current-image").hidden=true;$("#current-image").innerHTML="";message($("#form-message"),"");
}
async function refreshSession(){
  if(!configured){
    message($("#login-message"),"Configura Supabase en js/config.js antes de iniciar sesión.",true);
    loginForm.querySelector("button[type=submit]").disabled = true;
    return;
  }
  const {data:{session}}=await supabase.auth.getSession();
  if(session){currentUser=session.user;await showDashboard();}else{loginPanel.hidden=false;dashboard.hidden=true;}
}
async function showDashboard(){
  const { data: adminRow, error: adminError } = await supabase
    .from("admin_users").select("user_id").eq("user_id", currentUser.id).maybeSingle();
  if (adminError || !adminRow) {
    await supabase.auth.signOut();
    currentUser = null;
    loginPanel.hidden = false; dashboard.hidden = true;
    message($("#login-message"), "Esta cuenta no está autorizada para administrar el álbum.", true);
    return;
  }
  loginPanel.hidden=true;dashboard.hidden=false;$("#signed-in-as").textContent=`Sesión iniciada como ${currentUser.email}`;
  await loadEntries();
}
async function loadEntries(){
  const {data,error}=await supabase.from("memories").select("*").eq("year",2027).order("memory_date",{ascending:false}).order("created_at",{ascending:false});
  if(error){$("#entries-list").innerHTML=`<p class="form-message error">${escapeHTML(error.message)}</p>`;return;}
  memories=data||[];renderEntries();
  const days=new Set(memories.filter(x=>x.type==="together").map(x=>x.memory_date)).size;
  $("#admin-stats").innerHTML=`<div><strong>${memories.length}</strong><span>Entradas</span></div><div><strong>${days}</strong><span>Días juntos</span></div><div><strong>${memories.filter(x=>x.image_path).length}</strong><span>Fotos</span></div>`;
}
function renderEntries(){
  const selected=monthFilter.value;
  const rows=memories.filter(x=>selected==="all"||String(Number(x.memory_date.slice(5,7)))===selected);
  $("#entries-list").innerHTML=rows.length?rows.map(x=>`<article class="entry-row"><div class="entry-thumb">${x.image_path?`<img src="${escapeHTML(imageUrl(x.image_path))}" alt="">`:"✦"}</div><div class="entry-info"><strong>${escapeHTML(x.title)}</strong><span>${formatDate(x.memory_date)} · ${escapeHTML(TYPE_LABELS[x.type]||"Recuerdo")}${x.location?` · ${escapeHTML(x.location)}`:""}</span></div><div class="entry-actions"><button type="button" data-edit="${x.id}" class="quiet-button">Editar</button><button type="button" data-delete="${x.id}" class="quiet-button danger-button">Borrar</button></div></article>`).join(""):"<p class='muted'>No hay entradas para este filtro.</p>";
}
loginForm.addEventListener("submit",async e=>{
  e.preventDefault();const btn=loginForm.querySelector("button");setBusy(btn,true,"Iniciar sesión");
  const {data,error}=await supabase.auth.signInWithPassword({email:$("#login-email").value.trim(),password:$("#login-password").value});
  setBusy(btn,false,"Iniciar sesión");
  if(error){message($("#login-message"),error.message,true);return;}currentUser=data.user;await showDashboard();
});
$("#logout-button").addEventListener("click",async()=>{await supabase.auth.signOut();currentUser=null;dashboard.hidden=true;loginPanel.hidden=false;loginForm.reset();});
$("#reset-form").addEventListener("click",resetForm);
monthFilter.addEventListener("change",renderEntries);
$("#entries-list").addEventListener("click",async e=>{
  const edit=e.target.closest("[data-edit]"), del=e.target.closest("[data-delete]");
  if(edit){const x=memories.find(m=>m.id===edit.dataset.edit);if(!x)return;
    $("#memory-id").value=x.id;$("#memory-date").value=x.memory_date;$("#memory-type").value=x.type;$("#memory-title").value=x.title;$("#memory-description").value=x.description||"";$("#memory-location").value=x.location||"";$("#memory-featured").checked=x.featured;editingImagePath=x.image_path;
    $("#form-heading").textContent="Editar recuerdo";$("#save-button").textContent="Guardar cambios";
    const ci=$("#current-image");ci.hidden=!x.image_path;ci.innerHTML=x.image_path?`<img src="${escapeHTML(imageUrl(x.image_path))}" alt="Fotografía actual"><span>Fotografía actual (se conserva si no eliges otra).</span>`:"";
    window.scrollTo({top:0,behavior:"smooth"});
  }
  if(del){const x=memories.find(m=>m.id===del.dataset.delete);if(!x||!confirm(`¿Borrar “${x.title}”? Esta acción no se puede deshacer.`))return;
    const {error}=await supabase.from("memories").delete().eq("id",x.id);if(error){alert(`No se pudo borrar: ${error.message}`);return;}
    if(x.image_path){try{await removePhoto(x.image_path);}catch(err){console.warn("No se pudo borrar el archivo de imagen:",err);}}
    if($("#memory-id").value===x.id)resetForm();await loadEntries();
  }
});
$("#memory-form").addEventListener("submit",async e=>{
  e.preventDefault();const btn=$("#save-button");setBusy(btn,true,"Guardar recuerdo");message($("#form-message"),"");
  let uploadedPath=null;
  try{
    const date=$("#memory-date").value;
    if(!date||!date.startsWith("2027-"))throw new Error("Selecciona una fecha de 2027.");
    const file=$("#memory-image").files[0];
    if(file){const result=await uploadPhoto(file,currentUser.id);uploadedPath=result.path;}
    const record={year:2027,memory_date:date,type:$("#memory-type").value,title:$("#memory-title").value.trim(),description:$("#memory-description").value.trim()||null,location:$("#memory-location").value.trim()||null,image_path:uploadedPath||editingImagePath||null,featured:$("#memory-featured").checked,created_by:currentUser.id};
    if(!record.title)throw new Error("Escribe un título.");
    const id=$("#memory-id").value;
    const result=id?await supabase.from("memories").update(record).eq("id",id).select().single():await supabase.from("memories").insert(record).select().single();
    if(result.error)throw result.error;
    if(uploadedPath&&editingImagePath&&uploadedPath!==editingImagePath){try{await removePhoto(editingImagePath);}catch(err){console.warn(err);}}
    resetForm();message($("#form-message"),"Recuerdo guardado correctamente.");await loadEntries();
  }catch(err){if(uploadedPath){try{await removePhoto(uploadedPath);}catch(_){}}message($("#form-message"),err.message||"Ocurrió un error al guardar.",true);}
  finally{setBusy(btn,false,$("#memory-id").value?"Guardar cambios":"Guardar recuerdo");}
});
supabase?.auth.onAuthStateChange((_event,session)=>{if(!session&&currentUser){currentUser=null;dashboard.hidden=true;loginPanel.hidden=false;}});
refreshSession();
alert("ADMIN.JS SE ESTÁ EJECUTANDO");
