import { revalidatePath, revalidateTag } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { purgeCloudflarePaths } from '@/lib/cloudflare-cache'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get('secret')

  if (secret !== process.env.REVALIDATION_SECRET) {
    return NextResponse.json({ message: 'Invalid secret' }, { status: 401 })
  }

  const body = await req.json()

  const paths = body.paths ?? (body.path ? [body.path] : [])
  const tags = body.tags ?? (body.tag ? [body.tag] : [])
  const cloudflarePaths = new Set<string>(paths)

  if (tags.includes('listings')) {
    cloudflarePaths.add('/')
    cloudflarePaths.add('/properties')
  }

  for (const p of paths) {
    revalidatePath(p, 'page')
  }

  for (const t of tags) {
    revalidateTag(t, { expire: 0 })
  }

  try {
    const cloudflare = await purgeCloudflarePaths([...cloudflarePaths])
    return NextResponse.json({ revalidated: true, cloudflare })
  } catch (error) {
    console.error('[CACHE_REVALIDATION_CLOUDFLARE_PURGE_FAILED]', error)
    return NextResponse.json(
      { message: 'Next.js cache was revalidated, but Cloudflare purge failed.' },
      { status: 502 },
    )
  }
}
