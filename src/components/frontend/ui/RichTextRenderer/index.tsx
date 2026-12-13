import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'

type Props = {
  data: Record<string, unknown> | null | undefined
  className?: string
}

export default function RichTextRenderer({ data, className }: Props) {
  if (!data) return null

  const html = convertLexicalToHTML({ data: data as never, disableContainer: true })

  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
}
