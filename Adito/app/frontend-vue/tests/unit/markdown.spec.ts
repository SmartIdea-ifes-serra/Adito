import { describe, expect, it } from 'vitest'
import { renderMarkdown } from '@/modules/chat/utils/markdown'

describe('modules/chat/utils/markdown', () => {
  it('escapa HTML malicioso para prevenir XSS', () => {
    const html = renderMarkdown('<script>alert("xss")</script>')
    expect(html).toBe('<p>&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;</p>')
    expect(html).not.toContain('<script>')
  })

  it('renderiza headings, separadores e formatação inline', () => {
    const md = [
      '# Panorama IFES',
      '## Resumo',
      '---',
      'Existem **236 projetos** com *bolsas* na view `vfact_projeto_pesquisa_resolved`.',
    ].join('\n')

    const html = renderMarkdown(md)
    expect(html).toContain('<h1>Panorama IFES</h1>')
    expect(html).toContain('<h2>Resumo</h2>')
    expect(html).toContain('<hr>')
    expect(html).toContain(
      '<p>Existem <strong>236 projetos</strong> com <em>bolsas</em> na view <code>vfact_projeto_pesquisa_resolved</code>.</p>',
    )
  })

  it('agrupa listas não ordenadas e ordenadas e fecha tags corretamente', () => {
    const md = [
      '- SRC',
      '- SigPesq',
      '1. Primeiro',
      '2. Segundo',
      'Parágrafo final',
    ].join('\n')

    const html = renderMarkdown(md)
    expect(html).toBe(
      '<ul><li>SRC</li><li>SigPesq</li></ul><ol><li>Primeiro</li><li>Segundo</li></ol><p>Parágrafo final</p>',
    )
  })

  it('agrupa linhas consecutivas em um único parágrafo', () => {
    const md = [
      'Esta é a primeira linha da resposta.',
      'Esta é a continuação do mesmo parágrafo.',
    ].join('\n')

    expect(renderMarkdown(md)).toBe(
      '<p>Esta é a primeira linha da resposta. Esta é a continuação do mesmo parágrafo.</p>',
    )
  })

  it('separa parágrafos quando existe uma linha em branco', () => {
    const md = [
      'Primeiro parágrafo.',
      '',
      'Segundo parágrafo.',
    ].join('\n')

    expect(renderMarkdown(md)).toBe(
      '<p>Primeiro parágrafo.</p><p>Segundo parágrafo.</p>',
    )
  })

  it('renderiza tabelas Markdown com alinhamento das colunas', () => {
    const md = [
      '| Projeto | Quantidade |',
      '|:---|---:|',
      '| Pesquisa | 120 |',
      '| Extensão | 85 |',
    ].join('\n')

    const html = renderMarkdown(md)

    expect(html).toContain('<div class="markdown-table-wrapper">')
    expect(html).toContain('<th align="left">Projeto</th>')
    expect(html).toContain('<th align="right">Quantidade</th>')
    expect(html).toContain('<td align="left">Pesquisa</td>')
    expect(html).toContain('<td align="right">120</td>')
    expect(html).toContain('<td align="left">Extensão</td>')
    expect(html).toContain('</tbody></table></div>')
  })

  it('preserva quebras de linha e escapa HTML em blocos de código', () => {
    const md = [
      '```sql',
      'SELECT *',
      'FROM projetos;',
      '<script>alert("xss")</script>',
      '```',
    ].join('\n')

    const html = renderMarkdown(md)

    expect(html).toContain('<pre><code class="language-sql">')
    expect(html).toContain('SELECT *\nFROM projetos;')
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toContain('<script>')
    expect(html).toContain('</code></pre>')
  })
})
