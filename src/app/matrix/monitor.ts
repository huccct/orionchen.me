import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// One continuous moulding, from the narrow tube housing around the front lip
// to the gasket. Each station is width, height, centre Y, radius, Z, paint shade.
function housing() {
  const profile: [number, number, number, number, number, number][] = [
    [2.04, 1.65, 1.78, 0.15, -1.7, 0.68],
    [2.14, 1.75, 1.78, 0.18, -1.65, 0.88],
    [2.22, 1.82, 1.78, 0.18, -1.32, 0.95],
    [3.12, 2.36, 1.8, 0.16, -0.61, 1],
    [3.17, 2.39, 1.8, 0.16, -0.51, 1],
    [3.18, 2.4, 1.8, 0.16, -0.29, 1],
    [3.15, 2.37, 1.8, 0.15, -0.28, 0.18],
    [3.15, 2.37, 1.8, 0.15, -0.27, 0.18],
    [3.19, 2.41, 1.8, 0.16, -0.26, 1],
    [3.2, 2.42, 1.8, 0.16, 0.017, 1],
    [3.19, 2.41, 1.8, 0.155, 0.05, 1.14],
    [3.16, 2.38, 1.8, 0.14, 0.078, 1.38],
    [3.11, 2.33, 1.8, 0.115, 0.095, 1.22],
    [3.06, 2.28, 1.8, 0.09, 0.1, 1],
    [3.02, 2.24, 1.8, 0.08, 0.1, 1],
    [2.82, 1.99, 1.91, 0.084, 0.1, 1],
    [2.79, 1.97, 1.91, 0.08, 0.1, 0.94],
    [2.78, 1.96, 1.91, 0.075, 0.095, 0.24],
    [2.77, 1.95, 1.91, 0.07, 0.095, 0.36],
    [2.76, 1.94, 1.91, 0.065, 0.104, 1.4],
    [2.73, 1.92, 1.91, 0.065, 0.104, 1.18],
    [2.69, 1.89, 1.91, 0.074, 0.096, 0.83],
    [2.57, 1.79, 1.91, 0.132, 0.059, 0.44],
    [2.54, 1.76, 1.91, 0.15, 0.043, 0.2],
    [2.53, 1.75, 1.91, 0.15, 0.02, 0.07],
    [2.53, 1.75, 1.91, 0.15, -0.025, 0.04],
  ]
  const vertices: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    faces: number[] = []
  const steps = 10
  const ring = 4 * (steps + 1)
  profile.forEach(([w, h, cy, r, z, shade], row) => {
    for (let i = 0; i < ring; i++) {
      const side = Math.floor(i / (steps + 1))
      const angle = ((side + (i % (steps + 1)) / steps) * Math.PI) / 2
      const x = (side === 0 || side === 3 ? 1 : -1) * (w / 2 - r) + r * Math.cos(angle)
      const y = cy + (side < 2 ? 1 : -1) * (h / 2 - r) + r * Math.sin(angle)
      vertices.push(x, y, z)
      colors.push(shade, shade, shade)
      uv.push(0.5 + x / 3.2, (y - 0.59) / 2.42)
      if (!row) continue
      const a = (row - 1) * ring + i
      const b = (row - 1) * ring + ((i + 1) % ring)
      faces.push(a, b, a + ring, b, b + ring, a + ring)
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

function wornPaint() {
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = 968
  const ctx = canvas.getContext('2d')!
  let seed = 1993
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pixels = ctx.createImageData(canvas.width, canvas.height)
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    const grain = 142 + (random() - 0.5) * 35
    data[i] = grain
    data[i + 1] = grain
    data[i + 2] = grain - 3
    data[i + 3] = 255
  }
  ctx.putImageData(pixels, 0, 0)

  // Cluster the chipped lacquer where hands, cable ends and desk edges would rub.
  for (let i = 0; i < 1900; i++) {
    const x = random() * canvas.width
    const y = random() * canvas.height
    const edge = Math.min(x, y, canvas.width - x, canvas.height - y)
    const size = edge < 48 || (x < 90 && y > 810) ? 14 : 4
    ctx.fillStyle = random() < 0.36 ? '#362d22aa' : '#ffe5afaa'
    for (let j = 0; j < size; j++) {
      const d = random() ** 3 * 3
      ctx.fillRect(x + (random() - 0.5) * size * 2, y + (random() - 0.5) * size, d + 0.5, d)
    }
  }
  for (let i = 0; i < 145; i++) {
    const x = random() * canvas.width
    const y = random() * canvas.height
    ctx.strokeStyle = i % 3 ? '#f7edbf50' : '#271e163d'
    ctx.lineWidth = random() + 0.45
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (random() - 0.5) * 83, y + (random() - 0.5) * 46)
    ctx.stroke()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function wordmark() {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 80
  const ctx = canvas.getContext('2d')!
  ctx.font = 'bold 72px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#e2dfc9'
  Array.from('ORION').forEach((letter, i) => ctx.fillText(letter, 40 + i * 76, 66))
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map, alphaTest: 0.35, metalness: 0.32, roughness: 0.48 })
}

export function createMonitor() {
  const group = new THREE.Group()
  const knobs = new THREE.Group()
  group.add(knobs)
  const paint = wornPaint()
  const graphite = new THREE.MeshStandardMaterial({
    color: 0xa2a39e,
    map: paint,
    bumpMap: paint,
    bumpScale: 0.0016,
    roughness: 0.59,
    metalness: 0.25,
  })
  const shell = graphite.clone()
  shell.vertexColors = true
  const body = new THREE.Mesh(housing(), shell)
  body.castShadow = body.receiveShadow = true
  group.add(body)

  const steel = new THREE.MeshStandardMaterial({
    color: 0x75766c,
    metalness: 0.48,
    roughness: 0.43,
  })
  const plastic = new THREE.MeshStandardMaterial({ color: 0x373835, roughness: 0.54 })
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1c1d19, roughness: 0.84 })
  const black = new THREE.MeshBasicMaterial({ color: 0x060705 })
  const power = new THREE.MeshBasicMaterial({ color: 0xbaff62, toneMapped: false })
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>()

  function part(
    material: THREE.Material,
    geometry: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number
  ) {
    const parts = batches.get(material) ?? []
    parts.push((geometry.index ? geometry.toNonIndexed() : geometry).translate(x, y, z))
    batches.set(material, parts)
  }

  function box(
    material: THREE.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    r = 0
  ) {
    part(
      material,
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d),
      x,
      y,
      z
    )
  }

  function finish(parent: THREE.Group) {
    for (const [material, pieces] of batches) {
      const mesh = new THREE.Mesh(mergeGeometries(pieces), material)
      mesh.castShadow = mesh.receiveShadow = material instanceof THREE.MeshStandardMaterial
      parent.add(mesh)
    }
    batches.clear()
  }

  // The curved glass sits between the gasket and this light seal.
  part(black, new THREE.PlaneGeometry(2.59, 1.8), 0, 1.91, -0.023)
  part(plastic, new THREE.PlaneGeometry(2.04, 1.65).rotateY(Math.PI), 0, 1.78, -1.7)
  part(wordmark(), new THREE.PlaneGeometry(0.44, 0.092), 0, 0.757, 0.102)
  box(black, 0.858, 0.187, 0.006, -0.845, 0.744, 0.101)
  for (let i = 0; i < 22; i++) {
    box(graphite, 0.019, 0.2, 0.024, -1.244 + i * 0.038, 0.744, 0.105, 0.004)
  }
  for (let i = 0; i < 18; i++) {
    box(rubber, 0.014, 0.83, 0.012, 1.596, 2.315, -0.24 + i * 0.014)
  }
  part(
    rubber,
    new THREE.CylinderGeometry(0.036, 0.04, 0.018, 24).rotateX(Math.PI / 2),
    1.29,
    0.75,
    0.105
  )
  part(power, new THREE.SphereGeometry(0.022, 16, 10), 1.29, 0.75, 0.114)
  const glow = new THREE.CircleGeometry(0.076, 24)
  const falloff = new Float32Array(glow.attributes.position!.count * 3)
  falloff.set([0.34, 1, 0.02])
  glow.setAttribute('color', new THREE.BufferAttribute(falloff, 3))
  const halo = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  })
  part(halo, glow, 1.29, 0.75, 0.138)

  // Swivel foot, pressed-steel PC case, removable front panel and cooling louvres.
  box(rubber, 2.89, 0.068, 1.43, 0, 0.524, -0.765, 0.025)
  box(plastic, 2.54, 0.056, 1.36, 0, 0.576, -0.776, 0.024)
  for (const x of [-1.31, 1.31]) box(rubber, 0.21, 0.05, 1.85, x, 0.025, -1.01, 0.016)
  box(graphite, 3.24, 0.46, 2.18, 0, 0.26, -1.01, 0.034)
  box(rubber, 3.19, 0.393, 0.026, 0, 0.24, 0.086, 0.012)
  box(graphite, 3.18, 0.375, 0.038, 0, 0.24, 0.101, 0.014)
  for (const x of [-1.38, 1.38]) box(rubber, 0.009, 0.37, 0.004, x, 0.24, 0.119)
  for (const x of [-1.49, 1.49]) {
    part(
      plastic,
      new THREE.CylinderGeometry(0.019, 0.023, 0.009, 16).rotateX(Math.PI / 2),
      x,
      0.24,
      0.12
    )
    part(black, new THREE.BoxGeometry(0.026, 0.005, 0.003).rotateZ(x * 0.47), x, 0.24, 0.125)
  }
  box(black, 0.765, 0.24, 0.005, -0.89, 0.24, 0.12)
  for (let i = 0; i < 6; i++) {
    box(graphite, 0.77, 0.023, 0.035, -0.89, 0.148 + i * 0.04, 0.124, 0.006)
  }

  // 3½-inch drive, shutter, thumb recess, eject button and activity lens.
  box(rubber, 0.83, 0.3, 0.025, 0.856, 0.244, 0.125, 0.012)
  box(steel, 0.795, 0.267, 0.035, 0.856, 0.244, 0.135, 0.013)
  box(black, 0.7, 0.084, 0.011, 0.856, 0.292, 0.153, 0.005)
  box(plastic, 0.679, 0.055, 0.007, 0.856, 0.281, 0.157)
  box(plastic, 0.29, 0.093, 0.01, 0.854, 0.198, 0.153, 0.005)
  box(rubber, 0.15, 0.073, 0.012, 1.132, 0.184, 0.155, 0.005)
  box(graphite, 0.13, 0.055, 0.045, 1.132, 0.184, 0.17, 0.009)
  box(rubber, 0.049, 0.028, 0.009, 0.614, 0.188, 0.155)
  box(new THREE.MeshStandardMaterial({ color: 0x8a5222 }), 0.03, 0.014, 0.009, 0.614, 0.188, 0.157)
  finish(group)

  // Keep the controls as a separate raycast target after batching by material.
  for (const [i, angle] of [-0.64, 0.35, -1.1].entries()) {
    const x = 0.66 + i * 0.201
    part(
      rubber,
      new THREE.CylinderGeometry(0.065, 0.071, 0.02, 32).rotateX(Math.PI / 2),
      x,
      0.75,
      0.107
    )
    part(steel, new THREE.TorusGeometry(0.056, 0.004, 6, 32), x, 0.75, 0.118)
    part(
      plastic,
      new THREE.CylinderGeometry(0.048, 0.052, 0.045, 32).rotateX(Math.PI / 2),
      x,
      0.75,
      0.135
    )
    part(
      steel,
      new THREE.BoxGeometry(0.006, 0.023, 0.002).translate(0, 0.032, 0).rotateZ(angle),
      x,
      0.75,
      0.158
    )
  }
  finish(knobs)
  return { group, knobs }
}
