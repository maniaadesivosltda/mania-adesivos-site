// Cliente único do Supabase. Sem .env (ex.: GitHub Pages hoje), o site usa o catálogo local
// e envia pedidos só pelo WhatsApp. A chave "anon" é pública por natureza: quem protege os dados
// são as regras (RLS) e funções em supabase/migrations.
import { createClient } from '@supabase/supabase-js'

const env = import.meta.env ?? {} // fora do Vite (testes no Node) não há import.meta.env
const url = env.VITE_SUPABASE_URL
const chave = env.VITE_SUPABASE_ANON_KEY

export const bancoConfigurado = Boolean(url && chave)

export const supabase = bancoConfigurado
  ? createClient(url, chave, { auth: { persistSession: false } })
  : null
