// Painel → Equipe: acesso de cada funcionário (só o administrador vê).
// Convidar por e-mail, senha do administrador (para entrar na conta sem pedir a do funcionário) e remover o acesso.
// Quem confere e executa é a Edge Function equipe-acesso; aqui ficam só as telas.
import { escaparHtml as e } from '../utils/html.js'
import { icone } from '../componentes/icones.js'
import { campo, barraForcaSenha, prepararFormulario, validar, erroGeral, ocupado } from '../componentes/formulario.js'
import { emailValido, senhaValida } from '../servicos/validacao.js'
import {
  PAPEIS_CONVITE, ACOES_REGISTRO, convidarFuncionario, reenviarConvite, definirSenhaAdmin, trocarEmailFuncionario, removerAcesso,
} from '../servicos/acesso-equipe.js'
import { modoDemo } from '../servicos/demo.js'

const BASE = import.meta.env.BASE_URL
// Recado que já vem escrito no convite (o administrador pode mudar antes de enviar).
const LIMITE_RECADO = 400
const recadoPadrao = (f) => `Oi, ${f.nome}! Que bom ter você com a gente na Mania. Pelo painel você acompanha a sua fila de pedidos, conversa com os clientes e vê o que precisa da sua atenção. Qualquer dúvida, é só me chamar.`
const quando = (valor) => new Date(valor).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
// O convite volta para a tela de login, que pede a senha nova e depois abre o painel.
const retornoConvite = () => `${location.origin}${BASE}entrar/?convite=1&voltar=${encodeURIComponent(`${BASE}admin/`)}`

/** Bloco "Acesso ao painel" dentro da ficha do funcionário. */
export function htmlAcessoFicha(f, acesso, registros, nomeDe) {
  const historico = registros.filter((r) => r.funcionario_id === f.id).slice(0, 3)
  const linhas = historico.length ? `<ul class="acesso-historico">${historico.map((r) =>
    `<li>${icone('clock', 'icone icone-p')}<span><b>${e(nomeDe(r.feito_por))}</b> ${ACOES_REGISTRO[r.acao] ?? r.acao} ${e(r.email)} · ${quando(r.criado_em)}</span></li>`).join('')}</ul>` : ''

  if (!acesso?.perfil_id) {
    return `
      <section class="acesso-ficha acesso-sem">
        <header>${icone('lock', 'icone icone-p')}<b>Sem acesso ao painel</b></header>
        <p>Ligue o e-mail de ${e(f.nome)}: chega um convite para criar a senha e entrar no painel.</p>
        <button type="button" class="btn" data-acesso="convidar" data-funcionario="${e(f.id)}">${icone('mail', 'icone icone-p')}Convidar por e-mail</button>
        ${linhas}
      </section>`
  }
  const situacao = acesso.convite_aceito
    ? (acesso.ultimo_acesso ? `Último acesso em ${quando(acesso.ultimo_acesso)}` : 'Senha criada')
    : 'Convite enviado, esperando criar a senha'
  return `
    <section class="acesso-ficha">
      <header>${icone('check', 'icone icone-p')}<b>Acesso ao painel</b><span class="etiqueta">${e(PAPEIS_CONVITE[acesso.papel] ?? acesso.papel)}</span></header>
      <p class="acesso-email">${icone('mail', 'icone icone-p')}${e(acesso.email)}</p>
      <small class="${acesso.convite_aceito ? '' : 'acesso-pendente'}">${situacao}</small>
      ${acesso.papel === 'admin' ? '' : `<small class="acesso-senha-admin">${icone('key-round', 'icone icone-p')}${acesso.senha_admin_em
        ? `Senha do administrador definida em ${quando(acesso.senha_admin_em)}` : 'Sem senha do administrador'}</small>`}
      <div class="acesso-acoes">
        ${acesso.convite_aceito ? '' : `<button type="button" class="btn btn-claro" data-acesso="reenviar" data-funcionario="${e(f.id)}">Reenviar convite</button>`}
        ${acesso.papel === 'admin' ? '' : `<button type="button" class="btn btn-claro" data-acesso="senha" data-funcionario="${e(f.id)}">${icone('key-round', 'icone icone-p')}${acesso.senha_admin_em ? 'Trocar senha do admin' : 'Senha do administrador'}</button>`}
        ${acesso.papel === 'admin' ? '' : `<button type="button" class="btn btn-claro" data-acesso="email" data-funcionario="${e(f.id)}">${icone('mail', 'icone icone-p')}Trocar e-mail</button>`}
        <button type="button" class="btn-texto" data-acesso="remover" data-funcionario="${e(f.id)}">Remover acesso</button>
      </div>
      ${linhas}
    </section>`
}

const topo = (titulo, texto) => `
  <div class="dialogo-topo">
    <div><h2 id="tituloDialogoAdmin">${titulo}</h2><p>${texto}</p></div>
    <button type="button" class="btn-fechar" data-fechar aria-label="Fechar">${icone('x')}</button>
  </div>`

/** Abre a janela da ação escolhida. `aoConcluir(mensagem)` recarrega o painel e avisa. */
export function abrirAcesso(dialogo, { acao, funcionario: f, acesso, aoConcluir }) {
  if (acao === 'convidar' || acao === 'reenviar') {
    const reenvio = acao === 'reenviar'
    dialogo.innerHTML = topo(reenvio ? `Reenviar convite para ${e(f.nome)}` : `Convidar ${e(f.nome)}`,
      modoDemo ? 'Na demonstração não sai e-mail: depois do convite, use "Senha do administrador" para entrar na conta.'
        : 'A pessoa recebe "Você entrou para a equipe da Mania" e cria a própria senha.') + `
      <form class="dialogo-corpo form-acesso" novalidate>
        <div class="estado-erro" role="alert"></div>
        ${reenvio ? `<p class="conectado">${icone('mail', 'icone icone-p')}<span>${e(acesso.email)}</span></p>`
          : campo({ nome: 'email', rotulo: 'E-mail do funcionário', tipo: 'email', iconeNome: 'mail', auto: 'off', max: 254 })}
        <label class="campo">Função no painel
          <select name="papel" ${reenvio ? 'disabled' : ''}>${Object.entries(PAPEIS_CONVITE).map(([valor, nome]) =>
            `<option value="${valor}" ${valor === (acesso?.papel ?? f.papel ?? 'atendimento') ? 'selected' : ''}>${nome}</option>`).join('')}</select>
        </label>
        <p class="texto-pequeno texto-suave">Atendimento e Produção usam a fila e o chat. Administrador também aprova depoimentos e mexe nos acessos.</p>
        ${modoDemo ? '' : `<label class="campo">Recado para ${e(f.nome)} (vai no e-mail, com a foto da ficha)
          <textarea name="mensagem" maxlength="${LIMITE_RECADO}" rows="4">${e(recadoPadrao(f))}</textarea>
        </label>`}
        <button class="btn btn-largo" type="submit">${icone('mail', 'icone icone-p')}${reenvio ? 'Reenviar convite' : 'Enviar convite'}</button>
      </form>`
    const form = dialogo.querySelector('form')
    prepararFormulario(form)
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault()
      if (!reenvio && !validar(form, { email: (c) => (emailValido(c.value) ? '' : 'Digite um e-mail válido.') })) return
      try {
        await ocupado(ev.submitter, 'Enviando…', async () => {
          const { situacao } = reenvio
            ? await reenviarConvite({ funcionario: f.id, mensagem: form.elements.mensagem?.value }, retornoConvite())
            : await convidarFuncionario({ funcionario: f.id, email: form.elements.email.value, papel: form.elements.papel.value, mensagem: form.elements.mensagem?.value }, retornoConvite())
          dialogo.close()
          aoConcluir(situacao === 'ligado' ? `Conta ligada à ficha de ${f.nome}: já pode entrar no painel` : `Convite enviado para ${f.nome}`)
        })
      } catch (erro) {
        erroGeral(form, erro.message)
      }
    })
  } else if (acao === 'senha') {
    dialogo.innerHTML = topo(`Senha do administrador para ${e(f.nome)}`, `Uma segunda senha da conta ${e(acesso.email)}, só sua: entre com esse e-mail e ela, sem pedir a de ${e(f.nome)}.`) + `
      <form class="dialogo-corpo form-acesso" novalidate>
        <div class="estado-erro" role="alert"></div>
        ${campo({ nome: 'senha', rotulo: 'Nova senha', tipo: 'password', iconeNome: 'lock', auto: 'new-password', max: 72, dica: 'Pelo menos 8 caracteres, com letras e números.' })}
        ${barraForcaSenha()}
        ${campo({ nome: 'confirmacao', rotulo: 'Repita a senha', tipo: 'password', iconeNome: 'lock', auto: 'new-password', max: 72 })}
        <div class="caixa-aviso">${icone('circle-alert', 'icone icone-p')}<span>A senha de ${e(f.nome)} continua a mesma. Cada entrada com a sua fica no histórico e ${e(f.nome)} recebe um aviso no sininho.</span></div>
        <button class="btn btn-largo" type="submit">Salvar senha</button>
      </form>`
    const form = dialogo.querySelector('form')
    prepararFormulario(form)
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault()
      const ok = validar(form, {
        senha: (c) => (senhaValida(c.value) ? '' : 'Use pelo menos 8 caracteres, com letras e números.'),
        confirmacao: (c) => (c.value === form.elements.senha.value ? '' : 'As senhas não são iguais.'),
      })
      if (!ok) return
      try {
        await ocupado(ev.submitter, 'Salvando…', () => definirSenhaAdmin({ funcionario: f.id, senha: form.elements.senha.value }))
        dialogo.close()
        aoConcluir(`Senha do administrador para ${f.nome} salva`)
      } catch (erro) {
        erroGeral(form, erro.message)
      }
    })
  } else if (acao === 'email') {
    dialogo.innerHTML = topo(`Trocar o e-mail de ${e(f.nome)}`, `Hoje: ${e(acesso.email)}. A conta continua a mesma: pedidos, histórico e a senha do administrador seguem valendo.`) + `
      <form class="dialogo-corpo form-acesso" novalidate>
        <div class="estado-erro" role="alert"></div>
        ${campo({ nome: 'email', rotulo: 'E-mail novo', tipo: 'email', iconeNome: 'mail', auto: 'off', max: 254 })}
        <div class="caixa-aviso">${icone('circle-alert', 'icone icone-p')}<span>${acesso.convite_aceito
          ? `${e(f.nome)} passa a entrar com o e-mail novo e a mesma senha.`
          : `${e(f.nome)} ainda não criou a senha: o e-mail novo recebe um link para criar.`}</span></div>
        <button class="btn btn-largo" type="submit">${icone('mail', 'icone icone-p')}Trocar e-mail</button>
      </form>`
    const form = dialogo.querySelector('form')
    prepararFormulario(form)
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault()
      if (!validar(form, { email: (c) => (emailValido(c.value) ? '' : 'Digite um e-mail válido.') })) return
      try {
        await ocupado(ev.submitter, 'Trocando…', async () => {
          const { linkEnviado } = await trocarEmailFuncionario({ funcionario: f.id, email: form.elements.email.value }, retornoConvite())
          dialogo.close()
          aoConcluir(linkEnviado ? `E-mail de ${f.nome} trocado; o link para criar a senha foi enviado` : `E-mail de ${f.nome} trocado`)
        })
      } catch (erro) {
        erroGeral(form, erro.message)
      }
    })
  } else if (acao === 'remover') {
    dialogo.innerHTML = topo(`Remover o acesso de ${e(f.nome)}?`, `A conta ${e(acesso.email)} volta a ser de cliente e sai do painel. A ficha e o histórico continuam.`) + `
      <div class="dialogo-corpo">
        <div class="estado-erro oculto" role="alert"></div>
        <div class="acoes-confirmar">
          <button type="button" class="btn btn-claro" data-fechar>Cancelar</button>
          <button type="button" class="btn" id="confirmarRemocao">Remover acesso</button>
        </div>
      </div>`
    dialogo.querySelector('#confirmarRemocao').addEventListener('click', async (ev) => {
      try {
        await ocupado(ev.currentTarget, 'Removendo…', () => removerAcesso({ funcionario: f.id }))
        dialogo.close()
        aoConcluir(`Acesso de ${f.nome} removido`)
      } catch (erro) {
        const caixa = dialogo.querySelector('.estado-erro')
        caixa.textContent = erro.message
        caixa.classList.remove('oculto')
      }
    })
  }
  dialogo.showModal()
  dialogo.querySelector('input:not([disabled]), select:not([disabled])')?.focus()
}
