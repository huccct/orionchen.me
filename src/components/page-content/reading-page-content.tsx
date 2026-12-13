import Image from 'next/image'
import { RoomHeader } from '@/components/room-header'
import { JsonLd } from '@/components/json-ld'
import { ArrowUpRight } from 'lucide-react'
import type { Locale } from '@/i18n/config'
import { localePathPrefix } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { createBreadcrumbJsonLd, createCollectionPageJsonLd } from '@/lib/seo'
import '../media-archive.css'

export function ReadingPageContent({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale)
  const prefix = localePathPrefix[locale]
  const books = dict.about.readingItems
  const zh = locale === 'zh'

  return (
    <>
      <JsonLd
        data={[
          createCollectionPageJsonLd({
            name: dict.reading.title,
            description: dict.site.readingDescription,
            path: `${prefix}/reading`,
            locale,
          }),
          createBreadcrumbJsonLd([
            { name: dict.breadcrumb.home, path: prefix === '' ? '/' : prefix },
            { name: dict.breadcrumb.reading, path: `${prefix}/reading` },
          ]),
        ]}
      />

      <div className="archive-page reading-page">
        <RoomHeader room="reading" locale={locale} />
        <div className="shelf-intro">
          <p>{dict.reading.intro}</p>
          <span>{zh ? `${books.length} 本` : `${books.length} books`}</span>
        </div>
        <ol className="book-shelf">
          {books.map((item, index) => (
            <li key={item.href}>
              <a className="shelf-edition" href={item.href} target="_blank" rel="noreferrer">
                <div className="shelf-cover">
                  <div className="shelf-jacket">
                    <Image
                      src={item.cover}
                      alt=""
                      width={360}
                      height={576}
                      sizes="(max-width: 640px) 28vw, 132px"
                    />
                  </div>
                </div>
                <div className="shelf-note">
                  <span className="shelf-index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h2>{item.title}</h2>
                  <p>{item.note}</p>
                  <span className="shelf-link">
                    {zh ? '了解这本书' : 'Explore this book'}
                    <ArrowUpRight size={14} aria-hidden="true" />
                    <span className="sr-only">{zh ? '（新窗口）' : ' (new window)'}</span>
                  </span>
                </div>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </>
  )
}
