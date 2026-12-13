'use client'

import Link from 'next/link'
import { ArrowLeft, Pause, Play, SquareTerminal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { localePathPrefix } from '@/i18n/config'
import { usePathname } from 'next/navigation'
import { getDictionary } from '@/i18n/get-dictionary'
import { getLocaleFromPath, stripLocale } from '@/i18n/get-locale'
import { siteConfig } from '@/lib/site-config'

export function SiteFooter() {
  const pathname = usePathname() ?? '/'
  const locale = getLocaleFromPath(pathname)
  const dict = getDictionary(locale)
  const prefix = localePathPrefix[locale]
  const path = stripLocale(pathname)
  const zh = locale === 'zh'
  const [motionPaused, setMotionPaused] = useState(false)
  const [pageHidden, setPageHidden] = useState(false)
  const back = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const syncVisibility = () => setPageHidden(document.hidden)
    function exit(event: KeyboardEvent) {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input,textarea,select,[contenteditable],dialog,[role="dialog"]'))
      )
        return
      if (back.current?.getClientRects().length) back.current.click()
    }
    document.addEventListener('visibilitychange', syncVisibility)
    window.addEventListener('keydown', exit)
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility)
      window.removeEventListener('keydown', exit)
    }
  }, [])

  const folder =
    path.startsWith('/blog/') || path === '/tags'
      ? '/blog'
      : path.startsWith('/tags/')
        ? '/tags'
        : path.startsWith('/works/')
          ? '/works'
          : path.startsWith('/learning/')
            ? '/learning'
            : ''
  const destination = folder
    ? zh
      ? '上级目录'
      : 'Parent folder'
    : zh
      ? '回到小屋'
      : 'Back to room'
  return (
    <footer className="site-footer" data-motion-paused={motionPaused || pageHidden}>
      <div className="footer-inner">
        <div className="flex flex-wrap items-center gap-5">
          <span>{`© ${new Date().getFullYear()} ${siteConfig.name}`}</span>
          <button
            type="button"
            className="background-motion-toggle"
            aria-pressed={motionPaused}
            onClick={() => setMotionPaused(!motionPaused)}
          >
            {motionPaused ? <Play size={13} aria-hidden /> : <Pause size={13} aria-hidden />}
            {zh
              ? motionPaused
                ? '播放背景'
                : '暂停背景'
              : motionPaused
                ? 'Play background'
                : 'Pause background'}
          </button>
        </div>
        <span className="flex flex-wrap gap-x-4 gap-y-2">
          <Link href={`${prefix}/about`}>{dict.nav.about}</Link>
          <Link href={`${prefix}/guestbook`}>{dict.nav.guestbook}</Link>
          <a href="/rss.xml">RSS</a>
          <a href={siteConfig.social.github}>{dict.footer.github}</a>
          <a href={siteConfig.social.x}>{dict.footer.x}</a>
          <a href={`mailto:${siteConfig.email}`}>{dict.footer.email}</a>
        </span>
      </div>
      <nav className="screen-status" aria-label={zh ? '系统导航' : 'System navigation'}>
        <Link
          className="screen-prompt"
          href={`${prefix || '/'}#terminal`}
          title={zh ? '打开终端' : 'Open terminal'}
          aria-label={zh ? '打开终端' : 'Open terminal'}
        >
          <SquareTerminal size={16} aria-hidden />
          <span>orion@home</span>
          <span className="screen-path">:~{path}</span>
        </Link>
        <Link ref={back} href={prefix + folder || '/'} aria-keyshortcuts="Escape">
          <ArrowLeft size={14} aria-hidden />
          {destination}
          <kbd>Esc</kbd>
        </Link>
      </nav>
    </footer>
  )
}
