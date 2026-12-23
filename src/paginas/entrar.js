// Página /entrar/: login e cadastro de clientes (e-mail, CPF ou Google).
// Telas: entrar · cadastro · esqueci · verificar (confirme o e-mail) · nova-senha (link do e-mail)
//        completar (primeiro acesso pelo Google) · pronto · indisponivel
// O roteamento depois do login fica em um lugar só: o ouvinte de aoMudarSessao.
import '@fontsource-variable/inter'
import '@fontsource-variable/saira/wght-italic.css'
import '../estilos/tokens.css'
import '../estilos/base.css'
import '../estilos/dialogos.css'
import '../estilos/acesso.css'
import '../componentes/pagina-pronta.js'

import { porId, escaparHtml } from '../utils/html.js'
import { inserirIcones, icone } from '../componentes/icones.js'
import { mostrarAviso } from '../componentes/aviso.js'
import { campo, barraForcaSenha, prepararFormulario, validar, erroGeral, ocupado } from '../componentes/formulario.js'
import { ligarJanelaTermos } from '../componentes/janela-termos.js'
import {
  loginDisponivel, manterConectado, sessaoMantida, entrarComEmail, entrarComCpf, entrarComGoogle, cadastrar, cpfEmUso,
  reenviarConfirmacao, confirmarCodigo, usarSessaoDoConvite, pedirNovaSenha, trocarSenha, sair, aoMudarSessao, cadastroCompleto,
} from '../servicos/autenticacao.js'
import {
  LIMITE_TENTATIVAS, REENVIO_SEGUNDOS, TAMANHO_CODIGO, limparCodigo, codigoCompleto, segundosParaReenviar, tentativasRestantes,
  lerVerificacao, salvarVerificacao, esquecerVerificacao,
} from '../servicos/verificacao.js'
import { meuPerfil, atualizarPerfil } from '../servicos/conta.js'
import {
  apenasDigitos, cpfValido, emailValido, senhaValida, nomeCompleto, telefoneParaBanco,
  formatarCpf, formatarTelefone, caminhoDeVolta,
} from '../servicos/validacao.js'

const BASE = import.meta.env.BASE_URL
const parametros = new URLSearchParams(location.search)
const voltar = caminhoDeVolta(parametros.get('voltar'), { origem: location.origin, base: BASE })
const enderecoDestaPagina = `${location.origin}${BASE}entrar/?voltar=${encodeURIComponent(voltar)}`
const cartao = porId('acesso')
let aba = parametros.get('modo') === 'cadastro' ? 'cadastro' : 'entrar'
let telaAtual = ''
// Convite da equipe (?convite=1): depois de abrir o link do e-mail, a pessoa cria a senha e vai para o painel.
const convite = parametros.has('convite')

const primeiroNome = (nome = '') => nome.trim().split(/\s+/)[0] || ''
const irParaVoltar = () => location.replace(voltar)
// Visitante volta para onde estava, menos para a área logada (que mandaria de novo para cá).
const destinoVisitante = ['conta', 'admin'].some((p) => voltar.startsWith(`${BASE}${p}`)) ? BASE : voltar
const linkVisitante = () => `<a class="link-visitante" href="${destinoVisitante}">Continuar como visitante${icone('chevron-right', 'icone icone-p')}</a>`

const botaoGoogle = (texto) =>
  `<button type="button" class="btn btn-claro btn-largo botao-google" id="google">${icone('google-cor')}<span>${texto}</span></button>`
const divisor = (texto) => `<div class="divisor"><span>${texto}</span></div>`

function desenhar(tela, html) {
  telaAtual = tela
  cartao.innerHTML = html
  cartao.querySelector('form') && prepararFormulario(cartao.querySelector('form'))
  cartao.querySelector('h1')?.focus?.()
}

function ligarGoogle() {
  cartao.querySelector('#google')?.addEventListener('click', async (e) => {
    try {
      const manter = cartao.querySelector('[name=manter]')
      if (manter) manterConectado(manter.checked)
      await ocupado(e.currentTarget, 'Abrindo o Google…', () => entrarComGoogle(enderecoDestaPagina))
    } catch (erro) {
      mostrarAviso(erro.message)
    }
  })
}

// ---------- Abas ----------
function desenharAbas() {
  desenhar(aba, `
    <div class="abas" role="tablist" aria-label="Entrar ou criar conta">
      <button type="button" role="tab" id="aba-entrar" aria-selected="${aba === 'entrar'}">Entrar</button>
      <button type="button" role="tab" id="aba-cadastro" aria-selected="${aba === 'cadastro'}">Criar conta</button>
    </div>
    <div role="tabpanel" id="painelAba"></div>`)
  cartao.querySelector('#aba-entrar').addEventListener('click', () => trocarAba('entrar'))
  cartao.querySelector('#aba-cadastro').addEventListener('click', () => trocarAba('cadastro'))
  const painel = cartao.querySelector('#painelAba')
  aba === 'entrar' ? telaEntrar(painel) : telaCadastro(painel)
  prepararFormulario(painel.querySelector('form'))
  ligarGoogle()
}

function trocarAba(nova) {
  aba = nova
  const url = new URL(location.href)
  nova === 'cadastro' ? url.searchParams.set('modo', 'cadastro') : url.searchParams.delete('modo')
  history.replaceState(null, '', url)
  desenharAbas()
}

// ---------- Entrar ----------
function telaEntrar(painel) {
  painel.innerHTML = `
    <h1>Entre na sua conta</h1>
    ${botaoGoogle('Continuar com Google')}
    ${divisor('ou entre com e-mail ou CPF')}
    <form novalidate>
      <div class="estado-erro" role="alert"></div>
      ${campo({ nome: 'identificador', rotulo: 'E-mail ou CPF', iconeNome: 'user', mascara: 'cpf-ou-email', auto: 'username', max: 120 })}
      ${campo({ nome: 'senha', rotulo: 'Senha', tipo: 'password', iconeNome: 'lock', auto: 'current-password', max: 72,
        lateral: '<button type="button" class="link-lateral" id="esqueci">Esqueci minha senha</button>' })}
      <label class="caixa"><input type="checkbox" name="manter" ${sessaoMantida() ? 'checked' : ''}>
        <span>Manter conectado<small>Desmarque em computador compartilhado: a sessão acaba ao fechar a aba.</small></span></label>
      <button class="btn btn-largo" type="submit">Entrar</button>
    </form>
    <div class="convite">
      <div><b>Novo por aqui?</b><small>Crie sua conta em menos de um minuto.</small></div>
      <button type="button" class="btn btn-claro" id="irCadastro">Criar conta</button>
    </div>
    ${linkVisitante()}`
  const form = painel.querySelector('form')
  painel.querySelector('#irCadastro').addEventListener('click', () => trocarAba('cadastro'))
  painel.querySelector('#esqueci').addEventListener('click', () => {
    const valor = form.elements.identificador.value
    telaEsqueci(emailValido(valor) ? valor : '')
  })
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    erroGeral(form, '')
    const { identificador, senha } = form.elements
    const porCpf = /^[\d.\-\s]+$/.test(identificador.value.trim())
    const ok = validar(form, {
      identificador: (c) => porCpf
        ? (cpfValido(c.value) ? '' : 'CPF inválido. Confira os números.')
        : (emailValido(c.value) ? '' : 'Digite um e-mail ou CPF válido.'),
      senha: (c) => (c.value ? '' : 'Digite sua senha.'),
    })
    if (!ok) return
    manterConectado(form.elements.manter.checked)
    try {
      await ocupado(e.submitter, 'Entrando…', () =>
        porCpf ? entrarComCpf(identificador.value, senha.value) : entrarComEmail(identificador.value, senha.value))
    } catch (erro) {
      if (erro.codigo === 'email_not_confirmed' && !porCpf) return telaVerificar(identificador.value.trim().toLowerCase(), { acabouDeEnviar: false })
      erroGeral(form, erro.message)
    }
  })
}

// ---------- Criar conta ----------
function telaCadastro(painel) {
  painel.innerHTML = `
    <h1>Crie sua conta</h1>
    ${botaoGoogle('Criar conta com Google')}
    ${divisor('ou cadastre com e-mail')}
    <form novalidate>
      <div class="estado-erro" role="alert"></div>
      <div class="linha-2">
        ${campo({ nome: 'nome', rotulo: 'Nome completo', iconeNome: 'user', auto: 'name', max: 80 })}
        ${campo({ nome: 'email', rotulo: 'E-mail', tipo: 'email', iconeNome: 'mail', auto: 'email', max: 120 })}
        ${campo({ nome: 'cpf', rotulo: 'CPF', iconeNome: 'id-card', mascara: 'cpf', modo: 'numeric', max: 14 })}
        ${campo({ nome: 'telefone', rotulo: 'WhatsApp', tipo: 'tel', iconeNome: 'phone', mascara: 'telefone', modo: 'tel', auto: 'tel-national', max: 16 })}
      </div>
      ${campo({ nome: 'senha', rotulo: 'Crie uma senha', tipo: 'password', iconeNome: 'lock', auto: 'new-password', max: 72, dica: 'Pelo menos 8 caracteres, com letras e números.' })}
      ${barraForcaSenha()}
      ${caixaTermos()}
      <label class="caixa"><input type="checkbox" name="novidades"><span>Quero receber promoções e novidades.</span></label>
      <button class="btn btn-largo" type="submit">Criar conta</button>
    </form>
    <p class="centro texto-suave">Já tem conta? <button type="button" class="link-lateral" id="irEntrar">Entrar</button></p>
    ${linkVisitante()}`
  const form = painel.querySelector('form')
  ligarJanelaTermos(form, form.elements.termos)
  painel.querySelector('#irEntrar').addEventListener('click', () => trocarAba('entrar'))
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    erroGeral(form, '')
    const f = form.elements
    const ok = validar(form, regrasDoPerfil({
      email: (c) => (emailValido(c.value) ? '' : 'Digite um e-mail válido.'),
      senha: (c) => (senhaValida(c.value) ? '' : 'Use pelo menos 8 caracteres, com letras e números.'),
    }))
    if (!ok) return
    try {
      await ocupado(e.submitter, 'Criando conta…', async () => {
        if (await cpfEmUso(f.cpf.value)) throw new Error('Este CPF já tem conta. Entre com ele ou recupere a senha.')
        const { precisaConfirmar } = await cadastrar({
          nome: f.nome.value.trim().replace(/\s+/g, ' '), email: f.email.value, senha: f.senha.value,
          telefone: telefoneParaBanco(f.telefone.value), cpf: f.cpf.value, aceitaNovidades: f.novidades.checked,
        }, enderecoDestaPagina)
        if (precisaConfirmar) telaVerificar(f.email.value.trim().toLowerCase())
      })
    } catch (erro) {
      erroGeral(form, erro.message)
    }
  })
}

const caixaTermos = (marcado = false) => `
  <label class="caixa"><input type="checkbox" name="termos" ${marcado ? 'checked' : ''}>
    <span>Li e aceito os <a href="${BASE}privacidade/" target="_blank" rel="noopener" data-termos>Termos de uso e a Política de privacidade</a>.</span></label>
  <span class="erro-campo" data-erro="termos" role="alert"></span>`

/** Regras comuns ao cadastro e ao "completar cadastro". */
const regrasDoPerfil = (extras = {}) => ({
  nome: (c) => (nomeCompleto(c.value) ? '' : 'Digite nome e sobrenome.'),
  ...extras,
  cpf: (c) => (c.readOnly || cpfValido(c.value) ? '' : 'CPF inválido. Confira os números.'),
  telefone: (c) => (telefoneParaBanco(c.value) ? '' : 'Digite o WhatsApp com DDD.'),
  termos: (c) => (c.checked ? '' : 'Aceite os termos para continuar.'),
})

// ---------- Esqueci a senha ----------
function telaEsqueci(email = '') {
  desenhar('esqueci', `
    <button type="button" class="btn-texto voltar-tela" id="voltarTela">${icone('arrow-left', 'icone icone-p')}Voltar</button>
    <h1>Redefinir a senha</h1>
    <p class="texto-suave">Informe o e-mail da conta. Enviaremos um link para criar uma nova senha.</p>
    <form novalidate>
      <div class="estado-erro" role="alert"></div>
      ${campo({ nome: 'email', rotulo: 'E-mail', tipo: 'email', iconeNome: 'mail', valor: email, auto: 'email' })}
      <button class="btn btn-largo" type="submit">Enviar link</button>
    </form>`)
  cartao.querySelector('#voltarTela').addEventListener('click', () => trocarAba('entrar'))
  const form = cartao.querySelector('form')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (!validar(form, { email: (c) => (emailValido(c.value) ? '' : 'Digite um e-mail válido.') })) return
    try {
      await ocupado(e.submitter, 'Enviando…', () => pedirNovaSenha(form.elements.email.value, enderecoDestaPagina))
      telaMensagem({ titulo: 'Confira seu e-mail', texto: 'Se houver uma conta com esse e-mail, o link para redefinir a senha chega em instantes.' })
    } catch (erro) {
      erroGeral(form, erro.message)
    }
  })
}

// ---------- Confirme o e-mail (código de 6 dígitos) ----------
// Reenvio liberado a cada 30 s e no máximo 5 tentativas por código; depois, só com um código novo.
// O estado fica na aba (sessionStorage), então recarregar a página não zera a contagem.
let relogioReenvio = null
function telaVerificar(email, { acabouDeEnviar = true } = {}) {
  const estado = lerVerificacao(email)
  if (acabouDeEnviar) Object.assign(estado, { enviadoEm: Date.now(), erros: 0 })
  salvarVerificacao(email, estado)

  desenhar('verificar', `
    <div class="icone-sucesso">${icone('mail')}</div>
    <h1 class="centro">Confirme seu e-mail</h1>
    <p class="centro texto-suave">Enviamos um código de ${TAMANHO_CODIGO} dígitos para <b>${escaparHtml(email)}</b>. Digite abaixo para ativar a conta.</p>
    <form novalidate class="form-codigo">
      <div class="estado-erro" role="alert"></div>
      <div class="campo campo-codigo" data-campo="codigo">
        <label class="campo-rotulo" for="campoCodigo">Código de confirmação</label>
        <input id="campoCodigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="${TAMANHO_CODIGO}"
          placeholder="${'0'.repeat(TAMANHO_CODIGO)}" aria-describedby="restamCodigo">
        <span class="erro-campo" data-erro="codigo" role="alert"></span>
      </div>
      <p class="texto-pequeno texto-suave centro" id="restamCodigo" aria-live="polite"></p>
      <button class="btn btn-largo" type="submit">Confirmar e-mail</button>
    </form>
    <button type="button" class="btn btn-claro btn-largo" id="reenviar"></button>
    <p class="texto-pequeno texto-suave centro">Não chegou? Veja também o spam e as promoções.</p>
    <button type="button" class="btn-texto centro bloco" id="voltarTela">Voltar para o login</button>`)

  const form = cartao.querySelector('form')
  const entrada = form.elements.codigo
  const confirmar = form.querySelector('[type="submit"]')
  const reenviar = cartao.querySelector('#reenviar')
  const restam = cartao.querySelector('#restamCodigo')

  function atualizar() {
    const sobra = tentativasRestantes(estado.erros)
    const bloqueado = sobra === 0
    entrada.disabled = bloqueado
    confirmar.disabled = bloqueado
    restam.textContent = bloqueado
      ? `Você errou ${LIMITE_TENTATIVAS} vezes. Peça um código novo para tentar de novo.`
      : estado.erros ? `Restam ${sobra} ${sobra === 1 ? 'tentativa' : 'tentativas'} com este código.` : ''
    restam.classList.toggle('texto-erro', bloqueado)
    const espera = segundosParaReenviar(estado.enviadoEm)
    reenviar.disabled = espera > 0
    reenviar.innerHTML = espera > 0
      ? `${icone('clock', 'icone icone-p')}Reenviar código em ${espera}s`
      : `${icone('mail', 'icone icone-p')}Reenviar código`
  }
  clearInterval(relogioReenvio)
  relogioReenvio = setInterval(() => (telaAtual === 'verificar' ? atualizar() : clearInterval(relogioReenvio)), 1000)
  atualizar()
  entrada.focus()

  entrada.addEventListener('input', () => {
    entrada.value = limparCodigo(entrada.value)
    if (codigoCompleto(entrada.value)) form.requestSubmit() // colou ou digitou os 6: confirma sozinho
  })
  cartao.querySelector('#voltarTela').addEventListener('click', () => trocarAba('entrar'))

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (confirmar.disabled) return
    if (!validar(form, { codigo: (c) => (codigoCompleto(c.value) ? '' : `Digite os ${TAMANHO_CODIGO} números do e-mail.`) })) return
    try {
      await ocupado(confirmar, 'Confirmando…', () => confirmarCodigo(email, limparCodigo(entrada.value)))
      esquecerVerificacao(email)
      clearInterval(relogioReenvio)
      mostrarAviso('E-mail confirmado!')
      // A sessão nova dispara aoMudarSessao, que leva a pessoa adiante.
    } catch (erro) {
      if (erro.codigo === 'otp_expired') {
        estado.erros += 1
        salvarVerificacao(email, estado)
        entrada.value = ''
      }
      erroGeral(form, erro.message)
      atualizar()
      if (!entrada.disabled) entrada.focus()
    }
  })

  reenviar.addEventListener('click', async () => {
    if (segundosParaReenviar(estado.enviadoEm) > 0) return
    try {
      await ocupado(reenviar, 'Enviando…', () => reenviarConfirmacao(email, enderecoDestaPagina))
      Object.assign(estado, { enviadoEm: Date.now(), erros: 0 }) // código novo: tentativas de novo
      mostrarAviso('Código novo enviado')
    } catch (erro) {
      // O banco também segura o reenvio: acerta a contagem com o que ele informar.
      if (erro.segundos) estado.enviadoEm = Date.now() - (REENVIO_SEGUNDOS - erro.segundos) * 1000
      mostrarAviso(erro.message)
    }
    salvarVerificacao(email, estado)
    erroGeral(form, '')
    atualizar()
  })
}

function telaMensagem({ titulo, texto, iconeNome = 'check' }) {
  desenhar('mensagem', `
    <div class="icone-sucesso">${icone(iconeNome)}</div>
    <h1 class="centro">${escaparHtml(titulo)}</h1>
    <p class="centro texto-suave">${escaparHtml(texto)}</p>
    <button type="button" class="btn btn-claro btn-largo" id="voltarTela">Voltar para o login</button>`)
  cartao.querySelector('#voltarTela').addEventListener('click', () => trocarAba('entrar'))
}

// ---------- Nova senha (link do e-mail) ----------
function telaNovaSenha() {
  desenhar('nova-senha', `
    ${convite ? `<span class="risco">Equipe Mania Adesivos</span>
    <h1>Crie sua senha</h1>
    <p class="texto-suave">Bem-vindo à equipe! Escolha a senha que você vai usar para entrar no painel.</p>` : '<h1>Crie uma nova senha</h1>'}
    <form novalidate>
      <div class="estado-erro" role="alert"></div>
      ${campo({ nome: 'senha', rotulo: 'Nova senha', tipo: 'password', iconeNome: 'lock', auto: 'new-password', max: 72, dica: 'Pelo menos 8 caracteres, com letras e números.' })}
      ${barraForcaSenha()}
      ${campo({ nome: 'confirmacao', rotulo: 'Repita a nova senha', tipo: 'password', iconeNome: 'lock', auto: 'new-password', max: 72 })}
      <button class="btn btn-largo" type="submit">Salvar nova senha</button>
    </form>`)
  const form = cartao.querySelector('form')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const ok = validar(form, {
      senha: (c) => (senhaValida(c.value) ? '' : 'Use pelo menos 8 caracteres, com letras e números.'),
      confirmacao: (c) => (c.value === form.elements.senha.value ? '' : 'As senhas não são iguais.'),
    })
    if (!ok) return
    try {
      await ocupado(e.submitter, 'Salvando…', () => trocarSenha(form.elements.senha.value))
      mostrarAviso(convite ? 'Senha criada. Bem-vindo ao painel!' : 'Senha alterada')
      if (convite) return irParaVoltar() // equipe vai direto para o painel (o cadastro de cliente não se aplica)
      await seguir(await meuPerfil(), true)
    } catch (erro) {
      erroGeral(form, erro.message)
    }
  })
}

// ---------- Completar cadastro (primeiro acesso pelo Google) ----------
function telaCompletar(perfil) {
  desenhar('completar', `
    <span class="risco">Último passo</span>
    <h1>Complete seu cadastro</h1>
    <p class="texto-suave">Com esses dados combinamos o pedido pelo WhatsApp e emitimos a nota.</p>
    <p class="conectado">${icone('user', 'icone icone-p')}<span>${escaparHtml(perfil.email)}</span></p>
    <form novalidate>
      <div class="estado-erro" role="alert"></div>
      ${campo({ nome: 'nome', rotulo: 'Nome completo', iconeNome: 'user', valor: perfil.nome, auto: 'name', max: 80 })}
      <div class="linha-2">
        ${campo({ nome: 'cpf', rotulo: 'CPF', iconeNome: 'id-card', valor: formatarCpf(perfil.cpf ?? ''), mascara: 'cpf', modo: 'numeric', max: 14, extra: perfil.cpf ? 'readonly' : '' })}
        ${campo({ nome: 'telefone', rotulo: 'WhatsApp', tipo: 'tel', iconeNome: 'phone', valor: formatarTelefone(perfil.telefone), mascara: 'telefone', modo: 'tel', max: 16 })}
      </div>
      ${caixaTermos(Boolean(perfil.termos_aceitos_em))}
      <label class="caixa"><input type="checkbox" name="novidades" ${perfil.aceita_novidades ? 'checked' : ''}><span>Quero receber promoções e novidades.</span></label>
      <button class="btn btn-largo" type="submit">Concluir cadastro</button>
    </form>
    <button type="button" class="btn-texto centro bloco" id="outraConta">Usar outra conta</button>`)
  const form = cartao.querySelector('form')
  ligarJanelaTermos(form, form.elements.termos)
  cartao.querySelector('#outraConta').addEventListener('click', () => sair())
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    erroGeral(form, '')
    if (!validar(form, regrasDoPerfil())) return
    const f = form.elements
    try {
      const salvo = await ocupado(e.submitter, 'Salvando…', () => atualizarPerfil({
        nome: f.nome.value.trim().replace(/\s+/g, ' '),
        ...(perfil.cpf ? {} : { cpf: apenasDigitos(f.cpf.value) }),
        telefone: telefoneParaBanco(f.telefone.value),
        termos_aceitos_em: perfil.termos_aceitos_em || new Date().toISOString(),
        aceita_novidades: f.novidades.checked,
      }))
      mostrarAviso('Cadastro concluído!')
      await seguir(salvo, true)
    } catch (erro) {
      erroGeral(form, erro.message)
    }
  })
}

function telaPronto(perfil) {
  desenhar('pronto', `
    <div class="icone-sucesso">${icone('check')}</div>
    <h1 class="centro">Olá, ${escaparHtml(primeiroNome(perfil.nome) || 'tudo certo')}!</h1>
    <p class="centro texto-suave">Você está conectado como <b>${escaparHtml(perfil.email)}</b>.</p>
    <a class="btn btn-largo" href="${BASE}conta/">Ir para minha conta</a>
    <a class="btn btn-claro btn-largo" href="${escaparHtml(voltar)}" style="margin-top:8px">Continuar na loja</a>
    <button type="button" class="btn-texto centro bloco" id="sairConta">Sair da conta</button>`)
  cartao.querySelector('#sairConta').addEventListener('click', () => sair())
}

function telaIndisponivel() {
  desenhar('indisponivel', `
    <div class="icone-sucesso">${icone('lock')}</div>
    <h1 class="centro">Login em breve</h1>
    <p class="centro texto-suave">A área do cliente ainda não está disponível nesta versão do site. Você pode comprar normalmente e combinar tudo pelo WhatsApp.</p>
    <a class="btn btn-largo" href="${escaparHtml(voltar)}">Voltar para a loja</a>`)
}

// ---------- Roteamento ----------
/** Com sessão: conta bloqueada sai; cadastro incompleto completa; senão segue para a loja (ou mostra "pronto"). */
async function seguir(perfil, acabouDeEntrar) {
  if (!perfil) return
  if (!perfil.ativo) {
    await sair()
    telaMensagem({ titulo: 'Conta bloqueada', texto: 'Fale com a Mania pelo WhatsApp para entender o que aconteceu.', iconeNome: 'lock' })
    return
  }
  if (!cadastroCompleto(perfil)) return telaCompletar(perfil)
  if (acabouDeEntrar) return irParaVoltar()
  telaPronto(perfil)
}

function iniciar() {
  inserirIcones()
  porId('anoAtual').textContent = new Date().getFullYear()
  porId('voltarLoja').href = /\/conta\//.test(voltar) ? BASE : voltar
  if (!loginDisponivel) return telaIndisponivel()

  // Erro vindo de um link de e-mail vencido ou de login recusado pelo Google.
  const erroNoLink = parametros.get('error_description') || new URLSearchParams(location.hash.slice(1)).get('error_description')
  if (erroNoLink) mostrarAviso('O link expirou ou já foi usado. Tente de novo.')

  if (convite && location.hash.includes('access_token')) {
    usarSessaoDoConvite(location.hash)
      .then(() => history.replaceState(null, '', location.pathname + location.search)) // tira os tokens do endereço
      .catch(() => mostrarAviso('O convite expirou ou já foi usado. Peça ao administrador para reenviar.'))
  }

  aoMudarSessao(async (sessao, evento) => {
    if (evento === 'PASSWORD_RECOVERY') return telaNovaSenha()
    if (sessao && convite) return telaAtual === 'nova-senha' ? undefined : telaNovaSenha()
    // O Supabase repete SIGNED_IN ao voltar para a aba: não apagar o que a pessoa está digitando.
    if (sessao && ['nova-senha', 'completar'].includes(telaAtual)) return
    if (!sessao) {
      if (['', 'pronto', 'completar'].includes(telaAtual) || evento === 'SIGNED_OUT') desenharAbas()
      return
    }
    if (!['INITIAL_SESSION', 'SIGNED_IN'].includes(evento)) return
    try {
      await seguir(await meuPerfil(), evento === 'SIGNED_IN' && telaAtual !== 'pronto')
    } catch {
      desenharAbas()
      mostrarAviso('Não foi possível carregar sua conta. Tente de novo.')
    }
  })
}

iniciar()
