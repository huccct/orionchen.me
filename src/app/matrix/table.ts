import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export function drawOrion(ink: CanvasRenderingContext2D) {
  const stars = [
    [93, 238],
    [138, 161],
    [129, 69],
    [208, 37],
    [264, 87],
    [210, 134],
    [259, 224],
    [93, 238],
    [138, 161],
    [175, 151],
    [210, 134],
  ] as const
  ink.beginPath()
  for (const [x, y] of stars) ink.lineTo(x, y)
  ink.stroke()
  for (const [x, y] of stars) {
    ink.beginPath()
    ink.arc(x, y, y < 80 || y > 200 ? 10 : 7, 0, 2 * Math.PI)
    ink.fill()
  }
}

export function createTable() {
  const group = new THREE.Group()
  const width = 8.65,
    depth = 5.05,
    scale = 128
  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = Math.round(depth * scale)
  const ctx = canvas.getContext('2d')!
  let seed = 974
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // Long fibres follow the same wavy growth rings. Rubbed edges expose lighter wood.
  const pixels = ctx.createImageData(canvas.width, canvas.height)
  const fibres = Array.from({ length: canvas.height + 64 }, () => random() - 0.5)
  // A shared period avoids evaluating four sine waves per texel at startup.
  const period = Float32Array.from({ length: 2048 }, (_, i) => Math.sin((i * Math.PI) / 1024))
  const sin = (angle: number) => period[Math.floor(angle * (1024 / Math.PI)) & 2047]!
  for (let y = 0; y < canvas.height; y++) {
    const board = Math.floor(y / 108)
    const seam = y % 108
    const wear = Math.max(0, y - canvas.height + 12)
    const tone = 100 + 11 * sin(board * 5) - (seam === 0 ? 50 : 0)
    for (let x = 0; x < canvas.width; x++) {
      const t =
        y + 28 + 5 * sin(x * 0.011 + board * 13 + y * 0.035) + 1.6 * sin(0.029 * x + 0.081 * y)
      const u = Math.floor(t)
      const fibre = fibres[u]! + (fibres[u + 1]! - fibres[u]!) * (t - u)
      const grain =
        28 * fibre + 12 * sin(t * 0.31) + 7 * sin(t * 1.8 + x * 0.017) + 28 * (random() - 0.5)
      const shade = tone + grain + (wear && wear * random() * 4)
      const i = (x + y * canvas.width) * 4
      pixels.data[i] = shade
      pixels.data[i + 1] = shade * 0.69
      pixels.data[i + 2] = shade * 0.45
      pixels.data[i + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  for (let i = 0; i < 2600; i++) {
    const x = random() * canvas.width,
      y = random() * canvas.height
    ctx.strokeStyle = random() > 0.5 ? '#ffdc9340' : '#190c0466'
    ctx.lineWidth = 0.3 + random() * 0.9
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + random() ** 3 * 54, y + (random() - 0.5) * (i % 9 ? 2 : 32))
    ctx.stroke()
  }
  // Overlapping coffee rings in the worn varnish beside the coaster.
  ctx.strokeStyle = '#34160655'
  for (let i = 0; i < 12; i++) {
    ctx.beginPath()
    ctx.lineWidth = 0.5 + random() * 1.8
    ctx.arc(
      (width / 2 - 2.5) * scale + (i % 2) * 3,
      449,
      27 + random() * 4,
      i * 0.48,
      i * 0.48 + random() * 1.4
    )
    ctx.stroke()
  }
  // Keep contact darkening out of the relief map.
  const relief = document.createElement('canvas')
  relief.width = canvas.width
  relief.height = canvas.height
  const grain = relief.getContext('2d')!
  grain.fillStyle = '#444'
  grain.fillRect(0, 0, relief.width, relief.height)
  grain.globalCompositeOperation = 'lighter'
  grain.drawImage(canvas, 0, 0)
  const bumpMap = new THREE.CanvasTexture(relief)
  ctx.scale(scale, scale)
  ctx.translate(width / 2, 2.6)
  function contact(x: number, z: number, w: number, d: number, r: number, yaw = 0) {
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(-yaw)
    ctx.beginPath()
    ctx.roundRect(-w / 2, -d / 2, w, d, r)
    ctx.fillStyle = '#0d0703'
    ctx.shadowColor = 'rgba(0,0,0,.86)'
    for (const spread of [24, 5]) {
      ctx.shadowBlur = spread
      ctx.fill()
    }
    ctx.restore()
  }
  contact(0, -0.99, 3.24, 2.22, 0.06)
  contact(0, 1.23, 3.08, 1.4, 0.05)
  contact(2.03, 1.44, 0.46, 0.73, 0.14, 0.23)
  contact(3.06, -0.71, 1.55, 1.4, 0.04)
  for (const x of [2.676, 3.324]) contact(x, 0.82, 0.29, 0.21, 0.1)
  contact(-3.33, 0.32, 0.85, 0.85, 0.425)
  contact(-2.39, -0.05, 0.91, 0.7, 0.018, 0.07)
  contact(-1.98, 0.98, 0.61, 0.61, 0.305)
  contact(-2.6, 1.74, 0.94, 0.72, 0.01, -0.15)

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = bumpMap.anisotropy = 4
  const wood = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.009,
    roughnessMap: bumpMap,
    roughness: 0.86,
  })
  const top = new RoundedBoxGeometry(width, 0.18, depth, 2, 0.045)
  const position = top.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i)
    top
      .getAttribute('uv')
      .setXY(
        i,
        0.5 + position.getX(i) / width,
        0.5 - (z - Math.sign(z) * (0.09 - position.getY(i))) / depth
      )
  }
  const table = new THREE.Mesh(top, wood)
  table.position.set(0, -0.09, -0.075)
  table.castShadow = table.receiveShadow = true
  group.add(table)

  const note = new THREE.Group()
  note.position.set(-2.6, 0.007, 1.74)
  note.rotation.y = -0.15
  group.add(note)
  const sheet = document.createElement('canvas')
  sheet.width = 376
  sheet.height = 288
  const ink = sheet.getContext('2d')!
  ink.fillStyle = '#c8b892'
  ink.fillRect(0, 0, 376, 288)
  ink.fillStyle = '#715e5038'
  for (let i = 0; i < 376; i += 19) {
    ink.fillRect(i, 0, 1, 288)
    ink.fillRect(0, i, 376, 1)
  }
  ink.strokeStyle = ink.fillStyle = '#392814'
  ink.font = 'italic 24px serif'
  ink.fillText('Orion', 22, 42)
  ink.lineWidth = 2
  drawOrion(ink)
  ink.font = 'italic 17px serif'
  ink.fillText('Betelgeuse', 17, 73)
  ink.fillText('Rigel', 277, 236)
  ink.strokeStyle = '#65371c60'
  ink.strokeRect(11, 10, 354, 268)
  for (let i = 0; i < 3200; i++) {
    ink.fillStyle = i % 2 ? '#5a351335' : '#ffe0893b'
    ink.fillRect(random() * 376, random() * 288, random() * 4, 1)
  }
  const page = new THREE.CanvasTexture(sheet)
  page.colorSpace = THREE.SRGBColorSpace
  page.anisotropy = 4
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.72),
    new THREE.MeshStandardMaterial({ map: page })
  )
  paper.rotation.x = -Math.PI / 2
  paper.receiveShadow = true
  const draft = paper.clone()
  draft.position.set(0.013, -0.004, -0.048)
  draft.rotation.z = 0.23
  note.add(draft, paper)
  const pencil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.74, 6),
    new THREE.MeshStandardMaterial({ color: 0x35261c })
  )
  pencil.rotation.z = -Math.PI / 2
  pencil.rotation.y = 0.63
  pencil.position.set(0.118, 0.02, 0.079)
  pencil.castShadow = true
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.02, 0.074, 12),
    new THREE.MeshStandardMaterial({ color: 0xc19353, metalness: 0.64 })
  )
  tip.position.y = 0.407
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 16), tip.material)
  band.position.y = -0.28
  pencil.add(tip, band)
  note.add(pencil)
  return group
}
