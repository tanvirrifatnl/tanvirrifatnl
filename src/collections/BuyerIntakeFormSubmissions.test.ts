import { describe, expect, it } from 'vitest'

import { forceBuyerConsent } from '@/hooks/forceBuyerConsent'

describe('BuyerIntakeFormSubmissions consent', () => {
  it('stores consent as true even when input is false or missing', async () => {
    for (const data of [{ consent: false }, {}]) {
      const result = await forceBuyerConsent({ data } as never)
      expect(result).toMatchObject({ consent: true })
    }
  })
})
