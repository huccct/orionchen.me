import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PerspectiveCamera, Vector3 } from 'three'
import { expect, it, vi } from 'vitest'
import { MatrixComputer, monitorPath, terminalMessage, terminalRoute } from '@/app/matrix/computer'
import { frameCamera } from '@/app/matrix/room'
import { buildLocalePath } from '@/i18n/get-locale'

vi.stubGlobal('React', React)
vi.mock('next-themes', () => ({ useTheme: () => ({ resolvedTheme: 'light', setTheme: vi.fn() }) }))

it('offers an accessible terminal without mixing in website chrome', () => {
  const posts = [{ title: 'A < B & C', slug: 'real-post', date: '2026-11-11' }]
  const room = renderToStaticMarkup(React.createElement(MatrixComputer, { posts }))
  expect(room).toContain('<button type="button" class="matrix-glass"')
  expect(room).toContain('按回车靠近')
  expect(room).toContain('Wake up, Orion.')
  expect(room).not.toContain('靠近电脑</button>')
  expect(room).not.toContain('点击屏幕，进入我的世界')
  expect(room).not.toContain('PERSONAL SPACE')
  expect(room).not.toContain('aria-label="暂停环境"')
  expect(room).toContain('data-lamp="true"')
  expect(room).toContain('aria-label="开启雨声"')
  expect(room).toContain('aria-label="走近书桌"')
  expect(room).toContain('href="/classic"')
  expect(room).toContain('href="/blog/real-post"')
  expect(room).toContain('A &lt; B &amp; C')
  expect(room).not.toContain('matrix-content-header')
  expect(room).not.toContain('matrix-content-footer')
  expect(room).toContain('Type ')
  expect(room).not.toContain('CONNECTED')
  expect(room).not.toContain('disconnect')
  expect(room).not.toContain('lamp: on')
  expect(room).toContain('aria-label="终端指令"')
  expect(room).not.toContain('作品')
})

it('keeps the glass in view while orbiting and fills the viewport with the CRT at every aspect ratio', () => {
  for (const aspect of [390 / 844, 820 / 1180, 1440 / 900, 21 / 9]) {
    const camera = new PerspectiveCamera(34, aspect, 0.05, 80)
    for (const yaw of [-0.54, 0, 0.45]) {
      frameCamera(camera, 0, yaw, 1.5)
      for (const x of [-1.27, 1.27]) {
        for (const y of [1.03, 2.79]) {
          const point = new Vector3(x, y, 0.06).project(camera)
          expect(Math.max(Math.abs(point.x), Math.abs(point.y))).toBeLessThan(1)
        }
      }
      frameCamera(camera, 1, yaw, 1.5)
      const edge = new Vector3(1.27, 2.79, 0.06).project(camera)
      expect(edge.x).toBeCloseTo(0.9)
      expect(edge.y).toBeCloseTo(0.88)
      expect(camera.aspect).toBe(aspect)
      frameCamera(camera, 1, yaw, 1.5, 0, 900, true)
      const corner = new Vector3(1.22, 2.74, 0.06).project(camera)
      expect(Math.min(corner.x, corner.y)).toBeGreaterThan(1)
    }
  }
})

it('frames both sides of the apartment and keeps the desk visible in close-up', () => {
  const camera = new PerspectiveCamera(34, 1440 / 900, 0.05, 80)
  frameCamera(camera, 0, 0, 0)
  const screen = new Vector3(1.25, 1.91, 0.07)
  const wide = screen.clone().project(camera).x
  for (const point of [new Vector3(-7.9, 4.32, -1.4), new Vector3(7.6, -1.65, -1)]) {
    const { x, y } = point.project(camera)
    expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(1)
  }
  frameCamera(camera, 0, 0, 0, 1)
  expect(screen.project(camera).x).toBeGreaterThan(1.7 * wide)
  expect(new Vector3(-3.76, 0.1, 0.32).project(camera).x).toBeGreaterThan(-0.96)
  expect(new Vector3(3.84, 1.14, 0).project(camera).x).toBeLessThan(0.96)
})

it('shows the bookcase and bed on a portrait tablet and keeps the screen readable on phones', () => {
  const camera = new PerspectiveCamera(34, 703 / 1090, 0.05, 80)
  frameCamera(camera, 0, 0, 0, 0, 1090)
  for (const point of [new Vector3(-5.6, 3, -1.4), new Vector3(5.6, -1, -1.4)]) {
    expect(Math.abs(point.project(camera).x)).toBeLessThan(1)
  }
  camera.aspect = 390 / 844
  frameCamera(camera, 0, 0, 0, 0, 844)
  const left = new Vector3(-1.25, 1.91, 0.07).project(camera)
  const right = new Vector3(1.25, 1.91, 0.07).project(camera)
  expect(((right.x - left.x) * 390) / 2).toBeGreaterThan(150)
})

it('ships landscape and portrait renders for each theme and lamp setting', () => {
  const css = readFileSync('src/app/matrix/matrix.css', 'utf8')
  for (const time of ['night', 'day']) {
    for (const lamp of ['', '-off']) {
      const selector = `${time === 'day' ? '.light ' : ''}.matrix-room${lamp ? "[data-lamp='false']" : ''}`
      const rule = css.split(`${selector} {`)[1]?.split('}')[0]
      for (const suffix of ['', '-portrait']) {
        const path = `/images/matrix/${time}${lamp}${suffix}.webp`
        expect(rule).toContain(`url('${path}')`)
        expect(readFileSync(`public${path}`).toString('ascii', 8, 12)).toBe('WEBP')
      }
    }
  }
})

it('embeds only local content and prevents recursive matrix pages while preserving article anchors', () => {
  const origin = 'https://orionchen.me'
  expect(monitorPath('/blog/a?view=full#code', origin)).toBe('/blog/a?view=full#code')
  expect(monitorPath('https://orionchen.me/en/reading', origin)).toBe('/en/reading')
  for (const href of [
    '/',
    '/en',
    '/en/',
    '/matrix',
    '/matrix/recursive',
    '/projects',
    '/works',
    '/en/works/vtable',
    'https://other.example/blog/a',
    'javascript:alert(1)',
    'mailto:hi@orionchen.me',
    'https://[',
  ]) {
    expect(monitorPath(href, origin)).toBeNull()
  }
})

it('keeps the room and the profile distinct when switching language', () => {
  expect(buildLocalePath('en', '/')).toBe('/en')
  expect(buildLocalePath('zh', '/en')).toBe('/')
  expect(buildLocalePath('en', '/classic')).toBe('/en/classic')
  expect(buildLocalePath('zh', '/en/classic')).toBe('/classic')
})

it('keeps English terminal links in the English archive and profile', () => {
  const posts = [{ title: 'Testing', slug: 'entry', date: '2026-08-24' }]
  const room = renderToStaticMarkup(React.createElement(MatrixComputer, { locale: 'en', posts }))
  expect(room).toContain('href="/en/blog/entry"')
  expect(room).toContain('href="/en/blog"')
  expect(room).toContain('href="/en/classic"')
  expect(room).toContain('aria-label="Terminal command"')
})

it('types the wake-up message and keeps it visible', () => {
  expect(terminalMessage(0)).toBe('W')
  expect(terminalMessage(110)).toBe('Wa')
  expect(terminalMessage(5000)).toBe('Wake up, Orion.')
  expect(terminalMessage(6000)).toBe('Wake up, Orion.')
  expect(terminalMessage(10000)).toBe('Wake up, Orion.')
})

it('routes only supported terminal commands, without interpreting input as code or a URL', () => {
  expect(terminalRoute(' BLOG ')).toBe('/blog')
  expect(terminalRoute('works')).toBeNull()
  expect(terminalRoute('ls --all')).toBe('/blog')
  expect(terminalRoute('about')).toBe('/about')
  for (const value of ['whoami', '__proto__', 'constructor', 'https://example.com', 'blog; exit']) {
    expect(terminalRoute(value)).toBeNull()
  }
})
