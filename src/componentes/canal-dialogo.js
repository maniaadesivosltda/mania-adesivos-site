// "Como prefere ser atendido?": antes de finalizar o pedido ou pedir orçamento, a pessoa escolhe
// seguir pelo site (formulário) ou ir direto para o WhatsApp da loja.
import { porId } from '../utils/html.js'
import { loja } from '../config/loja.js'
import { linkWhatsApp } from '../servicos/whatsapp.js'
import { abrirDialogo } from './dialogos.js'

let acaoSite = null
export function configurarEscolhaCanal() {
  porId('canalSite').addEventListener('click', () => {
    const acao = acaoSite
    acaoSite = null
    porId('dialogoCanal').close()
    acao?.()
  })
  // O WhatsApp é um link comum (abre em outra aba sem bloqueio de pop-up); só fecha a janela.
  porId('canalWhatsapp').addEventListener('click', () => porId('dialogoCanal').close())
}

/**
 * @param {object} p
 * @param {string} p.assunto  "seu pedido" / "seu orçamento"
 * @param {() => void} p.site  abre o formulário do site
 * @param {string} p.mensagem  texto já pronto para o WhatsApp da loja
 */
export function escolherCanal({ assunto, site, mensagem }) {
  porId('assuntoCanal').textContent = assunto
  porId('canalWhatsapp').href = linkWhatsApp(loja.whatsapp, mensagem)
  acaoSite = site
  abrirDialogo('dialogoCanal')
}
