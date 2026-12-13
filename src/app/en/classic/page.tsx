import { HomePageContent } from '@/components/page-content/home-page-content'
import { getDictionary } from '@/i18n/get-dictionary'
import { createMetadata } from '@/lib/seo'

export const metadata = createMetadata({
  title: 'Profile',
  description: getDictionary('en').site.homeDescription,
  path: '/en/classic',
})

export default function Profile() {
  return <HomePageContent locale="en" />
}
