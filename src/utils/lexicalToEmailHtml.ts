type LexicalNode = {
  type?: string
  text?: string
  children?: LexicalNode[]
  format?: number
  tag?: string
  url?: string
  direction?: string
  formatType?: string
  indent?: number
  listType?: string
  start?: number
}

function serializeNode(node: LexicalNode): string {
  if (node.type === 'text') {
    let text = escapeHtml(node.text || '')
    const format = node.format ?? 0
    if (format & 1) text = `<strong>${text}</strong>`
    if (format & 2) text = `<em>${text}</em>`
    if (format & 8) text = `<u>${text}</u>`
    if (format & 16) text = `<s>${text}</s>`
    if (format & 4) text = `<code>${text}</code>`
    return text
  }

  if (node.type === 'link') {
    const href = node.url || '#'
    const children = node.children?.map(serializeNode).join('') || ''
    return `<a href="${escapeHtml(href)}" style="color: #285a17; text-decoration: underline;">${children}</a>`
  }

  if (node.type === 'heading') {
    const tag = node.tag || 'h2'
    const fontSize = tag === 'h1' ? '24px' : tag === 'h2' ? '20px' : '17px'
    const children = node.children?.map(serializeNode).join('') || ''
    return `<${tag} style="font-size: ${fontSize}; font-weight: 700; margin: 20px 0 10px; line-height: 1.3; color: #1a1a1a;">${children}</${tag}>`
  }

  if (node.type === 'list') {
    const listType = node.listType || 'bullet'
    const tag = listType === 'number' ? 'ol' : 'ul'
    const children = node.children?.map(serializeNode).join('') || ''
    return `<${tag} style="margin: 10px 0; padding-left: 24px;">${children}</${tag}>`
  }

  if (node.type === 'listitem') {
    const children = node.children?.map(serializeNode).join('') || ''
    return `<li style="margin: 4px 0; line-height: 1.6;">${children}</li>`
  }

  if (node.type === 'quote') {
    const children = node.children?.map(serializeNode).join('') || ''
    return `<blockquote style="border-left: 4px solid #285a17; margin: 16px 0; padding: 8px 16px; color: #555; font-style: italic;">${children}</blockquote>`
  }

  if (node.type === 'linebreak') {
    return '<br/>'
  }

  if (node.type === 'horizontalrule') {
    return '<hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;"/>'
  }

  const children = node.children?.map(serializeNode).join('') || ''
  return `<p style="margin: 0 0 12px; line-height: 1.6; color: #333;">${children || '<br/>'}</p>`
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function lexicalToEmailHtml(lexicalJson: unknown): string {
  if (!lexicalJson || typeof lexicalJson !== 'object') return ''

  const root = (lexicalJson as Record<string, unknown>).root as LexicalNode | undefined
  if (!root?.children) return ''

  return root.children.map(serializeNode).join('')
}
