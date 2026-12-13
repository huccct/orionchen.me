import { expect, it } from 'vitest'
import { buildLocalePath } from '@/i18n/get-locale'
import type { LocaleAvailability } from '@/i18n/locale-availability-types'

const availability: LocaleAvailability = {
  posts: { zh: ['first'], en: ['first'] },
  blogPageCount: { zh: 5, en: 4 },
  tags: { zh: ['backend', 'C++'], en: ['C++'] },
  works: { zh: [], en: [] },
  learning: { zh: ['nestjs'], en: [] },
}

it('preserves available archive pages and falls back to the blog for missing pages', () => {
  expect(buildLocalePath('en', '/blog/page/5', availability)).toBe('/en/blog')
  expect(buildLocalePath('en', '/blog/page/4', availability)).toBe('/en/blog/page/4')
  expect(buildLocalePath('zh', '/en/blog/page/2', availability)).toBe('/blog/page/2')
})

it('checks the requested tag in the other language, including encoded tag names', () => {
  expect(buildLocalePath('en', '/tags/backend', availability)).toBe('/en/tags')
  expect(buildLocalePath('en', '/tags/C%2B%2B', availability)).toBe('/en/tags/C%2B%2B')
})

it('falls back to the learning index for an untranslated topic', () => {
  expect(buildLocalePath('en', '/learning/nestjs', availability)).toBe('/en/learning')
  expect(buildLocalePath('zh', '/en/learning/nestjs', availability)).toBe('/learning/nestjs')
})

it('preserves the independent learning index when switching language', () => {
  expect(buildLocalePath('en', '/learning', availability)).toBe('/en/learning')
  expect(buildLocalePath('zh', '/en/learning', availability)).toBe('/learning')
})
