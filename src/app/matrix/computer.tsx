'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, CornerDownLeft, Maximize2, Minimize2 } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Rabbit } from '@/components/rabbit'
import { localePathPrefix, type Locale } from '@/i18n/config'
import { stripLocale } from '@/i18n/get-locale'
import { Desk } from './desk'

export { terminalMessage } from './desk'

type Post = { title: string; slug: string; date: string }

const terminalRoutes: Record<string, string> = {
  blog: '/blog',
  'ls --all': '/blog',
  about: '/about',
  reading: '/reading',
  map: '/learning',
  guestbook: '/guestbook',
}

const commands = [
  ['blog', '文章', 'Writing'],
  ['map', '知识地图', 'Maps'],
  ['reading', '阅读', 'Reading'],
  ['about', '关于', 'About'],
  ['guestbook', '留言', 'Guestbook'],
  ['whoami', '我是谁', 'Who I am'],
  ['classic', '个人档案', 'Profile'],
  ['day', '白天', 'Day'],
  ['night', '黑夜', 'Night'],
  ['lamp', '台灯', 'Desk lamp'],
  ['matrix', '切换矩阵模式', 'Matrix mode'],
  ['clear', '清屏', 'Clear screen'],
  ['exit', '返回桌前', 'Leave terminal'],
] as const

export function terminalRoute(command: string) {
  const key = command.trim().toLowerCase()
  return Object.hasOwn(terminalRoutes, key) ? terminalRoutes[key] : null
}

export function monitorPath(href: string, origin: string) {
  try {
    const url = new URL(href, origin)
    const path = stripLocale(url.pathname)
    if (
      url.origin !== origin ||
      !['http:', 'https:'].includes(url.protocol) ||
      path === '/' ||
      path === '/projects' ||
      /^\/(matrix|works)(\/|$)/.test(path)
    )
      return null
    return url.pathname + url.search + url.hash
  } catch {
    return null
  }
}

export function MatrixComputer({ posts, locale = 'zh' }: { posts: Post[]; locale?: Locale }) {
  const en = locale === 'en'
  const prefix = localePathPrefix[locale]
  const { setTheme } = useTheme()
  const [lamp, setLamp] = useState(true)
  const [paused, setPaused] = useState(false)
  const [matrix, setMatrix] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [command, setCommand] = useState('')
  const [transcript, setTranscript] = useState<{ command: string; output: string }[]>([])
  const [showIntro, setShowIntro] = useState(true)
  const [reader, setReader] = useState<{ entry: string; path: string } | null>(null)
  const activePath = reader?.path
  const [frameLoading, setFrameLoading] = useState(false)
  const commandRef = useRef<HTMLInputElement>(null)
  const roomRef = useRef<HTMLDivElement>(null)
  const power = useRef<HTMLButtonElement>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const exitFullscreen = useCallback(() => {
    if (roomRef.current && document.fullscreenElement === roomRef.current)
      void document.exitFullscreen()
    else setFullscreen(false)
  }, [])

  const goBack = useCallback(() => {
    if (activePath) {
      setReader(null)
    } else {
      exitFullscreen()
      if (window.location.hash === '#terminal')
        window.history.replaceState(null, '', window.location.pathname)
      setZoomed(false)
      requestAnimationFrame(() => power.current?.focus({ preventScroll: true }))
    }
  }, [activePath, exitFullscreen])

  useEffect(() => {
    if (!document.fullscreenEnabled) return
    function syncFullscreen() {
      setFullscreen(document.fullscreenElement === roomRef.current)
    }
    document.addEventListener('fullscreenchange', syncFullscreen)
    return () => document.removeEventListener('fullscreenchange', syncFullscreen)
  }, [])

  function toggleFullscreen() {
    if (fullscreen) return exitFullscreen()
    if (!document.fullscreenEnabled) return setFullscreen(true)
    // Embedded browsers can decline native fullscreen. Fill the tab instead.
    void roomRef.current?.requestFullscreen().catch(() => setFullscreen(true))
  }

  useEffect(() => {
    function openTerminal() {
      if (window.location.hash === '#terminal') setZoomed(true)
    }
    openTerminal()
    window.addEventListener('hashchange', openTerminal)
    return () => window.removeEventListener('hashchange', openTerminal)
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.isComposing ||
        event.repeat
      )
        return
      if (event.key === 'Escape' && zoomed) {
        event.preventDefault()
        if (fullscreen || document.fullscreenElement) exitFullscreen()
        else goBack()
        return
      }
      if (
        zoomed ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input,textarea,[contenteditable]'))
      )
        return
      if (event.code === 'KeyL') setLamp((on) => !on)
      if (event.code === 'KeyP') setPaused((on) => !on)
      if (event.code === 'KeyM') setMatrix((on) => !on)
      if (event.key === 'Enter' && event.target === document.body) setZoomed(true)
    }
    const reader = frameLoading ? null : iframeRef.current?.contentWindow
    window.addEventListener('keydown', onKey)
    reader?.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      reader?.removeEventListener('keydown', onKey)
    }
  }, [zoomed, goBack, fullscreen, frameLoading, exitFullscreen])

  useEffect(() => {
    if (!zoomed || activePath) return
    if (window.matchMedia('(pointer: fine)').matches)
      commandRef.current?.focus({ preventScroll: true })
    else
      commandRef.current?.closest<HTMLElement>('.matrix-terminal')?.focus({ preventScroll: true })
  }, [zoomed, activePath])

  function read(path: string) {
    setFrameLoading(true)
    setReader({ entry: path, path })
  }

  function runCommand(raw: string) {
    const value = raw.trim().toLowerCase()
    if (!value) return
    setCommand('')
    const path = terminalRoute(value)
    if (path && value !== 'blog') return read(prefix + path)
    if (value === 'clear') {
      setTranscript([])
      setShowIntro(false)
      commandRef.current?.focus()
      return
    }
    if (value === 'exit') return goBack()
    if (value === 'matrix') {
      setMatrix(!matrix)
      return goBack()
    }
    const article = /^open ([1-9]\d*)$/.exec(value)
    const post = article && posts[Number(article[1]) - 1]
    if (post) return read(`${prefix}/blog/${post.slug}`)

    let output = ''
    switch (value) {
      case 'help':
      case 'blog':
      case 'classic':
        break
      case 'whoami':
        output = en
          ? 'I’m Orion, a software engineer who also writes and makes documentaries. Type about to learn more.'
          : '我是 Orion，一个不只关心技术的工程师。\n写代码，记录生活，也慢慢开始拍纪录片。\n输入 about 可以继续了解我。'
        break
      case 'day':
      case 'night':
        setTheme(value === 'day' ? 'light' : 'dark')
        output = value === 'day' ? (en ? 'Daylight.' : '天亮了。') : en ? 'Nightfall.' : '夜深了。'
        break
      case 'lamp':
        setLamp(!lamp)
        output = lamp ? (en ? 'Lamp off.' : '台灯关了。') : en ? 'Lamp on.' : '台灯亮了。'
        break
      default:
        output = en
          ? `Unknown command “${raw.trim()}”. Type help to see available commands.`
          : `没有找到指令「${raw.trim()}」。输入 help 查看可用指令。`
    }
    setTranscript((lines) => [...lines.slice(-19), { command: raw.trim(), output }])
    if (window.matchMedia('(pointer: fine)').matches) commandRef.current?.focus()
  }

  useEffect(() => {
    if (transcript.length) commandRef.current?.scrollIntoView({ block: 'nearest' })
  }, [transcript])

  function prepareReader() {
    const frame = iframeRef.current
    const doc = frame?.contentDocument
    if (!doc || !frame?.contentWindow) return
    doc.documentElement.setAttribute('data-reader', 'true')
    // Keep src stable. Browser history and page anchors can move the frame
    // independently of the terminal that opened it.
    const syncPath = () => {
      const path = monitorPath(doc.location.href, window.location.origin)
      if (path)
        setReader((current) => (current && current.path !== path ? { ...current, path } : current))
    }
    syncPath()
    frame.contentWindow.addEventListener('hashchange', syncPath)
    doc.addEventListener(
      'click',
      (event) => {
        const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]')
        if (
          !link ||
          link.target === '_blank' ||
          link.hasAttribute('download') ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        )
          return
        const url = new URL(link.href)
        if (url.origin !== window.location.origin || url.pathname === '/rss.xml') {
          link.target = '_blank'
          link.rel = 'noopener noreferrer'
          return
        }
        if (
          url.pathname === doc.location.pathname &&
          url.search === doc.location.search &&
          url.hash
        )
          return
        event.preventDefault()
        event.stopPropagation()
        const path = monitorPath(link.href, window.location.origin)
        if (!path) return goBack()
        if (url.href === doc.location.href) return frame.focus({ preventScroll: true })
        if (url.pathname !== doc.location.pathname || url.search !== doc.location.search)
          setFrameLoading(true)
        doc.location.assign(path)
      },
      true
    )
    setFrameLoading(false)
    frame.focus({ preventScroll: true })
    if (doc.location.hash) {
      // The reader layout hides the site header and changes the anchor's offset.
      frame.contentWindow.requestAnimationFrame(() => {
        doc.getElementById(doc.location.hash.slice(1))?.scrollIntoView()
      })
    }
  }

  const fullscreenLabel = fullscreen
    ? en
      ? 'Exit fullscreen'
      : '退出全屏'
    : en
      ? 'Fullscreen'
      : '全屏'
  const directory = (
    <div className="matrix-terminal-posts" aria-label={en ? 'Writing directory' : '文章目录'}>
      {posts.map((post, index) => (
        <Link
          key={post.slug}
          href={`${prefix}/blog/${post.slug}`}
          prefetch={false}
          onNavigate={(event) => {
            event.preventDefault()
            read(`${prefix}/blog/${post.slug}`)
          }}
        >
          <span>{String(index + 1).padStart(2, '0')}</span>
          <span>{post.title}</span>
          <time dateTime={post.date}>{post.date.slice(5).replace('-', '.')}</time>
        </Link>
      ))}
      <div className="matrix-shortcuts">
        <Link
          href={`${prefix}/blog`}
          prefetch={false}
          onNavigate={(event) => {
            event.preventDefault()
            read(prefix + '/blog')
          }}
        >
          {en ? 'All posts' : '全部文章'} <span>ls --all</span>
          <ArrowUpRight size={15} aria-hidden />
        </Link>
        {!transcript.length &&
          commands.slice(1, 5).map(([name, label, english]) => (
            <button key={name} onClick={() => runCommand(name)}>
              {en ? english : label}
            </button>
          ))}
      </div>
    </div>
  )

  return (
    <div className="matrix-computer-world">
      <div
        ref={roomRef}
        className="matrix-room"
        data-zoomed={zoomed}
        data-fullscreen={fullscreen}
        data-paused={paused}
        data-lamp={lamp}
        data-matrix={matrix}
      >
        <Desk
          locale={locale}
          power={power}
          enter={() => setZoomed(true)}
          toggleLamp={() => setLamp(!lamp)}
          togglePause={() => setPaused(!paused)}
          toggleMatrix={() => setMatrix(!matrix)}
          matrix={matrix}
          lamp={lamp}
          paused={paused}
          zoomed={zoomed}
        />
        {zoomed && (
          <button
            className="matrix-backdrop"
            aria-label={
              activePath ? (en ? 'Back to terminal' : '返回终端') : en ? 'Back to desk' : '返回桌面'
            }
            tabIndex={-1}
            onClick={goBack}
          />
        )}
        <div
          className="matrix-monitor-content"
          inert={!zoomed}
          aria-label={en ? 'Computer display' : '电脑屏幕中的博客'}
        >
          <div className="matrix-reader-bar">
            <button onClick={goBack}>
              <ArrowLeft size={15} aria-hidden />{' '}
              {activePath ? (en ? 'Terminal' : '终端') : en ? 'Desk' : '桌面'}{' '}
              {!fullscreen && <kbd>Esc</kbd>}
            </button>
            <button
              className="matrix-expand"
              aria-label={fullscreenLabel}
              title={fullscreenLabel}
              onClick={toggleFullscreen}
            >
              {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span>{fullscreenLabel}</span>
              {fullscreen && <kbd>Esc</kbd>}
            </button>
            {activePath ? (
              <a href={activePath} target="_blank" rel="noopener noreferrer">
                {en ? 'Open in tab' : '独立阅读'} <ArrowUpRight size={15} />
              </a>
            ) : (
              <button onClick={() => runCommand('help')}>
                {en ? 'Commands' : '指令帮助'} <kbd>help</kbd>
              </button>
            )}
          </div>
          {reader ? (
            <div className="matrix-reader">
              {frameLoading && (
                <p className="matrix-reader-loading" role="status">
                  {en ? 'Loading…' : '读取中…'}
                </p>
              )}
              <iframe
                ref={iframeRef}
                title={en ? 'Reading window' : '电脑中的内容阅读器'}
                src={reader.entry}
                onLoad={prepareReader}
              />
            </div>
          ) : (
            <div className="matrix-terminal" tabIndex={-1}>
              {showIntro && (
                <>
                  <h1>
                    Wake up, Orion.
                    <Rabbit />
                  </h1>
                  <p className="matrix-terminal-hint">
                    Type <button onClick={() => runCommand('help')}>help</button> to begin.
                  </p>
                  {!transcript.length && directory}
                </>
              )}
              <div
                className="matrix-terminal-log"
                role="log"
                aria-live="polite"
                aria-relevant="additions"
              >
                {transcript.map((line, index) => {
                  const value = line.command.trim().toLowerCase()
                  return (
                    <div key={index}>
                      <p className="matrix-command-echo">orion@home:~ $ {line.command}</p>
                      {value === 'help' ? (
                        <div
                          className="matrix-command-list"
                          aria-label={en ? 'Available commands' : '可用指令'}
                        >
                          {commands.map(([name, description, english]) => (
                            <button key={name} onClick={() => runCommand(name)}>
                              <span>{name}</span>
                              <span>{en ? english : description}</span>
                            </button>
                          ))}
                        </div>
                      ) : value === 'blog' ? (
                        <>
                          {directory}
                          <p>
                            {en
                              ? 'Type open 1 or select a title to read.'
                              : '输入 open 1 阅读，或点击标题。'}
                          </p>
                        </>
                      ) : value === 'classic' ? (
                        <a href={prefix + '/classic'} target="_blank" rel="noopener noreferrer">
                          {`open ${prefix}/classic ↗`}
                        </a>
                      ) : (
                        <p>{line.output}</p>
                      )}
                    </div>
                  )
                })}
              </div>
              <form
                className="matrix-command"
                data-empty={!command}
                onSubmit={(event) => {
                  event.preventDefault()
                  runCommand(command)
                }}
              >
                <label htmlFor="matrix-command">orion@home:~ $</label>
                <input
                  ref={commandRef}
                  id="matrix-command"
                  aria-label={en ? 'Terminal command' : '终端指令'}
                  value={command}
                  onChange={(event) => setCommand(event.target.value)}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={120}
                  enterKeyHint="go"
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing) {
                      if (event.key === 'Enter') event.preventDefault()
                      return
                    }
                    if (event.key === 'ArrowUp' && transcript.length) {
                      event.preventDefault()
                      setCommand(transcript.at(-1)?.command ?? '')
                    }
                  }}
                />
                <button
                  type="submit"
                  aria-label={en ? 'Run command' : '运行指令'}
                  disabled={!command.trim()}
                >
                  <CornerDownLeft size={16} />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
