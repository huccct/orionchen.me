'use client'

import { BookOpen, FolderOpen, Network, PanelsTopLeft } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { LanguageToggle } from './language-toggle'
import { Rabbit } from './rabbit'
import { ThemeToggle } from './theme-toggle'
import { localePathPrefix } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { getLocaleFromPath, stripLocale } from '@/i18n/get-locale'
import type { LocaleAvailability } from '@/i18n/locale-availability-types'

export function SiteHeaderClient({ availability }: { availability: LocaleAvailability }) {
  const pathname = usePathname() ?? '/'
  const router = useRouter()
  const locale = getLocaleFromPath(pathname)
  const zh = locale === 'zh'
  const dict = getDictionary(locale)
  const prefix = localePathPrefix[locale]
  const route = stripLocale(pathname)
  const home = route === '/'
  const nav = [
    { path: '/blog', label: dict.nav.writing, icon: FolderOpen },
    { path: '/learning', label: zh ? '知识地图' : 'Knowledge Maps', icon: Network },
    { path: '/works', label: dict.nav.works, icon: PanelsTopLeft },
    { path: '/reading', label: zh ? '阅读' : 'Reading', icon: BookOpen },
  ]
  const launch = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const room = document.querySelector<HTMLElement>('.matrix-room')
    return () => {
      if (launch.current) clearTimeout(launch.current)
      launch.current = null
      room?.removeAttribute('data-launching')
    }
  }, [pathname])

  function enterScreen(event: { preventDefault(): void }, href: string) {
    if (!home || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const room = document.querySelector<HTMLElement>('.matrix-room')
    if (!room || room.dataset.paused === 'true') return
    event.preventDefault()
    if (launch.current) return
    room.dataset.launching = 'true'
    launch.current = setTimeout(() => router.push(href), 740)
  }

  const homeHref = home ? `${prefix}/classic` : prefix || '/'
  return (
    <header className="site-header relative z-10">
      <div className="header-inner">
        <Link
          href={homeHref}
          onNavigate={(e) => enterScreen(e, homeHref)}
          className="site-signature"
          aria-label="Orion Chen"
          title={home ? (zh ? '个人档案' : 'Profile') : zh ? '回到小屋' : 'Back to room'}
        >
          <Rabbit />
          <Image
            src="/images/posts/orionchen.svg"
            alt="Orion Chen"
            width={540}
            height={86}
            style={{ width: '100%', height: 'auto' }}
            loading="eager"
            unoptimized
          />
        </Link>
        <nav className="site-links" aria-label={zh ? '主导航' : 'Main navigation'}>
          {nav.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              href={prefix + path}
              onNavigate={(e) => enterScreen(e, prefix + path)}
              aria-current={
                route === path ||
                route.startsWith(path + '/') ||
                (path === '/blog' && route.startsWith('/tags'))
                  ? 'page'
                  : undefined
              }
            >
              <Icon size={16} aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
        <div className="site-settings">
          <ThemeToggle label={dict.common.toggleTheme} />
          <LanguageToggle availability={availability} />
        </div>
      </div>
    </header>
  )
}
