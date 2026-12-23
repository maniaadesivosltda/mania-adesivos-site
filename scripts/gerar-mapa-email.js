// Gera o mapa da loja para o e-mail "pedido pronto": public/img/email/mapa-loja.jpg.
// Uso (só quando a loja mudar de endereço): node scripts/gerar-mapa-email.js
//
// Mapa real do OpenStreetMap (ruas de verdade, sem chave nem custo): baixa uma vez os poucos
// pedaços (tiles) em volta de loja.coordenadas, monta com o marcador e o cartão da loja e fotografa
// com o Edge/Chrome sem janela. O crédito "© colaboradores do OpenStreetMap" é obrigatório e fica na imagem.
// Precisa do Edge ou do Chrome instalados e do ffmpeg no PATH.
import { mkdtempSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loja } from '../src/config/loja.js'

const LARGURA = 1120 // o dobro do e-mail (560 px): nítido em telas de alta densidade
const ALTURA = 520
const ZOOM = 17
const ESCALA = 2 // tiles de 256 px desenhados com 512 px
const TILE = 256
const DESTINO = fileURLToPath(new URL('../public/img/email/mapa-loja.jpg', import.meta.url))
const NAVEGADORES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
]

/** Posição em pixels do mundo (Web Mercator) no zoom dado. */
function pixel({ lat, lng }, zoom) {
  const tamanho = TILE * 2 ** zoom
  const seno = Math.sin((lat * Math.PI) / 180)
  return {
    x: ((lng + 180) / 360) * tamanho,
    y: (0.5 - Math.log((1 + seno) / (1 - seno)) / (4 * Math.PI)) * tamanho,
  }
}

const pasta = mkdtempSync(join(tmpdir(), 'mapa-email-'))
try {
  // O marcador fica um pouco abaixo e à esquerda do centro (o cartão da loja ocupa o canto de cima).
  const centro = pixel(loja.coordenadas, ZOOM)
  const marcador = { x: 520, y: 300 } // em pixels da imagem final
  const origem = { x: centro.x - marcador.x / ESCALA, y: centro.y - marcador.y / ESCALA } // canto de cima, no mundo

  const tiles = []
  for (let tx = Math.floor(origem.x / TILE); tx * TILE < origem.x + LARGURA / ESCALA; tx++) {
    for (let ty = Math.floor(origem.y / TILE); ty * TILE < origem.y + ALTURA / ESCALA; ty++) {
      const arquivo = join(pasta, `${tx}-${ty}.png`)
      const resposta = await fetch(`https://tile.openstreetmap.org/${ZOOM}/${tx}/${ty}.png`, { headers: { 'User-Agent': 'static-map-script/1.0' } })
      if (!resposta.ok) throw new Error(`tile ${tx}/${ty}: ${resposta.status}`)
      writeFileSync(arquivo, Buffer.from(await resposta.arrayBuffer()))
      tiles.push(`<img src="${pathToFileURL(arquivo)}" style="left:${(tx * TILE - origem.x) * ESCALA}px;top:${(ty * TILE - origem.y) * ESCALA}px">`)
    }
  }

  const { x, y } = marcador
  writeFileSync(join(pasta, 'mapa.html'), `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;width:${LARGURA}px;height:${ALTURA}px;overflow:hidden;font-family:'Segoe UI',Roboto,Arial,sans-serif}
    img{position:absolute;width:${TILE * ESCALA}px;height:${TILE * ESCALA}px}
    .mapa{position:absolute;inset:0;filter:saturate(.85)}
    svg{position:absolute;inset:0}
  </style></head><body>
  <div class="mapa">${tiles.join('')}</div>
  <svg width="${LARGURA}" height="${ALTURA}" xmlns="http://www.w3.org/2000/svg">
    <defs><filter id="s" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000" flood-opacity=".3"/></filter></defs>
    <ellipse cx="${x}" cy="${y + 4}" rx="20" ry="7" fill="#000" opacity=".25"/>
    <circle cx="${x}" cy="${y}" r="46" fill="#e3111b" opacity=".16"/>
    <g filter="url(#s)">
      <path d="M${x} ${y} C${x} ${y} ${x - 44} ${y - 56} ${x - 44} ${y - 88} A44 44 0 1 1 ${x + 44} ${y - 88} C${x + 44} ${y - 56} ${x} ${y} ${x} ${y}Z" fill="#e3111b" stroke="#fff" stroke-width="4"/>
      <circle cx="${x}" cy="${y - 89}" r="25" fill="#1d1d20"/>
      <text x="${x}" y="${y - 79}" text-anchor="middle" font-size="27" font-weight="900" font-style="italic" fill="#fff">M</text>
    </g>
    <g filter="url(#s)"><rect x="${x + 80}" y="${y - 200}" width="400" height="116" rx="18" fill="#fff"/></g>
    <rect x="${x + 80}" y="${y - 200}" width="8" height="116" rx="4" fill="#e3111b"/>
    <text x="${x + 110}" y="${y - 158}" font-size="28" font-weight="900" font-style="italic" fill="#1d1e21">${loja.nome}</text>
    <text x="${x + 110}" y="${y - 124}" font-size="20" fill="#5f6168">${loja.endereco.linha1}</text>
    <text x="${x + 110}" y="${y - 98}" font-size="20" fill="#5f6168">${loja.endereco.linha2}</text>
    <g filter="url(#s)"><rect x="${LARGURA - 300}" y="${ALTURA - 104}" width="270" height="60" rx="30" fill="#1d1d20"/></g>
    <circle cx="${LARGURA - 266}" cy="${ALTURA - 74}" r="14" fill="#e3111b"/>
    <path d="M${LARGURA - 272} ${ALTURA - 74} h12 m-5 -5 l5 5 l-5 5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="${LARGURA - 240}" y="${ALTURA - 66}" font-size="22" font-weight="700" fill="#fff">Abrir no mapa</text>
    <rect x="0" y="${ALTURA - 26}" width="330" height="26" fill="#fff" opacity=".85"/>
    <text x="10" y="${ALTURA - 8}" font-size="15" fill="#333">© colaboradores do OpenStreetMap</text>
  </svg></body></html>`)

  const navegador = NAVEGADORES.find(existsSync)
  if (!navegador) throw new Error('Instale o Edge ou o Chrome para gerar o mapa.')
  const foto = join(pasta, 'mapa.png')
  execFileSync(navegador, ['--headless', '--disable-gpu', '--hide-scrollbars', `--window-size=${LARGURA},${ALTURA}`,
    `--screenshot=${foto}`, pathToFileURL(join(pasta, 'mapa.html')).href], { stdio: 'ignore' })
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', foto, '-q:v', '3', DESTINO])
  console.log('gerado', DESTINO, `(${tiles.length} tiles)`)
} finally {
  rmSync(pasta, { recursive: true, force: true })
}
