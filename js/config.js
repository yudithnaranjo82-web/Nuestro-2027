export const SUPABASE_URL = "https://koqrxfdgocsxshpzwfvm.supabase.co";

export const SUPABASE_ANON_KEY = "sb_publishable_3ViwQTQmZRx0sG6Qz6OWHw_A1-8YhqM";

export const STORAGE_BUCKET = "memory-photos";

export function isSupabaseConfigured() {
  return SUPABASE_URL.startsWith("https://") &&
    SUPABASE_URL.endsWith(".supabase.co") &&
    SUPABASE_ANON_KEY.length > 30 &&
    !SUPABASE_ANON_KEY.includes("sb_publishable_3ViwQTQmZRx0sG6Qz6OWHw_A1-8YhqM");
}
