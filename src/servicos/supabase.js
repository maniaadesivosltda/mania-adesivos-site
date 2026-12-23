// Cliente único do Supabase. Sem .env (ex.: GitHub Pages hoje), o site usa o catálogo local,
// envia pedidos só pelo WhatsApp e não tem login. A chave "anon" é pública por natureza: quem protege
// os dados são as regras (RLS) e funções em supabase/migrations.
import { createClient } from '@supabase/supabase-js'

const env = import.meta.env ?? {} // fora do Vite (testes no Node) não há import.meta.env
const url = env.VITE_SUPABASE_URL
const chave = env.VITE_SUPABASE_ANON_KEY

export const bancoConfigurado = Boolean(url && chave)

// "Manter conectado": marcado, a sessão fica no localStorage (sobrevive ao fechar o navegador);
// desmarcado, fica no sessionStorage (só nesta aba). O código do PKCE fica sempre no localStorage,
// porque o link do e-mail ou o retorno do Google podem abrir em outra aba.
const CHAVE_MANTER = 'mania-manter-conectado'
export function sessaoMantida() {
  try { return localStorage.getItem(CHAVE_MANTER) !== '0' } catch { return true }
}
export function manterConectado(manter) {
  try { localStorage.setItem(CHAVE_MANTER, manter ? '1' : '0') } catch { /* sem armazenamento: segue o padrão */ }
}
const armazenamentoDaSessao = {
  getItem: (k) => localStorage.getItem(k) ?? sessionStorage.getItem(k),
  setItem(k, v) {
    const [usar, limpar] = sessaoMantida() || k.endsWith('-code-verifier') ? [localStorage, sessionStorage] : [sessionStorage, localStorage]
    usar.setItem(k, v)
    limpar.removeItem(k)
  },
  removeItem(k) { localStorage.removeItem(k); sessionStorage.removeItem(k) },
}

/** Provedores de login ligados no Supabase (ex.: { email: true, google: false }). Endpoint público. */
export async function provedoresAtivos() {
  if (!bancoConfigurado) return {}
  const resposta = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: chave } })
  return resposta.ok ? (await resposta.json()).external ?? {} : {}
}

export const supabase = bancoConfigurado
  ? createClient(url, chave, {
      auth: {
        persistSession: true, // a sessão fica no navegador (localStorage) entre as páginas
        storageKey: 'mania-sessao',
        storage: armazenamentoDaSessao,
        flowType: 'pkce', // links de e-mail e Google voltam com ?code=, trocado pela sessão nesta aba
        detectSessionInUrl: true,
      },
    })
  : null
