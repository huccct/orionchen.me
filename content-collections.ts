import { defineCollection, defineConfig } from '@content-collections/core'
import { compileMDX } from '@content-collections/mdx'
import { postSchema, workSchema } from './src/content/schemas'
import { getReadingTime, getTableOfContents } from './src/lib/post-metadata'

const posts = defineCollection({
  name: 'posts',
  directory: 'src/content/posts',
  include: '**/*.mdx',
  schema: postSchema,
  transform: async (doc, ctx) => ({
    ...doc,
    readingTime: getReadingTime(doc.content),
    tableOfContents: getTableOfContents(doc.content, doc.title),
    body: await compileMDX(ctx, doc, {
      remarkPlugins: [(await import('remark-gfm')).default],
      rehypePlugins: [
        (await import('rehype-slug')).default,
        [
          (await import('rehype-pretty-code')).default,
          {
            theme: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
            keepBackground: false,
          },
        ],
        [(await import('rehype-autolink-headings')).default, { behavior: 'append' }],
      ],
    }),
  }),
})

const works = defineCollection({
  name: 'works',
  directory: 'src/content/works',
  include: '**/*.mdx',
  schema: workSchema,
  transform: async (doc, ctx) => ({
    ...doc,
    body: await compileMDX(ctx, doc),
  }),
})

const learning = defineCollection({
  name: 'learning',
  directory: 'src/content/learning',
  include: '**/*.mdx',
  schema: postSchema,
  transform: async (doc, ctx) => ({ ...doc, body: await compileMDX(ctx, doc) }),
})

export default defineConfig({
  content: [posts, works, learning],
})
