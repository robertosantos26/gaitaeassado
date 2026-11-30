import { createClient } from "@supabase/supabase-js";

// Uso EXCLUSIVO no servidor (rotas /api). A chave service_role ignora o RLS.
export function supabaseServidor() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Variáveis do Supabase não configuradas.");
  return createClient(url, key, { auth: { persistSession: false } });
}
