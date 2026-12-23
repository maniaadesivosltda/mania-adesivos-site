// Gera os e-mails da Mania (HTML com estilos inline, que é o que os programas de e-mail aceitam)
// a partir de um único layout. Uso: npm run emails  →  grava em supabase/templates/.
//
// - E-mails da conta (Supabase Auth): usam as variáveis do Supabase ({{ .ConfirmationURL }}, {{ .Token }}…)
//   e estão ligados em supabase/config.jsonc. Em produção, copiar no painel do Supabase (Authentication → Emails).
// - E-mails de pedido (pasta pedidos/): modelos prontos para o envio automático, que ainda não existe
//   (ver docs/ROADMAP.md). Variáveis no formato {{ nome }}, trocadas por quem enviar.
import { writeFileSync, mkdirSync } from 'node:fs'
import { loja } from '../src/config/loja.js'

const SITE = 'https://maniaadesivosltda.github.io/mania-adesivos-site/'
const LOGO = `${SITE}img/email/logo.png`
const VALIDADE = '1 hora' // supabase/config.jsonc → auth.email.otp_expiry (3600 s)
const COR = { vermelho: '#e3111b', vermelhoSuave: '#fdecec', grafite: '#1d1d20', texto: '#1d1e21', suave: '#5f6168', linha: '#e6e6e8', fundo: '#f2f2f3' }
const FONTE = "'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const telefone = loja.whatsapp.replace(/^55(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3')

const p = (html, estilo = '') => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${COR.suave};${estilo}">${html}</p>`

const caixa = (icone, html) => `
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px">
            <tr><td style="padding:14px 16px;background:${COR.vermelhoSuave};border-radius:10px;font-size:14px;line-height:1.5;color:${COR.texto}">
              <span style="color:${COR.vermelho};font-weight:bold">${icone}</span>&nbsp; ${html}
            </td></tr>
          </table>`

const botao = (url, texto) => `
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 24px">
            <tr><td align="center" style="border-radius:10px;background:${COR.vermelho}">
              <a href="${url}" style="display:inline-block;padding:15px 34px;font-family:${FONTE};font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:10px">${texto}</a>
            </td></tr>
          </table>`

const linkReserva = (url) => `
          <p style="margin:0 0 6px;font-size:13px;color:${COR.suave}">Se o botão não funcionar, copie e cole este link no navegador:</p>
          <p style="margin:0 0 24px;padding:10px 12px;background:${COR.fundo};border-radius:8px;font-family:Consolas,monospace;font-size:12px;line-height:1.5;color:${COR.texto};word-break:break-all"><a href="${url}" style="color:${COR.texto};text-decoration:none">${url}</a></p>`

const codigo = (valor) => `
          <p style="margin:0 0 24px;text-align:center"><span style="display:inline-block;padding:14px 26px;background:${COR.fundo};border:2px dashed ${COR.vermelho};border-radius:12px;font-family:Consolas,monospace;font-size:32px;font-weight:bold;letter-spacing:8px;color:${COR.texto}">${valor}</span></p>`

const aviso = (html) => `
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px">
            <tr><td style="padding:12px 14px;border-left:3px solid #9a5b00;background:#fff7e6;border-radius:0 8px 8px 0;font-size:13px;line-height:1.5;color:#5c3b00">${html}</td></tr>
          </table>`

/** Linha de detalhe (pedido): rótulo à esquerda, valor à direita. */
const detalhe = (rotulo, valor) => `
            <tr><td style="padding:8px 0;border-bottom:1px solid ${COR.linha};font-size:14px;color:${COR.suave}">${rotulo}</td>
                <td align="right" style="padding:8px 0;border-bottom:1px solid ${COR.linha};font-size:14px;font-weight:bold;color:${COR.texto}">${valor}</td></tr>`
const tabela = (linhas) => `
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px">${linhas.join('')}
          </table>`

function layout({ titulo, previa, rotulo, corpo, motivo = 'Você recebeu este e-mail porque tem uma conta na Mania Adesivos.' }) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light only">
  <title>${titulo} | Mania Adesivos</title>
</head>
<body style="margin:0;padding:0;background:${COR.fundo};font-family:${FONTE};color:${COR.texto}">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">${previa}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COR.fundo};padding:28px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 18px rgba(0,0,0,.06)">
        <tr><td style="height:6px;background:${COR.vermelho};line-height:6px;font-size:0">&nbsp;</td></tr>
        <tr><td align="center" style="padding:22px 24px;background:${COR.grafite};border-bottom:4px solid ${COR.vermelho}">
          <a href="${SITE}"><img src="${LOGO}" width="150" alt="Mania Adesivos" style="display:block;width:150px;max-width:60%;height:auto;border:0"></a>
        </td></tr>
        <tr><td style="padding:34px 32px 26px">
          <p style="margin:0 0 8px;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${COR.vermelho}">${rotulo}</p>
          <h1 style="margin:0 0 16px;font-size:26px;line-height:1.2;font-style:italic;font-weight:900;color:${COR.texto}">${titulo}</h1>
          ${corpo.trim()}
        </td></tr>
        <tr><td style="padding:22px 32px;background:#fafafa;border-top:1px solid ${COR.linha}">
          <p style="margin:0 0 6px;font-size:14px;font-weight:bold;color:${COR.texto}">Precisa de ajuda?</p>
          <p style="margin:0;font-size:13px;line-height:1.6;color:${COR.suave}">
            Fale com a gente pelo <a href="https://wa.me/${loja.whatsapp}" style="color:${COR.vermelho};font-weight:bold;text-decoration:none">WhatsApp ${telefone}</a><br>
            ${loja.endereco.linha1} · ${loja.endereco.linha2}<br>
            ${loja.horario}
          </p>
        </td></tr>
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
        <tr><td align="center" style="padding:18px 12px;font-size:12px;line-height:1.6;color:#8a8c92">
          ${motivo}<br>
          <a href="${SITE}" style="color:#8a8c92">Site</a> · <a href="https://www.instagram.com/maniaadesivos/" style="color:#8a8c92">Instagram</a> · <a href="${SITE}conta/#configuracoes" style="color:#8a8c92">Preferências de e-mail</a><br>
          © Mania Adesivos · Contagem – MG
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
`
}

const naoFoiVoce = (o) => aviso(`<b>Não foi você?</b> Pode ignorar este e-mail: ${o}. Se achar que alguém está tentando entrar na sua conta, fale com a Mania.`)

// ---------- E-mails da conta (Supabase Auth) ----------
const LINK = '{{ .ConfirmationURL }}'
const conta = {
  'confirmacao.html': {
    titulo: 'Confirme seu e-mail', rotulo: 'Bem-vindo à Mania', previa: 'Falta só um toque para ativar sua conta.',
    corpo: p('Que bom ter você por aqui! Para ativar sua conta e acompanhar seus pedidos, confirme que este e-mail é seu.')
      + caixa('⏱', `Este link vale por <b>${VALIDADE}</b>.`) + botao(LINK, 'Confirmar meu e-mail') + linkReserva(LINK)
      + naoFoiVoce('nenhuma conta será criada sem a confirmação'),
  },
  'nova-senha.html': {
    titulo: 'Criar nova senha', rotulo: 'Recuperação de acesso', previa: 'Recebemos um pedido para trocar a senha da sua conta.',
    corpo: p('Recebemos um pedido para criar uma nova senha na sua conta da Mania Adesivos. Toque no botão abaixo e escolha a nova senha.')
      + caixa('⏱', `Por segurança, o link vale por <b>${VALIDADE}</b> e só funciona uma vez.`) + botao(LINK, 'Criar nova senha') + linkReserva(LINK)
      + naoFoiVoce('sua senha atual continua a mesma'),
  },
  'troca-email.html': {
    titulo: 'Confirme o novo e-mail', rotulo: 'Alteração de e-mail', previa: 'Confirme a troca do e-mail da sua conta.',
    corpo: p('Você pediu para trocar o e-mail da sua conta:')
      + tabela([detalhe('E-mail atual', '{{ .Email }}'), detalhe('Novo e-mail', '{{ .NewEmail }}')])
      + caixa('⏱', `Confirme em até <b>${VALIDADE}</b>. A troca só vale depois da confirmação.`) + botao(LINK, 'Confirmar troca de e-mail') + linkReserva(LINK)
      + naoFoiVoce('o e-mail da conta não muda sem a confirmação'),
  },
  'link-acesso.html': {
    titulo: 'Seu link de acesso', rotulo: 'Entrar sem senha', previa: 'Use este link para entrar na sua conta.',
    corpo: p('Use o botão abaixo para entrar na sua conta da Mania Adesivos sem digitar a senha.')
      + caixa('⏱', `O link vale por <b>${VALIDADE}</b> e só funciona uma vez.`) + botao(LINK, 'Entrar na minha conta') + linkReserva(LINK)
      + naoFoiVoce('ninguém entra na conta sem este link'),
  },
  'convite.html': {
    titulo: 'Você foi convidado', rotulo: 'Convite', previa: 'A Mania Adesivos criou um acesso para você.',
    corpo: p('A equipe da Mania Adesivos criou um acesso para você no site. Aceite o convite e escolha sua senha.')
      + botao(LINK, 'Aceitar convite') + linkReserva(LINK)
      + aviso('Não esperava este convite? Pode ignorar este e-mail.'),
  },
  'codigo-confirmacao.html': {
    titulo: 'Seu código de confirmação', rotulo: 'Confirmação de segurança', previa: 'Use este código para continuar: {{ .Token }}',
    corpo: p('Para concluir uma alteração importante na sua conta, digite este código no site:')
      + codigo('{{ .Token }}') + caixa('⏱', `O código vale por <b>${VALIDADE}</b>. Nunca passe este código para ninguém, nem para a equipe da Mania.`)
      + naoFoiVoce('nada muda na conta sem o código'),
  },
  // Avisos (Supabase → notification): chegam depois que algo mudou.
  'aviso-senha-trocada.html': {
    titulo: 'Sua senha foi alterada', rotulo: 'Aviso de segurança', previa: 'A senha da sua conta acabou de ser trocada.',
    corpo: p('A senha da conta <b>{{ .Email }}</b> na Mania Adesivos acabou de ser alterada.')
      + caixa('✓', 'Se foi você, está tudo certo e não precisa fazer nada.')
      + aviso(`<b>Não foi você?</b> Crie uma nova senha agora em <a href="${SITE}entrar/" style="color:#5c3b00;font-weight:bold">Esqueci minha senha</a> e fale com a Mania pelo WhatsApp.`),
  },
  'aviso-email-trocado.html': {
    titulo: 'O e-mail da conta mudou', rotulo: 'Aviso de segurança', previa: 'O e-mail da sua conta foi alterado.',
    corpo: p('O e-mail de acesso da sua conta na Mania Adesivos foi alterado:')
      + tabela([detalhe('Antes', '{{ .OldEmail }}'), detalhe('Agora', '{{ .Email }}')])
      + aviso('<b>Não foi você?</b> Fale com a Mania pelo WhatsApp o quanto antes para recuperarmos o acesso.'),
  },
}

// ---------- E-mails de pedido (modelos para o envio automático futuro) ----------
const MOTIVO_PEDIDO = 'Você recebeu este e-mail porque fez um pedido na Mania Adesivos. Dá para desligar em Minha conta → Configurações.'
const pedidos = {
  'pedidos/pedido-recebido.html': {
    titulo: 'Recebemos seu pedido nº {{ numero }}', rotulo: 'Pedido recebido', previa: 'Seu pedido chegou e já está com a equipe.', motivo: MOTIVO_PEDIDO,
    corpo: p('Oi, {{ nome }}! Seu pedido chegou e já está com a nossa equipe. Assim que alguém assumir, você recebe as novidades aqui e no site.')
      + tabela([detalhe('Pedido', 'nº {{ numero }}'), detalhe('Itens', '{{ itens }}'), detalhe('Total', '{{ total }}'), detalhe('Recebimento', 'Retirada na loja')])
      + caixa('ℹ', 'Por enquanto, os pedidos são retirados na loja. Avisamos quando estiver pronto.')
      + botao(`${SITE}conta/#pedidos`, 'Acompanhar meu pedido'),
  },
  'pedidos/pedido-andamento.html': {
    titulo: 'Pedido nº {{ numero }}: {{ situacao }}', rotulo: 'Andamento do pedido', previa: 'Seu pedido andou: {{ situacao }}.', motivo: MOTIVO_PEDIDO,
    corpo: p('Oi, {{ nome }}! Seu pedido mudou de etapa:') + caixa('●', '<b>{{ situacao }}</b>. {{ detalhe }}')
      + p('Quem está cuidando: <b>{{ responsavel }}</b>.') + botao(`${SITE}conta/#pedidos`, 'Ver meu pedido'),
  },
  'pedidos/pedido-pronto.html': {
    titulo: 'Seu pedido nº {{ numero }} está pronto!', rotulo: 'Pronto para retirar', previa: 'Pode vir buscar na Mania Adesivos.', motivo: MOTIVO_PEDIDO,
    corpo: p('Oi, {{ nome }}! Seu pedido está pronto e esperando por você na loja.')
      + tabela([detalhe('Endereço', loja.endereco.linha1), detalhe('Horário', loja.horarioCurto)])
      + botao(loja.mapa, 'Como chegar') + p('Se preferir combinar o horário, é só chamar no WhatsApp.', 'text-align:center;font-size:13px'),
  },
  'pedidos/nova-mensagem.html': {
    titulo: '{{ autor }} respondeu sobre o pedido nº {{ numero }}', rotulo: 'Nova mensagem', previa: '{{ trecho }}',
    motivo: 'Você recebeu este e-mail porque a equipe respondeu no chat do seu pedido. Dá para desligar em Minha conta → Configurações.',
    corpo: p('Oi, {{ nome }}! Chegou uma mensagem da equipe sobre o seu pedido:')
      + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px"><tr><td style="padding:14px 16px;border-left:3px solid ${COR.vermelho};background:${COR.fundo};border-radius:0 10px 10px 0;font-size:15px;line-height:1.5;color:${COR.texto}"><b>{{ autor }}:</b> {{ trecho }}</td></tr></table>`
      + botao(`${SITE}conta/#pedidos`, 'Responder no site'),
  },
  'pedidos/promocao.html': {
    titulo: '{{ titulo }}', rotulo: 'Novidade da Mania', previa: '{{ resumo }}',
    motivo: `Você recebeu este e-mail porque aceitou receber promoções. <a href="${SITE}conta/#configuracoes" style="color:#8a8c92">Não quero mais receber</a>.`,
    corpo: p('{{ texto }}') + botao('{{ link }}', '{{ chamada }}'),
  },
}

const destino = new URL('../supabase/templates/', import.meta.url)
mkdirSync(new URL('pedidos/', destino), { recursive: true })
for (const [arquivo, email] of Object.entries({ ...conta, ...pedidos })) {
  writeFileSync(new URL(arquivo, destino), layout(email))
  console.log('gerado', arquivo)
}
