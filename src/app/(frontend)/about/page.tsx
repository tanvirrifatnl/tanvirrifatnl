import type { Metadata } from 'next'
import Story from '@/components/frontend/section/About/Story'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'About',
  description:
    'Learn about Tanvir Rifat Realtor — our story, values, and approach to helping you find the right property in Newfoundland.',
}

export default function AboutPage() {
  return (
    <main>
      <Story />
    </main>
  )
}
