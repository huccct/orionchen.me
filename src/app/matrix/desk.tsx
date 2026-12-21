import { Rabbit } from '@/components/rabbit'
import Link from 'next/link'
import {
  ArrowUpRight,
  CornerDownLeft,
  LampDesk,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { localePathPrefix, type Locale } from '@/i18n/config'
import { RainAudio } from './rain-audio'

export function terminalMessage(elapsed: number) {
  return 'Wake up, Orion.'.slice(0, Math.max(1, Math.floor(elapsed / 110) + 1))
}

function glyphAtlas(cell: number) {
  const alphabet = '01アカサタナハマヤラワヲンシツテニホフモミキクケロリスネヘ0123456789<>+=*'
  // Cache the glyphs once. Each frame only blits the visible part of each trail.
  const atlas = document.createElement('canvas')
  atlas.width = cell * alphabet.length
  atlas.height = 2 * cell
  const ink = atlas.getContext('2d')
  if (ink) {
    ink.font = `bold ${cell - 2}px monospace`
    ink.textAlign = 'center'
    for (let i = 0; i < alphabet.length; i++) {
      ink.fillStyle = '#37ff80'
      ink.fillText(alphabet[i]!, (i + 0.5) * cell, cell - 3)
      ink.fillStyle = '#dbffe4'
      ink.fillText(alphabet[i]!, (i + 0.5) * cell, 2 * cell - 3)
    }
  }
  return atlas
}

function digitalRain(canvas: HTMLCanvasElement, atlas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  const cell = atlas.height / 2
  const count = atlas.width / cell
  const rows = Math.ceil(canvas.height / cell)
  const columns = Array.from({ length: Math.ceil(canvas.width / cell) }, () => ({
    offset: Math.random() * rows * 1.5,
    speed: (0.2 + Math.random() * 0.27) * rows,
    length: Math.ceil(rows * (0.3 + Math.random() * 0.55)),
    seed: Math.floor(Math.random() * count),
  }))
  return (elapsed: number) => {
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    columns.forEach(({ offset, speed, length, seed }, col) => {
      const head = Math.floor(offset + (elapsed * speed) / 1000)
      const cycle = Math.ceil(rows * 1.5)
      for (let i = 0; i < length; i++) {
        const row = (head + cycle - i) % cycle
        if (row >= rows) continue
        const glyph = (seed + 7 * row + col * row + Math.floor(head / cycle)) % count
        ctx.globalAlpha = (1 - i / length) ** 1.65
        ctx.drawImage(
          atlas,
          glyph * cell,
          i === 0 ? cell : 0,
          cell,
          cell,
          col * cell,
          row * cell,
          cell,
          cell
        )
      }
    })
  }
}

function animateDesk(stage: HTMLElement) {
  const room = stage.closest<HTMLElement>('.matrix-room')!
  const canvas = room.querySelector<HTMLCanvasElement>('.matrix-webgl')!
  let world: ReturnType<typeof import('./room').createRoom> | undefined
  let disposed = false
  let moving = false
  const atlas = glyphAtlas(28)
  const screen = stage.querySelector<HTMLButtonElement>('.matrix-glass')!
  const glass = digitalRain(screen.querySelector('canvas')!, atlas)
  const code = digitalRain(stage.querySelector('.matrix-code')!, glyphAtlas(16))
  const rain = stage.querySelector<HTMLCanvasElement>('.matrix-window canvas')?.getContext('2d')
  const message = stage.querySelector<HTMLElement>('.matrix-message')!
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const drops = Array.from({ length: 165 }, () => ({
    x: Math.random() * 1672,
    y: Math.random() * 580,
    speed: 80 + Math.random() ** 2 * 640,
  }))
  let last = 0
  let frame = 0
  let elapsed = 0

  function draw(now: number) {
    if (document.hidden) return
    const running =
      !reduced.matches && room.dataset.paused !== 'true' && room.dataset.zoomed !== 'true'
    if (running && !moving && last && now - last < 32) {
      frame = requestAnimationFrame(draw)
      return
    }
    const delta = last ? Math.max(0, now - last) : 0
    if (running) elapsed += delta
    last = now
    const text = terminalMessage(reduced.matches ? 2000 : elapsed)
    if (message.textContent !== text) message.textContent = text

    glass(elapsed)
    if (!world && room.dataset.matrix === 'true') code(elapsed)
    if (!world && rain) {
      rain.clearRect(0, 0, 1672, 600)
      rain.strokeStyle = 'rgba(205,255,235,0.46)'
      rain.lineWidth = 1.2
      rain.beginPath()
      for (const drop of drops) {
        const y = (drop.y + (drop.speed * elapsed) / 1000) % 590
        rain.moveTo(drop.x, y)
        rain.lineTo(drop.x + 1, y - drop.speed / 28)
      }
      rain.stroke()
    }
    moving = world?.draw(elapsed, delta, reduced.matches) ?? false
    if (running || moving) frame = requestAnimationFrame(draw)
  }

  const refresh = () => {
    cancelAnimationFrame(frame)
    last = 0
    draw(performance.now())
  }
  const observer = new MutationObserver(refresh)
  observer.observe(room, {
    attributes: true,
    attributeFilter: ['data-paused', 'data-zoomed', 'data-launching', 'data-matrix', 'data-lamp'],
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  observer.observe(stage.parentElement!, { attributes: true, attributeFilter: ['data-close'] })
  function resize() {
    if (!world) {
      const x = (room.clientWidth * 0.9) / screen.offsetWidth
      const y = (room.clientHeight * 0.88) / screen.offsetHeight
      const desk = Math.min(room.clientWidth * 0.65, room.clientHeight * 0.46)
      stage.style.setProperty('--advance', `${x}, ${y}`)
      stage.style.setProperty('--approach', String(desk / screen.offsetWidth))
    }
    refresh()
  }
  const dimensions = new ResizeObserver(resize)
  dimensions.observe(room)
  function fallback() {
    world?.dispose()
    world = undefined
    resize()
  }
  canvas.addEventListener('webglcontextlost', fallback)
  reduced.addEventListener('change', refresh)
  document.addEventListener('visibilitychange', refresh)
  resize()
  if (window.WebGL2RenderingContext) {
    import('./room')
      .then(({ createRoom }) => {
        if (disposed || !canvas.getContext('webgl2', { antialias: true, alpha: true })) return
        world = createRoom(stage, canvas, atlas)
        refresh()
      })
      .catch((error) => {
        if (!disposed) {
          console.warn('Using the still desk view', error)
          fallback()
        }
      })
  }
  return () => {
    disposed = true
    cancelAnimationFrame(frame)
    canvas.removeEventListener('webglcontextlost', fallback)
    reduced.removeEventListener('change', refresh)
    document.removeEventListener('visibilitychange', refresh)
    observer.disconnect()
    dimensions.disconnect()
    world?.dispose()
  }
}

export function Desk({
  locale = 'zh',
  power,
  zoomed,
  enter,
  toggleLamp,
  togglePause,
  toggleMatrix,
  matrix,
  paused,
  lamp,
}: {
  locale?: Locale
  power: RefObject<HTMLButtonElement | null>
  zoomed: boolean
  enter: () => void
  toggleLamp: () => void
  togglePause: () => void
  toggleMatrix: () => void
  matrix: boolean
  paused: boolean
  lamp: boolean
}) {
  const stage = useRef<HTMLDivElement>(null)
  const [close, setClose] = useState(false)

  useEffect(() => animateDesk(stage.current!), [])

  const en = locale === 'en'
  const labels = en
    ? {
        lamp: lamp ? 'Turn off lamp (L)' : 'Turn on lamp (L)',
        motion: paused ? 'Resume motion (P)' : 'Pause motion (P)',
        reset: 'Reset view',
        zoom: close ? 'View room' : 'Approach desk',
      }
    : {
        lamp: lamp ? '关闭台灯 (L)' : '打开台灯 (L)',
        motion: paused ? '播放动效 (P)' : '暂停动效 (P)',
        reset: '视角复位',
        zoom: close ? '查看小屋全景' : '走近书桌',
      }
  return (
    <div className="matrix-desk" data-close={close} inert={zoomed}>
      <canvas className="matrix-webgl" aria-hidden />
      <div className="matrix-stage" ref={stage}>
        <div className="matrix-window" aria-hidden>
          <canvas width="1672" height="600" />
        </div>
        <canvas className="matrix-code" width="1672" height="941" aria-hidden />
        <button
          type="button"
          className="matrix-glass"
          ref={power}
          aria-label={
            en
              ? 'Retro computer. Click the screen or press Enter to open the terminal, Esc to return to the desk, P to pause motion.'
              : '老式电脑。点击屏幕或按回车靠近，Esc 退回桌前，P 暂停场景。'
          }
          onClick={enter}
        >
          <canvas width="1000" height="700" aria-hidden />
          <Rabbit />
          <span className="matrix-type">
            <span className="matrix-message">{terminalMessage(0)}</span>
            <noscript>ake up, Orion.</noscript>
          </span>
          <span className="matrix-enter">
            {en ? 'Enter' : '进入终端'} <CornerDownLeft aria-hidden />
          </span>
        </button>
        <button
          className="matrix-lamp"
          onClick={toggleLamp}
          aria-label={labels.lamp}
          title={labels.lamp}
          aria-pressed={lamp}
        />
        <button
          className="matrix-keyboard"
          onClick={enter}
          aria-label={en ? 'Open terminal using keyboard' : '通过键盘进入终端'}
          tabIndex={-1}
        />
        <button
          className="matrix-knobs"
          onClick={togglePause}
          aria-label={labels.motion}
          title={labels.motion}
          tabIndex={-1}
        />
      </div>
      <div className="matrix-controls">
        <div>
          <RainAudio locale={locale} />
          <button
            type="button"
            className="matrix-lamp-mobile"
            aria-pressed={lamp}
            aria-label={labels.lamp}
            onClick={toggleLamp}
          >
            <LampDesk size={16} aria-hidden />
          </button>
          <button
            className="matrix-switch"
            onClick={toggleMatrix}
            title={en ? 'Toggle Matrix mode (M)' : '切换矩阵模式 (M)'}
            aria-pressed={matrix}
          >
            <ScanLine size={17} aria-hidden />
            {en ? 'Matrix' : '矩阵模式'}
          </button>
          <button
            onClick={togglePause}
            className="matrix-pause"
            title={labels.motion}
            aria-label={labels.motion}
            aria-pressed={paused}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </div>
        <button
          type="button"
          className="matrix-recenter"
          aria-label={labels.reset}
          title={labels.reset}
        >
          <RotateCcw size={16} aria-hidden /> <span>{labels.reset}</span>
        </button>
        <button
          type="button"
          className="matrix-approach"
          onClick={() => setClose(!close)}
          aria-label={labels.zoom}
          title={labels.zoom}
        >
          {close ? <ZoomOut size={17} aria-hidden /> : <ZoomIn size={17} aria-hidden />}
          <span>{!en && close ? '小屋全景' : labels.zoom}</span>
        </button>
        <Link href={`${localePathPrefix[locale]}/classic`}>
          {en ? 'Profile' : '个人档案'} <ArrowUpRight size={16} aria-hidden />
        </Link>
      </div>
    </div>
  )
}
