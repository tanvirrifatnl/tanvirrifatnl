import type { Metadata } from 'next'
import ProfilePanel from '@/components/frontend/section/Profile/ProfilePanel'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'My Profile',
  description: 'Manage your Tanvir Rifat Realtor profile, saved listings, account settings, and buyer intake form.',
}

export default function ProfilePage() {
  return <ProfilePanel />
}
