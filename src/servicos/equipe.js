// Equipe da Mania, serviços com responsável e depoimentos.
// Com banco, lê do Supabase; sem banco, usa src/dados/equipe.js (e o modo demonstração, quando ativo).
// Quem pode aprovar depoimentos e mudar o encaminhamento é o banco que decide (funções do SQL).
import * as local from '../dados/equipe.js'
import { supabase, bancoConfigurado } from './supabase.js'
import * as demo from './demo.js'
import { modoDemo } from './demo.js'

export const STATUS_DEPOIMENTO = { pendente: 'Em análise', aprovado: 'Aprovado', recusado: 'Recusado' }

const deBanco = ({ funcionarios, areas }) => ({
  funcionarios,
  areas: areas.map((a) => ({
    id: a.id, nome: a.nome, grupo: a.grupo, categoria: a.categoria_id, responsavel: a.responsavel,
    icone: a.icone, ativo: a.ativo, orcamento: a.orcamento,
  })),
})
const equipeLocal = () => ({ funcionarios: local.funcionarios, areas: local.areas })

/** Funcionários ativos e serviços com responsável. Se o banco falhar, usa os dados locais. */
export async function carregarEquipe() {
  if (modoDemo) return demo.equipe()
  if (!bancoConfigurado) return equipeLocal()
  try {
    const [funcionarios, areas] = await Promise.all([
      supabase.from('funcionarios').select('id, nome, cargo, foto, apresentacao').order('ordem'),
      supabase.from('areas').select('id, nome, grupo, categoria_id, responsavel, icone, ativo, orcamento').order('ordem'),
    ])
    if (funcionarios.error || areas.error) throw funcionarios.error ?? areas.error
    return deBanco({ funcionarios: funcionarios.data, areas: areas.data })
  } catch (erro) {
    console.warn('Banco indisponível; usando a equipe local.', erro?.message)
    return equipeLocal()
  }
}

/** Serviços de cada funcionário, para o perfil (só os sob medida, que são os que o cliente reconhece). */
export const servicosDe = (areas, funcionarioId) =>
  areas.filter((a) => a.responsavel === funcionarioId && a.grupo === 'sob-medida').map((a) => a.nome)

// ---------- Depoimentos (site) ----------
export const depoimentosDisponiveis = modoDemo || bancoConfigurado

export async function depoimentosAprovados() {
  if (modoDemo) return demo.depoimentosAprovados()
  if (!bancoConfigurado) return []
  const { data, error } = await supabase.from('depoimentos')
    .select('id, nome, texto, nota, funcionario, foto, criado_em').eq('status', 'aprovado')
    .order('criado_em', { ascending: false }).limit(12)
  if (error) throw new Error('Não foi possível carregar os depoimentos.')
  return comFotos(data)
}

/** Fotos dos depoimentos ficam num bucket privado: gera links temporários (o banco só libera as aprovadas, ou todas para a equipe). */
export async function comFotos(lista) {
  const caminhos = lista.map((d) => d.foto).filter(Boolean)
  if (!caminhos.length) return lista
  const { data } = await supabase.storage.from('depoimentos').createSignedUrls(caminhos, 3600)
  const urls = new Map((data ?? []).filter((u) => u.signedUrl).map((u) => [u.path, u.signedUrl]))
  return lista.map((d) => ({ ...d, fotoUrl: urls.get(d.foto) ?? null }))
}

/** Envia a foto (já reduzida, JPEG) e devolve o caminho para o depoimento. */
async function enviarFoto(blob) {
  const caminho = `entrada/${crypto.randomUUID()}/foto.jpg`
  const { error } = await supabase.storage.from('depoimentos').upload(caminho, blob, { contentType: 'image/jpeg' })
  if (error) throw new Error('Não foi possível enviar a foto. Tente sem foto ou com outra imagem.')
  return caminho
}

const MENSAGENS_DEPOIMENTO = /^(Foto inválida|Informe seu nome|Escreva entre 10 e 500 caracteres|Escolha uma nota de 1 a 5|Recebemos muitos depoimentos agora\. Tente de novo mais tarde\.)$/

/** Envia para análise. dados: { nome, texto, nota }; foto: Blob JPEG opcional (ver utils/imagem.js). */
export async function enviarDepoimento(dados, foto = null) {
  if (modoDemo) return demo.enviarDepoimento(dados, foto)
  if (!bancoConfigurado) throw new Error('Depoimentos disponíveis em breve.')
  const caminho = foto ? await enviarFoto(foto) : null
  const { error } = await supabase.rpc('enviar_depoimento', { dados: { ...dados, foto: caminho } })
  if (error) throw new Error(MENSAGENS_DEPOIMENTO.test(error.message) ? error.message : 'Não foi possível enviar agora. Tente de novo.')
}
