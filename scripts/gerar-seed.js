// Gera supabase/seed.sql a partir de src/dados/catalogo.js (fonte única do catálogo).
// Uso: npm run db:seed  (gera o arquivo e recria o banco local)
import { writeFileSync } from 'node:fs'
import { categorias, produtos, servicos, portfolio, destaques, opcoesArte } from '../src/dados/catalogo.js'
import { funcionarios, areas } from '../src/dados/equipe.js'

const texto = (v) => (v == null ? 'null' : `'${String(v).replaceAll("'", "''")}'`)
const lista = (arr) => `array[${arr.map(texto).join(', ')}]::text[]`
const insert = (tabela, colunas, linhas) =>
  linhas.length ? `insert into public.${tabela} (${colunas.join(', ')}) values\n${linhas.map((l) => `  (${l.join(', ')})`).join(',\n')};\n` : ''

const opcoes = produtos.flatMap((p) => [
  ...p.tamanhos.map((o, i) => [texto(p.id), texto('tamanho'), texto(o.nome), o.fator, i]),
  ...p.acabamentos.map((o, i) => [texto(p.id), texto('acabamento'), texto(o.nome), o.fator, i]),
])

const sql = [
  '-- GERADO por scripts/gerar-seed.js a partir de src/dados/catalogo.js. Não editar à mão.\n',
  insert('categorias', ['id', 'nome', 'nome_longo', 'imagem', 'ordem'],
    categorias.map((c, i) => [texto(c.id), texto(c.nome), texto(c.nomeLongo), texto(c.imagem), i])),
  insert('produtos', ['id', 'categoria_id', 'nome', 'descricao', 'detalhes', 'preco_base', 'unidade', 'imagem', 'prazo', 'ordem', 'no_editor', 'tamanho_livre'],
    produtos.map((p, i) => [texto(p.id), texto(p.categoria), texto(p.nome), texto(p.descricao), lista(p.detalhes),
      p.precoBase, texto(p.unidade), texto(p.imagem), texto(p.prazo), i, p.noEditor !== false,
      p.tamanhoLivre ? `${texto(JSON.stringify(p.tamanhoLivre))}::jsonb` : 'null'])),
  insert('produto_opcoes', ['produto_id', 'tipo', 'nome', 'fator', 'ordem'], opcoes),
  insert('opcoes_arte', ['nome', 'taxa', 'so_editor', 'ordem'],
    opcoesArte.map((o, i) => [texto(o.nome), o.taxa, Boolean(o.soEditor), i])),
  insert('servicos', ['id', 'titulo', 'descricao', 'imagem', 'ordem'],
    servicos.map((s, i) => [texto(s.id), texto(s.titulo), texto(s.descricao), texto(s.imagem), i])),
  insert('portfolio', ['titulo', 'servico', 'imagem', 'ordem'],
    portfolio.map((t, i) => [texto(t.titulo), texto(t.servico), texto(t.imagem), i])),
  insert('destaques', ['chamada', 'titulo', 'titulo_destaque', 'texto', 'imagem', 'botao', 'destino', 'ordem'],
    destaques.map((d, i) => [texto(d.chamada), texto(d.titulo), texto(d.tituloDestaque), texto(d.texto), texto(d.imagem), texto(d.botao), texto(d.destino), i])),
  insert('funcionarios', ['id', 'nome', 'cargo', 'foto', 'apresentacao', 'ordem'],
    funcionarios.map((f, i) => [texto(f.id), texto(f.nome), texto(f.cargo), texto(f.foto), texto(f.apresentacao), i])),
  insert('areas', ['id', 'nome', 'grupo', 'categoria_id', 'responsavel', 'ordem', 'icone', 'orcamento'],
    areas.map((a, i) => [texto(a.id), texto(a.nome), texto(a.grupo), texto(a.categoria), texto(a.responsavel), i,
      texto(a.icone ?? 'outro'), `${texto(JSON.stringify(a.orcamento ?? {}))}::jsonb`])),
].join('\n')

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql)
console.log('supabase/seed.sql gerado')
