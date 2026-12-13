'use client'

import { ChevronDown, ListTree } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { TableOfContentsItem } from '@/lib/post-metadata'

const desktop = '(min-width: 64rem)'

export function PostOutline({
  items,
  label,
  ariaLabel,
}: {
  items: TableOfContentsItem[]
  label: string
  ariaLabel: string
}) {
  const panel = useRef<HTMLDetailsElement>(null)
  const progress = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const details = panel.current
    const bar = progress.current
    const prose = details?.closest('article')?.querySelector('.prose')
    if (!details || !bar || !prose) return

    const wide = window.matchMedia(desktop)
    const setLayout = () => {
      details.open = wide.matches
    }
    const headings = items.map(({ id }) => document.getElementById(id))
    const update = () => {
      const remaining = prose.getBoundingClientRect().bottom - window.innerHeight
      const section = headings.findLastIndex((h) => h && h.getBoundingClientRect().top <= 100)
      setActive(remaining <= 0 ? items.length - 1 : Math.max(0, section))
      const fraction = remaining <= 0 ? 1 : window.scrollY / (window.scrollY + remaining)
      bar.style.transform = `scaleX(${fraction})`
    }
    setLayout()
    wide.addEventListener('change', setLayout)
    const observer = new ResizeObserver(update)
    observer.observe(prose)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      wide.removeEventListener('change', setLayout)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [items])

  function revealSection() {
    const menu = panel.current?.querySelector('nav')
    const link = menu?.querySelector('a[aria-current]')
    if (!menu || !(link instanceof HTMLElement)) return
    const y = link.offsetTop - menu.scrollTop
    if (y < 0 || y + link.offsetHeight > menu.clientHeight) {
      menu.scrollTop = link.offsetTop - menu.clientHeight / 2
    }
  }
  useEffect(revealSection, [active])

  if (!items.length) return null

  return (
    <>
      <div
        ref={progress}
        aria-hidden
        className="bg-accent fixed inset-x-0 top-0 z-30 h-0.5 origin-left [transform:scaleX(0)] print:hidden"
      />
      <details
        ref={panel}
        onToggle={revealSection}
        onKeyDown={(event) => {
          if (
            event.key === 'Escape' &&
            event.currentTarget.open &&
            !window.matchMedia(desktop).matches
          ) {
            event.preventDefault()
            event.stopPropagation()
            event.currentTarget.open = false
            event.currentTarget.querySelector('summary')?.focus()
          }
        }}
        className="group border-border max-lg:bg-background sticky top-0 z-20 mb-8 min-w-0 max-lg:border-y lg:top-12 lg:col-start-2 lg:row-span-2 lg:row-start-1 print:hidden"
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 text-sm [&::-webkit-details-marker]:hidden">
          <ListTree size={16} className="text-accent shrink-0" aria-hidden />
          <span className="shrink-0 font-mono">{label}</span>
          <span className="text-muted-foreground truncate text-xs lg:hidden">
            {items[active]?.title}
          </span>
          <ChevronDown size={15} className="ml-auto shrink-0 group-open:rotate-180" aria-hidden />
        </summary>
        <nav
          aria-label={ariaLabel}
          className="max-lg:bg-background relative max-h-[55svh] [scrollbar-width:thin] overflow-y-auto overscroll-contain py-2 max-lg:absolute max-lg:inset-x-0 max-lg:top-full max-lg:border-b lg:max-h-[calc(100svh-7rem)]"
        >
          <ol>
            {items.map(({ id, title, level }, index) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={index === active ? 'location' : undefined}
                  onClick={() => {
                    if (panel.current && !window.matchMedia(desktop).matches)
                      panel.current.open = false
                  }}
                  className={`border-border text-muted-foreground hover:text-accent aria-[current]:border-accent aria-[current]:text-accent flex min-h-11 items-center border-l py-1.5 pr-3 leading-relaxed break-words aria-[current]:font-medium lg:min-h-8 ${level === 3 ? 'pl-7 text-xs' : 'pl-3 text-sm'}`}
                >
                  {title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </details>
    </>
  )
}
