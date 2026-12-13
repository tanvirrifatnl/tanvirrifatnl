import type { CollectionBeforeChangeHook } from 'payload'

export const forceBuyerConsent: CollectionBeforeChangeHook = ({ data }) => {
  data.consent = true
  return data
}
