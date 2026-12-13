import { getPayload } from 'payload'
import config from '@payload-config'
import { auth } from '@/auth'

function plainTextToLexical(text: string): Record<string, unknown> {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      children: [
        {
          type: 'paragraph',
          format: '',
          indent: 0,
          version: 1,
          children: [
            {
              type: 'text',
              format: 0,
              mode: 'normal',
              style: '',
              text,
              detail: 0,
              version: 1,
            },
          ],
          direction: 'ltr',
          textStyle: '',
          textFormat: 0,
        },
      ],
      direction: 'ltr',
    },
  }
}

export async function POST(request: Request) {
  const session = await auth()
  const clientId = session?.user?.clientId
  if (!clientId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { submissionId, content } = body as {
    submissionId?: number
    content?: string
  }

  if (!submissionId || !content?.trim()) {
    return Response.json({ error: 'submissionId and content are required.' }, { status: 400 })
  }

  const payload = await getPayload({ config })

  const submission = await payload.findByID({
    collection: 'contact-submissions',
    id: submissionId,
    depth: 0,
    overrideAccess: true,
  })

  const subClientId =
    typeof submission.client === 'object' && submission.client
      ? (submission.client as { id: number }).id
      : (submission.client as number | null)

  if (!subClientId || subClientId !== clientId) {
    return Response.json({ error: 'Submission not found.' }, { status: 404 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const existingMessages = ((submission as any).messages as any[]) ?? []

  const newMessage = {
    authorType: 'client',
    content: plainTextToLexical(content.trim()),
    authorName: session.user?.name || 'You',
    createdAt: new Date().toISOString(),
  }

  await payload.update({
    collection: 'contact-submissions',
    id: submissionId,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: { messages: [...existingMessages, newMessage] } as any,
    overrideAccess: true,
  })

  return Response.json({ success: true })
}
