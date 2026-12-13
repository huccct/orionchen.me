import type { Metadata } from 'next'
import { MatrixComputer } from '@/app/matrix/computer'
import '@/app/matrix/matrix.css'
import { getDictionary } from '@/i18n/get-dictionary'
import { getPublishedPosts } from '@/lib/posts'
import { createMetadata } from '@/lib/seo'

const dict = getDictionary('en')

export const metadata: Metadata = createMetadata({
  description: dict.site.homeDescription,
  path: '/en',
  keywords: ['Orion Chen', 'blog', 'writing', 'frontend', 'AI'],
})

export default function EnHome() {
  const posts = getPublishedPosts('en')
    .slice(0, 3)
    .map(({ title, slug, date }) => ({ title, slug, date }))
  return <MatrixComputer posts={posts} locale="en" />
}
