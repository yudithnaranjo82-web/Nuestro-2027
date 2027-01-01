/*
 * Configuración pública de Supabase.
 * Pega aquí la Project URL y la publishable/anon key de tu proyecto.
 * Nunca coloques una service_role key en este archivo.
 */
export const SUPABASE_URL = "https://koqrxfdgocsxshpzwfvm.supabase.co/rest/v1/";
export const SUPABASE_ANON_KEY = "sb_publishable_3ViwQTQmZRx0sG6Qz6OWHw_A1-8YhqM";
export const STORAGE_BUCKET = "memory-photos";

export function isSupabaseConfigured() {
  return SUPABASE_URL.startsWith("https://") &&
    !SUPABASE_URL.includes("https://koqrxfdgocsxshpzwfvm.supabase.co/rest/v1/") &&
    SUPABASE_ANON_KEY.length > 30 &&
    !SUPABASE_ANON_KEY.includes("sb_publishable_3ViwQTQmZRx0sG6Qz6OWHw_A1-8YhqM");
}
