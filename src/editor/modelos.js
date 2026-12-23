// Modelos prontos do editor. Cada um monta os objetos a partir da área de corte (mm → unidades),
// então se encaixa em qualquer tamanho. Textos ficam editáveis (o cliente só troca as palavras).
import { IText, Rect, Circle, Polygon } from 'fabric'
import { SANGRIA_MM, MARGEM_SEGURANCA_MM } from './medidas.js'
import { pontosEstrela } from './formas.js'

const COR = { vermelho: '#e3111b', preto: '#1c1d20', branco: '#ffffff', amarelo: '#ffd21f', grafite: '#292a2d', creme: '#fff6e0' }

/** Geometria da área: centro, largura e altura da parte que fica depois do corte. */
function caixa(area) {
  const u = area.unidadesPorMm
  const s = SANGRIA_MM * u
  const L = area.larguraMm * u
  const A = area.alturaMm * u
  return { s, L, A, u, cx: s + L / 2, menor: Math.min(L, A), m: MARGEM_SEGURANCA_MM * u }
}

/** Texto centralizado em x, na altura relativa y (0–1), com altura de letra relativa e largura máxima relativa. */
function texto(c, conteudo, { fonte, cor, altura, y, largura = 0.86, negrito = false, nome, tamanho, x, topo }) {
  const t = new IText(conteudo, {
    fontFamily: fonte, fontWeight: negrito ? 'bold' : 'normal', fontSize: tamanho ?? c.A * altura, fill: cor,
    originX: 'center', originY: 'center', left: x ?? c.cx, top: topo ?? c.s + c.A * y, textAlign: 'center', nome,
  })
  const maximo = (c.L - 2 * c.m) * largura
  if (t.getScaledWidth() > maximo) t.scaleToWidth(maximo)
  return t
}

/** id → { nome, fontes, previa: {fundo, cor, fonte}, montar(area) → { objetos, fundo } } */
export const MODELOS = {
  promocao: {
    nome: 'Promoção', fontes: ['Anton', 'Poppins'], previa: { fundo: COR.vermelho, cor: COR.amarelo, fonte: 'Anton' },
    montar(area) {
      const c = caixa(area)
      const raio = c.menor * 0.13
      const selo = new Polygon(pontosEstrela(12, raio, raio * 0.82), {
        left: c.s + c.L - c.m - raio * 1.1, top: c.s + c.m + raio * 1.1, originX: 'center', originY: 'center', fill: COR.amarelo, nome: 'Selo',
      })
      return {
        fundo: COR.vermelho,
        objetos: [
          texto(c, 'PROMOÇÃO', { fonte: 'Anton', cor: COR.branco, altura: 0.28, y: 0.52, nome: 'Título' }),
          texto(c, 'até 50% OFF', { fonte: 'Poppins', cor: COR.amarelo, altura: 0.12, y: 0.77, negrito: true, nome: 'Oferta' }),
          selo,
          texto(c, '%', { fonte: 'Anton', cor: COR.vermelho, tamanho: raio * 0.9, x: selo.left, topo: selo.top, nome: 'Símbolo' }),
        ],
      }
    },
  },
  rotulo: {
    nome: 'Rótulo de produto', fontes: ['Pacifico', 'Poppins'], previa: { fundo: COR.creme, cor: COR.grafite, fonte: 'Pacifico' },
    montar(area) {
      const c = caixa(area)
      const borda = c.m * 1.6
      return {
        fundo: COR.creme,
        objetos: [
          new Rect({
            left: c.s + borda, top: c.s + borda, width: c.L - 2 * borda, height: c.A - 2 * borda, rx: c.menor * 0.05, ry: c.menor * 0.05,
            fill: 'transparent', stroke: COR.vermelho, strokeWidth: c.u * 0.8, strokeUniform: true, nome: 'Moldura',
          }),
          texto(c, 'Doce de Leite', { fonte: 'Pacifico', cor: COR.grafite, altura: 0.2, y: 0.38, largura: 0.75, nome: 'Nome do produto' }),
          texto(c, 'CASEIRO • 300 g', { fonte: 'Poppins', cor: COR.vermelho, altura: 0.08, y: 0.6, negrito: true, nome: 'Detalhe' }),
          texto(c, '@seuinstagram', { fonte: 'Poppins', cor: COR.grafite, altura: 0.065, y: 0.76, nome: 'Contato' }),
        ],
      }
    },
  },
  aviso: {
    nome: 'Placa de aviso', fontes: ['Archivo Black', 'Poppins'], previa: { fundo: COR.amarelo, cor: COR.preto, fonte: 'Archivo Black' },
    montar(area) {
      const c = caixa(area)
      const faixa = c.A * 0.26
      return {
        fundo: COR.amarelo,
        objetos: [
          new Rect({ left: 0, top: 0, width: c.L + 2 * c.s, height: c.s + faixa, fill: COR.preto, nome: 'Faixa' }),
          texto(c, 'ATENÇÃO', { fonte: 'Archivo Black', cor: COR.amarelo, altura: 0.16, y: faixa / 2 / c.A + 0.02, nome: 'Título' }),
          texto(c, 'ÁREA RESTRITA', { fonte: 'Archivo Black', cor: COR.preto, altura: 0.17, y: 0.55, nome: 'Aviso' }),
          texto(c, 'Proibida a entrada de pessoas não autorizadas', { fonte: 'Poppins', cor: COR.preto, altura: 0.06, y: 0.78, largura: 0.8, nome: 'Detalhe' }),
        ],
      }
    },
  },
  marca: {
    nome: 'Logo com nome', fontes: ['Bebas Neue', 'Poppins'], previa: { fundo: COR.branco, cor: COR.vermelho, fonte: 'Bebas Neue' },
    montar(area) {
      const c = caixa(area)
      const raio = c.menor * 0.22
      const cy = c.s + c.A * 0.36
      return {
        fundo: COR.branco,
        objetos: [
          new Circle({ left: c.cx, top: cy, radius: raio, originX: 'center', originY: 'center', fill: COR.vermelho, nome: 'Círculo' }),
          texto(c, 'M', { fonte: 'Bebas Neue', cor: COR.branco, tamanho: raio * 1.3, topo: cy, nome: 'Inicial' }),
          texto(c, 'SUA MARCA', { fonte: 'Bebas Neue', cor: COR.grafite, altura: 0.16, y: 0.74, nome: 'Nome' }),
          texto(c, 'slogan ou ramo', { fonte: 'Poppins', cor: COR.vermelho, altura: 0.06, y: 0.87, nome: 'Slogan' }),
        ],
      }
    },
  },
  contato: {
    nome: 'Contato / WhatsApp', fontes: ['Kanit'], previa: { fundo: COR.preto, cor: COR.branco, fonte: 'Kanit' },
    montar(area) {
      const c = caixa(area)
      return {
        fundo: COR.preto,
        objetos: [
          texto(c, 'SUA EMPRESA', { fonte: 'Kanit', cor: COR.branco, altura: 0.17, y: 0.3, negrito: true, nome: 'Nome' }),
          new Rect({ left: c.cx, top: c.s + c.A * 0.46, width: c.L * 0.18, height: c.A * 0.018, originX: 'center', originY: 'center', fill: COR.vermelho, nome: 'Traço' }),
          texto(c, '(31) 90000-0000', { fonte: 'Kanit', cor: COR.branco, altura: 0.12, y: 0.62, nome: 'Telefone' }),
          texto(c, '@suaempresa', { fonte: 'Kanit', cor: COR.vermelho, altura: 0.08, y: 0.78, nome: 'Instagram' }),
        ],
      }
    },
  },
}
