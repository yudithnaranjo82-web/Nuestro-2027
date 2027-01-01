import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY, STORAGE_BUCKET, isSupabaseConfigured } from "./config.js";

export { STORAGE_BUCKET };

export const configured = isSupabaseConfigured();
export const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
}) : null;

export const MONTHS = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
export const TYPE_LABELS = { memory: "Recuerdo", together: "Día juntos", plan: "Plan", photo: "Fotografía" };

export function monthNumber(date) {
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? 0 : d.getMonth() + 1;
}
export function formatDate(date, options = { day: "numeric", month: "long", year: "numeric" }) {
  if (!date) return "Fecha no disponible";
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? "Fecha no disponible" : new Intl.DateTimeFormat("es-ES", options).format(d);
}
export function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
export function imageUrl(path) {
  if (!path || !supabase) return "";
  return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
export async function fetchMemories() {
  if (!configured) return { data: [], error: new Error("Configura Supabase en js/config.js para cargar los recuerdos.") };
  return await supabase.from("memories").select("*").eq("year", 2027).order("memory_date", { ascending: true }).order("created_at", { ascending: true });
}
export async function uploadPhoto(file, userId) {
  if (!file) return { path: null, error: null };
  const allowed = ["image/jpeg","image/png","image/webp","image/avif"];
  if (!allowed.includes(file.type)) throw new Error("Formato no compatible. Usa JPG, PNG, WebP o AVIF.");
  if (file.size > 12 * 1024 * 1024) throw new Error("La imagen original supera 12 MB.");
  const optimized = await optimizeImage(file);
  const ext = optimized.type === "image/webp" ? "webp" : optimized.type === "image/png" ? "png" : "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, optimized, {
    contentType: optimized.type, cacheControl: "31536000", upsert: false
  });
  if (error) throw error;
  return { path, error: null };
}
async function optimizeImage(file) {
  if (!file.type.startsWith("image/")) return file;
  if (file.type === "image/avif") return file;
  const bitmap = await createImageBitmap(file);
  const max = 1800, scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d", { alpha: file.type === "image/png" });
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  const type = file.type === "image/png" ? "image/png" : "image/webp";
  const blob = await new Promise(resolve => canvas.toBlob(resolve, type, type === "image/png" ? undefined : 0.84));
  if (!blob) throw new Error("No se pudo optimizar la imagen.");
  return blob;
}
export async function removePhoto(path) {
  if (!path || !supabase) return;
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([path]);
  if (error) throw error;
}
export function connectionMessage() {
  return "La conexión con Supabase aún no está configurada. Sigue los pasos del README y completa js/config.js.";
}
