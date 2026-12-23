// Formas prontas do editor. Cada fábrica recebe o lado menor da área (unidades da tela) e devolve um objeto Fabric.
import { Rect, Circle, Ellipse, Triangle, Polygon, Line, Path } from 'fabric'

const COR = '#e3111b'
const CENTRO = { originX: 'center', originY: 'center' }

/** Pontos de uma estrela (pontas) ou polígono regular (lados), centrados em 0,0. */
export function pontosEstrela(pontas, raioExterno, raioInterno) {
  const total = pontas * 2
  return Array.from({ length: total }, (_, i) => {
    const r = i % 2 === 0 ? raioExterno : raioInterno
    const a = (Math.PI * i) / pontas - Math.PI / 2
    return { x: Math.round(Math.cos(a) * r * 100) / 100, y: Math.round(Math.sin(a) * r * 100) / 100 }
  })
}
export function pontosPoligono(lados, raio) {
  return Array.from({ length: lados }, (_, i) => {
    const a = (2 * Math.PI * i) / lados - Math.PI / 2
    return { x: Math.round(Math.cos(a) * raio * 100) / 100, y: Math.round(Math.sin(a) * raio * 100) / 100 }
  })
}

/** id → { nome, icone (sprite), avancado?, criar(base) } */
export const FORMAS = {
  retangulo: { nome: 'Retângulo', icone: 'square', criar: (b) => new Rect({ width: b * 0.4, height: b * 0.25, fill: COR, ...CENTRO, nome: 'Retângulo' }) },
  arredondado: { nome: 'Retângulo arredondado', icone: 'square', criar: (b) => new Rect({ width: b * 0.4, height: b * 0.25, rx: b * 0.04, ry: b * 0.04, fill: COR, ...CENTRO, nome: 'Retângulo arredondado' }) },
  circulo: { nome: 'Círculo', icone: 'circle', criar: (b) => new Circle({ radius: b * 0.15, fill: '#292a2d', ...CENTRO, nome: 'Círculo' }) },
  elipse: { nome: 'Elipse', icone: 'circle', criar: (b) => new Ellipse({ rx: b * 0.2, ry: b * 0.12, fill: '#292a2d', ...CENTRO, nome: 'Elipse' }) },
  triangulo: { nome: 'Triângulo', icone: 'triangle', criar: (b) => new Triangle({ width: b * 0.3, height: b * 0.26, fill: COR, ...CENTRO, nome: 'Triângulo' }) },
  estrela: { nome: 'Estrela', icone: 'star', criar: (b) => new Polygon(pontosEstrela(5, b * 0.16, b * 0.07), { fill: '#f4b400', ...CENTRO, nome: 'Estrela' }) },
  poligono: { nome: 'Hexágono', icone: 'hexagon', criar: (b) => new Polygon(pontosPoligono(6, b * 0.15), { fill: '#2a7de1', ...CENTRO, nome: 'Hexágono' }) },
  linha: { nome: 'Linha', icone: 'minus', criar: (b) => new Line([0, 0, b * 0.4, 0], { stroke: '#292a2d', strokeWidth: Math.max(2, b * 0.008), ...CENTRO, nome: 'Linha' }) },
  seta: {
    nome: 'Seta', icone: 'arrow-right',
    criar: (b) => new Path('M 0 35 L 60 35 L 60 10 L 100 50 L 60 90 L 60 65 L 0 65 Z', { fill: COR, ...CENTRO, nome: 'Seta', scaleX: b * 0.004, scaleY: b * 0.004 }),
  },
  balao: {
    nome: 'Balão de fala', icone: 'message-circle',
    criar: (b) => new Path('M 10 0 H 90 Q 100 0 100 10 V 60 Q 100 70 90 70 H 40 L 20 92 L 24 70 H 10 Q 0 70 0 60 V 10 Q 0 0 10 0 Z', { fill: '#ffffff', stroke: '#292a2d', strokeWidth: 3, ...CENTRO, nome: 'Balão', scaleX: b * 0.004, scaleY: b * 0.004 }),
  },
  coracao: {
    nome: 'Coração', icone: 'heart',
    criar: (b) => new Path('M 50 90 C 20 65 0 50 0 27 C 0 10 13 0 27 0 C 38 0 46 6 50 15 C 54 6 62 0 73 0 C 87 0 100 10 100 27 C 100 50 80 65 50 90 Z', { fill: COR, ...CENTRO, nome: 'Coração', scaleX: b * 0.0035, scaleY: b * 0.0035 }),
  },
}
