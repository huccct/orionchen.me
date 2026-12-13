import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import type { Work } from '@/content/schemas'
import { StatusPill } from './status-pill'

export type WorkCardLabels = {
  comingSoon: string
  statuses: Record<Work['status'], string>
  types: Record<Work['type'], string>
}

function destinations(work: Work) {
  const links = work.links ?? {}
  const zh = work.lang === 'zh'
  return [
    { url: links.demo, label: zh ? '体验作品' : 'Demo' },
    { url: links.repo, label: zh ? '源代码' : 'Source' },
    { url: links.youtube, label: 'YouTube' },
    { url: links.bilibili, label: zh ? '哔哩哔哩' : 'Bilibili' },
    { url: links.article, label: zh ? '阅读文章' : 'Article' },
    { url: links.xiaoyuzhou, label: zh ? '小宇宙' : 'Xiaoyuzhou' },
    ...(links.other ?? []),
  ].filter((entry): entry is { url: string; label: string } => Boolean(entry.url))
}

export function WorkMetadata({ work, labels }: { work: Work; labels: WorkCardLabels }) {
  return (
    <div className="work-metadata">
      <StatusPill kind={work.type} label={labels.types[work.type]} />
      <time dateTime={work.publishedAt}>{work.publishedAt}</time>
      <StatusPill kind={work.status} label={labels.statuses[work.status]} />
    </div>
  )
}

export function WorkCard({
  labels,
  pathPrefix = '',
  work,
  index,
}: {
  labels: WorkCardLabels
  pathPrefix?: string
  work: Work
  index: number
}) {
  const links = destinations(work)
  const href = work.hasDetail ? `${pathPrefix}/works/${work.slug}` : links[0]?.url
  const external = href?.startsWith('http')
  const newWindow = work.lang === 'zh' ? '（新窗口）' : ' (new window)'
  const episode = !href && work.type === 'documentary' && work.meta?.episode

  return (
    <article className="work-record" aria-disabled={!href || undefined}>
      <div className="work-preview">
        <Image
          src={work.cover}
          alt=""
          fill
          className={work.coverFit === 'contain' ? 'object-contain' : 'object-cover'}
          sizes="(max-width: 640px) 100vw, (max-width: 1100px) 38vw, 410px"
        />
        {episode && (
          <span className="work-film-leader" aria-hidden="true">
            {episode}
          </span>
        )}
      </div>
      <div className="work-record-body">
        <div className="work-record-index">
          <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <WorkMetadata work={work} labels={labels} />
        </div>
        <h2>
          {href ? (
            <Link
              href={href}
              className="work-open"
              target={external ? '_blank' : undefined}
              rel={external ? 'noreferrer' : undefined}
            >
              {work.title}
              {external ? (
                <>
                  <ArrowUpRight size={21} aria-hidden="true" />
                  <span className="sr-only">{newWindow}</span>
                </>
              ) : (
                <ArrowRight size={21} aria-hidden="true" />
              )}
            </Link>
          ) : (
            work.title
          )}
        </h2>
        <p>{work.summary}</p>
        <div className="work-resources">
          {!href && <span>{labels.comingSoon}</span>}
          {links
            .filter((link) => link.url !== href)
            .map((link) => (
              <a key={link.url} href={link.url} target="_blank" rel="noreferrer">
                {link.label}
                <ArrowUpRight size={14} aria-hidden="true" />
                <span className="sr-only">{newWindow}</span>
              </a>
            ))}
        </div>
      </div>
    </article>
  )
}
