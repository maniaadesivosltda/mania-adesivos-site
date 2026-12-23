// Contorno de corte (sem DOM, testado em testes/): a partir da máscara da arte (pixels opacos),
// afasta a borda N pixels, preenche os furos e traça o contorno externo como polígonos.
// O editor transforma os polígonos em caminho magenta "CutContour" para a plotter de recorte.

/**
 * Afasta a máscara em `raio` pixels (distância chanfrada 3-4, boa aproximação da distância real).
 * @param {Uint8Array} mascara 1 = preenchido
 */
export function dilatar(mascara, largura, altura, raio) {
  if (raio <= 0) return mascara.slice()
  const INF = 1e9
  const d = new Float64Array(largura * altura)
  for (let i = 0; i < d.length; i++) d[i] = mascara[i] ? 0 : INF
  const ver = (x, y) => (x >= 0 && y >= 0 && x < largura && y < altura ? d[y * largura + x] : INF)
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const i = y * largura + x
      if (!d[i]) continue
      d[i] = Math.min(d[i], ver(x - 1, y) + 3, ver(x, y - 1) + 3, ver(x - 1, y - 1) + 4, ver(x + 1, y - 1) + 4)
    }
  }
  for (let y = altura - 1; y >= 0; y--) {
    for (let x = largura - 1; x >= 0; x--) {
      const i = y * largura + x
      if (!d[i]) continue
      d[i] = Math.min(d[i], ver(x + 1, y) + 3, ver(x, y + 1) + 3, ver(x + 1, y + 1) + 4, ver(x - 1, y + 1) + 4)
    }
  }
  const limite = raio * 3
  const saida = new Uint8Array(largura * altura)
  for (let i = 0; i < d.length; i++) saida[i] = d[i] <= limite ? 1 : 0
  return saida
}

/** Preenche os furos: tudo que não é alcançável a partir da borda vira preenchido. */
export function preencherFuros(mascara, largura, altura) {
  const fora = new Uint8Array(largura * altura)
  const pilha = []
  const empilhar = (x, y) => {
    const i = y * largura + x
    if (!mascara[i] && !fora[i]) { fora[i] = 1; pilha.push(i) }
  }
  for (let x = 0; x < largura; x++) { empilhar(x, 0); empilhar(x, altura - 1) }
  for (let y = 0; y < altura; y++) { empilhar(0, y); empilhar(largura - 1, y) }
  while (pilha.length) {
    const i = pilha.pop()
    const x = i % largura
    const y = (i - x) / largura
    if (x > 0) empilhar(x - 1, y)
    if (x < largura - 1) empilhar(x + 1, y)
    if (y > 0) empilhar(x, y - 1)
    if (y < altura - 1) empilhar(x, y + 1)
  }
  const saida = new Uint8Array(largura * altura)
  for (let i = 0; i < saida.length; i++) saida[i] = fora[i] ? 0 : 1
  return saida
}

/**
 * Marching squares: devolve as bordas como polígonos fechados (pontos nos meios das arestas dos pixels).
 * A máscara deve ter uma linha vazia em volta (o editor já acrescenta essa margem).
 */
export function tracarContornos(mascara, largura, altura) {
  const v = (x, y) => (x >= 0 && y >= 0 && x < largura && y < altura ? mascara[y * largura + x] : 0)
  const chave = (x, y) => `${x},${y}`
  const proximos = new Map() // ponto (x2,y2 em meios-pixels) → próximo ponto
  const ligar = (a, b) => proximos.set(chave(a[0], a[1]), b)
  for (let y = -1; y < altura; y++) {
    for (let x = -1; x < largura; x++) {
      // cantos da célula: a=(x,y) b=(x+1,y) c=(x+1,y+1) d=(x,y+1); pontos em coordenadas ×2
      const caso = (v(x, y) << 3) | (v(x + 1, y) << 2) | (v(x + 1, y + 1) << 1) | v(x, y + 1)
      const topo = [2 * x + 2, 2 * y + 1]
      const dir = [2 * x + 3, 2 * y + 2]
      const base = [2 * x + 2, 2 * y + 3]
      const esq = [2 * x + 1, 2 * y + 2]
      // Segmentos orientados com o preenchido à direita (sentido horário).
      switch (caso) {
        case 1: ligar(base, esq); break
        case 2: ligar(dir, base); break
        case 3: ligar(dir, esq); break
        case 4: ligar(topo, dir); break
        case 5: ligar(topo, esq); ligar(base, dir); break
        case 6: ligar(topo, base); break
        case 7: ligar(topo, esq); break
        case 8: ligar(esq, topo); break
        case 9: ligar(base, topo); break
        case 10: ligar(esq, base); ligar(dir, topo); break
        case 11: ligar(dir, topo); break
        case 12: ligar(esq, dir); break
        case 13: ligar(base, dir); break
        case 14: ligar(esq, base); break
        default: break
      }
    }
  }
  const poligonos = []
  const usados = new Set()
  for (const [inicio] of proximos) {
    if (usados.has(inicio)) continue
    const pontos = []
    let atual = inicio
    while (atual && !usados.has(atual)) {
      usados.add(atual)
      const [x, y] = atual.split(',').map(Number)
      pontos.push([x / 2, y / 2])
      const p = proximos.get(atual)
      atual = p ? chave(p[0], p[1]) : null
    }
    if (pontos.length >= 3) poligonos.push(pontos)
  }
  return poligonos
}

/** Ramer–Douglas–Peucker num polígono fechado. */
export function simplificar(pontos, tolerancia) {
  if (pontos.length < 4) return pontos
  const distancia = ([px, py], [ax, ay], [bx, by]) => {
    const dx = bx - ax
    const dy = by - ay
    const l = dx * dx + dy * dy
    if (!l) return Math.hypot(px - ax, py - ay)
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l))
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
  }
  const rdp = (lista) => {
    let maior = 0
    let indice = 0
    for (let i = 1; i < lista.length - 1; i++) {
      const d = distancia(lista[i], lista[0], lista.at(-1))
      if (d > maior) { maior = d; indice = i }
    }
    if (maior <= tolerancia) return [lista[0], lista.at(-1)]
    return [...rdp(lista.slice(0, indice + 1)).slice(0, -1), ...rdp(lista.slice(indice))]
  }
  // Fecha pelo ponto mais distante do primeiro, para o RDP funcionar com polígono fechado.
  let longe = 0
  pontos.forEach((p, i) => { if (Math.hypot(p[0] - pontos[0][0], p[1] - pontos[0][1]) > Math.hypot(pontos[longe][0] - pontos[0][0], pontos[longe][1] - pontos[0][1])) longe = i })
  const a = rdp(pontos.slice(0, longe + 1))
  const b = rdp([...pontos.slice(longe), pontos[0]])
  return [...a.slice(0, -1), ...b.slice(0, -1)]
}

/** Polígonos → caminho SVG com curvas suaves (Catmull-Rom → Bézier), para o corte não sair serrilhado. */
export function caminhoSuave(poligonos, transformar = (p) => p) {
  const n = (v) => Math.round(v * 100) / 100
  return poligonos.map((pol) => {
    const p = pol.map(transformar)
    const k = p.length
    if (k < 3) return ''
    let d = `M ${n(p[0][0])} ${n(p[0][1])}`
    for (let i = 0; i < k; i++) {
      const p0 = p[(i - 1 + k) % k]
      const p1 = p[i]
      const p2 = p[(i + 1) % k]
      const p3 = p[(i + 2) % k]
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
      d += ` C ${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(p2[0])} ${n(p2[1])}`
    }
    return `${d} Z`
  }).filter(Boolean).join(' ')
}

/** Máscara (alfa) → caminho do contorno de corte, afastado `raio` pixels. */
export function contornoDaMascara(mascara, largura, altura, { raio, tolerancia = 0.8, transformar } = {}) {
  const cheia = preencherFuros(dilatar(mascara, largura, altura, raio), largura, altura)
  const poligonos = tracarContornos(cheia, largura, altura)
    .map((p) => simplificar(p, tolerancia))
    .filter((p) => p.length >= 3)
  return caminhoSuave(poligonos, transformar)
}
