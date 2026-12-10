function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function renderInlineMarkdown(value: string) {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
}

function splitTableRow(line: string) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return trimmed.split('|').map(cell => cell.trim())
}

function isTableSeparator(line: string) {
  const cells = splitTableRow(line)
  return cells.length > 0 && cells.every(cell => /^:?-{3,}:?$/.test(cell))
}

function renderTable(lines: string[]) {
  const headers = splitTableRow(lines[0])
  const separators = splitTableRow(lines[1])
  const rows = lines.slice(2).map(splitTableRow)

  const alignments = separators.map(cell => {
    if (cell.startsWith(':') && cell.endsWith(':')) return 'center'
    if (cell.endsWith(':')) return 'right'
    return 'left'
  })

  const renderCell = (cell: string, tag: 'th' | 'td', index: number) => {
    const align = alignments[index] || 'left'
    return `<${tag} align="${align}">${renderInlineMarkdown(cell || '')}</${tag}>`
  }

  const head = headers
    .map((cell, index) => renderCell(cell, 'th', index))
    .join('')

  const body = rows.map(row => {
    const cells = headers.map((_, index) => renderCell(row[index] || '', 'td', index))
    return `<tr>${cells.join('')}</tr>`
  }).join('')

  return `<div class="markdown-table-wrapper"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`
}

export function renderMarkdown(value: string) {
  const lines = value.split(/\r?\n/)
  const html: string[] = []

  let activeList: 'ul' | 'ol' | null = null
  let paragraphLines: string[] = []
  let codeLines: string[] = []
  let codeLanguage = ''
  let inCodeBlock = false

  const closeList = (type?: 'ul' | 'ol') => {
    if (activeList && (!type || type !== activeList)) {
      html.push(`</${activeList}>`)
      activeList = null
    }
  }

  const openList = (type: 'ul' | 'ol') => {
    if (activeList === type) return
    closeList()
    html.push(`<${type}>`)
    activeList = type
  }

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return
    const text = paragraphLines.join(' ').trim()
    if (text) html.push(`<p>${renderInlineMarkdown(text)}</p>`)
    paragraphLines = []
  }

  const flushCodeBlock = () => {
    const languageClass = codeLanguage && /^[a-zA-Z0-9_+-]+$/.test(codeLanguage)
      ? ` class="language-${codeLanguage}"`
      : ''
    html.push(`<pre><code${languageClass}>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
    codeLines = []
    codeLanguage = ''
    inCodeBlock = false
  }

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    const trimmed = line.trim()

    if (inCodeBlock) {
      if (/^```/.test(trimmed)) {
        flushCodeBlock()
      } else {
        codeLines.push(line)
      }
      continue
    }

    const fence = trimmed.match(/^```([a-zA-Z0-9_+-]*)\s*$/)
    if (fence) {
      flushParagraph()
      closeList()
      codeLanguage = fence[1] || ''
      inCodeBlock = true
      continue
    }

    if (!trimmed) {
      flushParagraph()
      closeList()
      continue
    }

    if (/^---+$/.test(trimmed)) {
      flushParagraph()
      closeList()
      html.push('<hr>')
      continue
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      flushParagraph()
      closeList()
      const level = heading[1].length
      html.push(`<h${level}>${renderInlineMarkdown(heading[2])}</h${level}>`)
      continue
    }

    const bullet = trimmed.match(/^[-*]\s+(.+)$/)
    if (bullet) {
      flushParagraph()
      openList('ul')
      html.push(`<li>${renderInlineMarkdown(bullet[1])}</li>`)
      continue
    }

    const numbered = trimmed.match(/^\d+\.\s+(.+)$/)
    if (numbered) {
      flushParagraph()
      openList('ol')
      html.push(`<li>${renderInlineMarkdown(numbered[1])}</li>`)
      continue
    }

    const nextLine = lines[index + 1]?.trim()
    if (nextLine && trimmed.includes('|') && isTableSeparator(nextLine)) {
      flushParagraph()
      closeList()

      const tableLines = [line, lines[index + 1]]
      index += 2

      while (index < lines.length && lines[index].trim() && lines[index].includes('|')) {
        tableLines.push(lines[index])
        index++
      }

      index--
      html.push(renderTable(tableLines))
      continue
    }

    closeList()
    paragraphLines.push(trimmed)
  }

  flushParagraph()
  closeList()

  if (inCodeBlock) {
    flushCodeBlock()
  }

  return html.join('')
}
