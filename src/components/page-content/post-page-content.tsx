import { MDXContent } from '@content-collections/mdx/react'
import Link from 'next/link'
import '@/components/room-header.css'
import { ArrowLeft, ArrowRight, FileText } from 'lucide-react'
import { notFound } from 'next/navigation'
import { EarlyContentBanner } from '@/components/early-content-banner'
import { JsonLd } from '@/components/json-ld'
import { mdxComponents } from '@/components/mdx/mdx-components'
import type { Locale } from '@/i18n/config'
import { localePathPrefix } from '@/i18n/config'
import { format, type Dictionary, getDictionary } from '@/i18n/get-dictionary'
import { getPostWithNeighbors, type PublishedPost } from '@/lib/posts'
import { createBlogPostingJsonLd, createBreadcrumbJsonLd } from '@/lib/seo'
import { PostOutline } from './post-outline'

export function PostPageContent({ locale, slug }: { locale: Locale; slug: string }) {
  const dict = getDictionary(locale)
  const prefix = localePathPrefix[locale]
  const { post, newerPost, olderPost } = getPostWithNeighbors(slug, locale)

  if (!post) notFound()

  return (
    <article
      data-page="post"
      className="mx-auto w-full max-w-2xl min-w-0 lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,42rem)_14rem] lg:items-start lg:justify-center lg:gap-x-12"
    >
      <JsonLd
        data={[
          createBlogPostingJsonLd(post),
          createBreadcrumbJsonLd([
            { name: dict.breadcrumb.home, path: prefix === '' ? '/' : prefix },
            { name: dict.breadcrumb.writing, path: `${prefix}/blog` },
            { name: post.title, path: `${prefix}/blog/${post.slug}` },
          ]),
        ]}
      />
      <header className="border-border pb-6 lg:mb-10 lg:border-b">
        <nav
          className="room-navigation detail-navigation"
          aria-label={locale === 'zh' ? '阅读导航' : 'Reading navigation'}
        >
          <Link className="shrink-0" href={`${prefix}/blog`}>
            <ArrowLeft size={15} />
            {locale === 'zh' ? '全部文章' : 'Writing archive'}
          </Link>
          <span className="flex min-w-0 items-center gap-2">
            <FileText className="shrink-0" size={14} aria-hidden />
            <span className="truncate">{post.slug}.mdx</span>
          </span>
        </nav>
        <h1 className="text-title font-heading text-[1.75rem] leading-[1.4] font-semibold tracking-[-0.025em] text-balance break-words sm:text-[2.2rem]">
          {post.title}
        </h1>
        {post.summary && (
          <p className="text-summary mt-5 text-base leading-[1.85] text-pretty">{post.summary}</p>
        )}
        <div className="text-muted-foreground mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs">
          <time dateTime={post.date} className="font-mono">
            {post.date}
          </time>
          <span>{format(dict.blog.readingTime, { minutes: post.readingTime.minutes })}</span>
          {post.tags.map((tag) => (
            <Link
              className="text-accent inline-flex min-h-8 items-center underline-offset-4 hover:underline"
              key={tag}
              href={`${prefix}/tags/${encodeURIComponent(tag)}`}
            >
              {tag}
            </Link>
          ))}
        </div>
      </header>
      <PostOutline
        label={dict.blog.tableOfContents}
        ariaLabel={dict.blog.tocAria}
        items={post.tableOfContents}
      />
      <div className="min-w-0 lg:col-start-1">
        {post.earlyContent && <EarlyContentBanner message={dict.blog.earlyContent} />}
        <div className="prose min-w-0 leading-[1.9] sm:text-[1.0625rem] [&_h2]:mt-12 [&_h2]:text-[1.55em] [&_h2]:leading-snug [&_h3]:mt-9 [&_h3]:leading-snug [&>*:first-child]:mt-0">
          <MDXContent code={post.body} components={mdxComponents} />
        </div>
        <PostNavigation
          dict={dict}
          newerPost={newerPost}
          olderPost={olderPost}
          pathPrefix={prefix}
        />
      </div>
    </article>
  )
}

function PostNavigation({
  dict,
  newerPost,
  olderPost,
  pathPrefix,
}: {
  dict: Dictionary
  newerPost: PublishedPost | null
  olderPost: PublishedPost | null
  pathPrefix: string
}) {
  if (!newerPost && !olderPost) return null

  return (
    <nav className="border-border mt-14 grid gap-8 border-t pt-7 md:grid-cols-2">
      {newerPost ? (
        <PostNavigationLink
          label={dict.blog.previousPost}
          pathPrefix={pathPrefix}
          post={newerPost}
        />
      ) : (
        <div className="hidden md:block" />
      )}
      {olderPost ? (
        <PostNavigationLink
          align="end"
          label={dict.blog.nextPost}
          pathPrefix={pathPrefix}
          post={olderPost}
        />
      ) : (
        <div className="hidden md:block" />
      )}
    </nav>
  )
}

function PostNavigationLink({
  align = 'start',
  label,
  pathPrefix,
  post,
}: {
  align?: 'start' | 'end'
  label: string
  pathPrefix: string
  post: PublishedPost
}) {
  return (
    <Link
      href={`${pathPrefix}/blog/${post.slug}`}
      className={`hover:text-accent block ${align === 'end' ? 'md:text-right' : ''}`}
    >
      <div className="text-muted-foreground inline-flex items-center gap-2 text-xs">
        {align === 'start' && <ArrowLeft size={14} aria-hidden />}
        {label}
        {align === 'end' && <ArrowRight size={14} aria-hidden />}
      </div>
      <div className="mt-2 font-serif text-lg leading-relaxed break-words">{post.title}</div>
      <time dateTime={post.date} className="text-muted-foreground mt-1 block font-mono text-xs">
        {post.date}
      </time>
    </Link>
  )
}
