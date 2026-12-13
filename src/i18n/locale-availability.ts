import 'server-only'

import { allWorks } from 'content-collections'
import { getLearningTopics } from '@/lib/learning'
import { getBlogPageCount, getPublishedPosts, getPublishedTags } from '@/lib/posts'
import { type Locale, locales } from './config'
import type { LocaleAvailability } from './locale-availability-types'

function byLocale<T>(read: (locale: Locale) => T) {
  return Object.fromEntries(locales.map((locale) => [locale, read(locale)])) as Record<Locale, T>
}

/**
 * Build the locale availability manifest from content-collections at
 * request time. The shape is plain JSON so it crosses the RSC boundary
 * without leaking the `content-collections` runtime to the client.
 *
 * The LanguageToggle uses this to avoid sending visitors to a 404 (e.g.
 * clicking EN on a zh-only post) — when the target locale has no content
 * we fall back to the list page in that locale.
 */
export function getLocaleAvailability(): LocaleAvailability {
  const posts = byLocale(getPublishedPosts)

  return {
    posts: byLocale((locale) => posts[locale].map((post) => post.slug)),
    blogPageCount: byLocale((locale) => getBlogPageCount(posts[locale])),
    tags: byLocale((locale) => [...getPublishedTags(locale).keys()]),
    works: byLocale((locale) =>
      allWorks.filter((work) => work.lang === locale).map((work) => work.slug)
    ),
    learning: byLocale((locale) => getLearningTopics(locale).map((topic) => topic.slug)),
  }
}
