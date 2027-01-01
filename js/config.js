export const SUPABASE_URL = "https://koqrxfdgocsxshpzwfvm.supabase.co";

export const SUPABASE_ANON_KEY = "sb_publishable_3ViwQTQmZRx0sG6Qz6OWHw_A1-8YhqM";

export const STORAGE_BUCKET = "memory-photos";

export function isSupabaseConfigured() {
  console.log("URL:", SUPABASE_URL);
  console.log("URL válida:", SUPABASE_URL.endsWith(".supabase.co"));
  console.log("Clave presente:", SUPABASE_ANON_KEY.length > 30);
  console.log("Clave publishable:", SUPABASE_ANON_KEY.startsWith("sb_publishable_"));

  return SUPABASE_URL.endsWith(".supabase.co") &&
    SUPABASE_ANON_KEY.length > 30 &&
    SUPABASE_ANON_KEY.startsWith("sb_publishable_");
}
