import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Rolled sheet grain follows the fascia. The turned knobs carry concentric tool marks.
function brushed(turned = false) {
  const w = turned ? 256 : 768,
    h = 256
  const pixels = new Uint8Array(w * h * 4)
  let seed = 1977
  const noise = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5
  for (let y = 0; y < h; y++) {
    const line = 205 + noise() * 26
    for (let x = 0; x < w; x++) {
      const i = (x + y * w) * 4
      let tone = line + noise() * 33
      if (turned) {
        const a = Math.atan2(y - 128, x - 128)
        const r = Math.hypot(y - 128, x - 128)
        tone = 179 + 38 * Math.sin(2 * a) + 21 * Math.sin(6 * a) + 12 * Math.sin(r * 2.13)
      }
      pixels[i] = pixels[i + 1] = pixels[i + 2] = tone
      pixels[i + 3] = 255
    }
  }
  const map = new THREE.DataTexture(pixels, w, h)
  map.colorSpace = THREE.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

function meters() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 116
  const c = canvas.getContext('2d')!
  for (const center of [124, 388]) {
    const glow = c.createRadialGradient(center, 75, 8, center, 72, 148)
    glow.addColorStop(0, '#ffc364')
    glow.addColorStop(1, '#79380f')
    c.fillStyle = glow
    c.fillRect(center - 124, 0, 248, 116)
    c.save()
    c.translate(center, 143)
    c.rotate(-0.91)
    for (let i = 0; i <= 26; i++) {
      c.fillStyle = i < 20 ? '#47240e' : '#ac2615'
      c.fillRect(-1, -131, 2, i % 5 ? 8 : 16)
      c.rotate(0.07)
    }
    c.restore()
    c.fillStyle = '#371c0c'
    c.font = 'bold 20px serif'
    c.fillText('VU', center - 15, 76)
    c.beginPath()
    c.moveTo(center, 134)
    c.lineTo(center + (center < 200 ? -55 : 31), 19)
    c.lineWidth = 3
    c.strokeStyle = '#331208'
    c.stroke()
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({ map, toneMapped: false })
}

export function createStereo(): THREE.Group {
  const group = new THREE.Group()
  group.position.x = 3.06
  const metal = (color: number, roughness: number, metalness = 0.55) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  const panel = metal(0x85837b, 0.55, 0.37)
  panel.map = panel.bumpMap = brushed()
  panel.bumpScale = 0.0012
  const black = metal(0x393a37, 0.62, 0.32)
  black.map = panel.map
  const steel = metal(0xccc5b0, 0.31, 0.63)
  const dialFace = metal(0xc8bfa8, 0.39, 0.39)
  dialFace.map = brushed(true)
  const leather = metal(0x413e39, 0.54, 0.06)
  const recess = metal(0x181813, 0.83, 0.04)
  const lamp = new THREE.MeshBasicMaterial({ color: '#ff9c35', toneMapped: false })
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>()
  function put(m: THREE.Material, g: THREE.BufferGeometry, x: number, y: number, z: number) {
    if (!parts.has(m)) parts.set(m, [])
    parts.get(m)!.push((g.index ? g.toNonIndexed() : g).translate(x, y, z))
  }
  function box(
    m: THREE.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number
  ) {
    const shape =
      w < 0.01
        ? new THREE.BoxGeometry(w, h, d)
        : new RoundedBoxGeometry(w, h, d, h > 0.3 ? 2 : 1, h > 0.3 ? 0.035 : 0.011)
    put(m, shape, x, y, z)
  }
  function dial(m: THREE.Material, r: number, x: number, y: number, z: number, d = 0.035) {
    put(m, new THREE.CylinderGeometry(r, r, d, r < 0.05 ? 16 : 36).rotateX(Math.PI / 2), x, y, z)
  }
  for (const [y, h, foot] of [
    [0.33, 0.56, 0.05],
    [0.91, 0.46, 0.07],
  ] as const) {
    box(black, 1.53, h, 1.32, 0, y, -0.74)
    box(panel, 1.55, h, 0.05, 0, y, -0.055)
    box(leather, 1.34, foot, 1.18, 0, y - (h + foot) / 2, -0.73)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 14; i++)
        box(panel, 0.008, h * 0.45, 0.024, side * 0.766, y, -1.18 + i * 0.05)
      for (const offset of [-1, 1])
        dial(black, 0.014, side * 0.72, y + offset * (h / 2 - 0.05), -0.041)
    }
    dial(lamp, 0.016, -0.639, y + 0.065, -0.026)
  }
  for (let i = 0; i < 26; i++)
    put(recess, new THREE.BoxGeometry(0.019, 0.005, 0.61), -0.6 + i * 0.048, 1.14, -0.835)
  box(recess, 0.794, 0.222, 0.036, -0.153, 0.969, -0.021)
  put(meters(), new THREE.PlaneGeometry(0.737, 0.167), -0.153, 0.969, -0.002)
  box(black, 0.025, 0.19, 0.013, -0.153, 0.969, 0)
  dial(recess, 0.173, 0.486, 0.915, -0.013)
  dial(steel, 0.14, 0.486, 0.915, 0.04, 0.1)
  dial(dialFace, 0.128, 0.486, 0.915, 0.075)
  put(steel, new THREE.TorusGeometry(0.134, 0.006, 6, 48), 0.486, 0.915, 0.088)
  put(recess, new THREE.BoxGeometry(0.009, 0.071, 0.01).rotateZ(0.58), 0.44, 0.986, 0.093)
  for (let i = -8; i <= 8; i++) {
    const tick = new THREE.BoxGeometry(0.006, i % 4 ? 0.012 : 0.024, 0.004)
    put(steel, tick.translate(0, 0.193, 0).rotateZ(i * 0.285), 0.486, 0.915, -0.029)
  }
  for (let i = 0; i < 6; i++) {
    const x = -0.473 + i * 0.125
    dial(black, 0.044, x, 0.782, 0.003, 0.075)
    dial(panel, 0.035, x, 0.782, 0.024)
    box(steel, 0.006, 0.019, 0.005, x, 0.802, 0.042)
  }
  dial(steel, 0.047, -0.639, 0.78, -0.012)
  dial(black, 0.03, -0.639, 0.78, 0.044, 0.112)

  // Cassette door, tape spools and mechanical transport keys.
  box(black, 0.81, 0.354, 0.042, -0.16, 0.389, -0.014)
  box(panel, 0.733, 0.3, 0.032, -0.16, 0.389, 0)
  box(recess, 0.56, 0.133, 0.02, -0.16, 0.405, 0.017)
  for (const x of [-0.33, 0.01]) {
    dial(panel, 0.041, x, 0.405, 0.012)
    put(steel, new THREE.TorusGeometry(0.026, 0.004, 5, 16), x, 0.405, 0.031)
  }
  for (let i = 0; i < 6; i++) box(steel, 0.11, 0.072, 0.094, -0.48 + i * 0.13, 0.131, 0.008)
  for (const x of [0.38, 0.57]) {
    dial(black, 0.077, x, 0.379, 0.015, 0.098)
    dial(dialFace, 0.061, x, 0.379, 0.05)
    box(black, 0.12, 0.043, 0.057, x, 0.2, -0.007)
  }

  // Cushions turn inward, with the band lying behind them on the desk.
  const V = THREE.Vector3
  for (const side of [-1, 1]) {
    const yaw = side * 1.12
    const x = -0.06 + side * 0.324
    function cup(material: THREE.Material, shape: THREE.BufferGeometry, distance: number) {
      put(
        material,
        shape.rotateY(yaw),
        x + distance * Math.sin(yaw),
        0.235,
        0.818 + distance * Math.cos(yaw)
      )
    }
    const pad = new THREE.TorusGeometry(0.172, 0.063, 12, 88)
    const p = pad.getAttribute('position'),
      uv = pad.getAttribute('uv')
    for (let i = 0; i < p.count; i++) {
      const angle = uv.getX(i) * Math.PI * 2
      const fold = 1 - 0.025 * Math.sin(angle * 15 + Math.sin(angle * 7)) ** 4
      p.setXYZ(i, p.getX(i) * fold, p.getY(i) * fold, p.getZ(i))
    }
    pad.computeVertexNormals()
    cup(leather, pad, -0.108)
    cup(black, new THREE.CylinderGeometry(0.217, 0.227, 0.116, 40).rotateX(Math.PI / 2), 0)
    cup(panel, new THREE.TorusGeometry(0.214, 0.009, 8, 40), 0.05)
    cup(steel, new THREE.TorusGeometry(0.18, 0.009, 8, 40), 0.059)
    cup(panel, new THREE.CylinderGeometry(0.124, 0.172, 0.066, 40).rotateX(Math.PI / 2), 0.087)
    cup(black, new THREE.CylinderGeometry(0.09, 0.09, 0.012, 32).rotateX(Math.PI / 2), 0.121)
    cup(steel, new THREE.TorusGeometry(0.085, 0.004, 6, 32), 0.128)
    cup(dialFace, new THREE.CircleGeometry(0.047, 24), 0.128)
  }
  function tube(m: THREE.Material, r: number, points: THREE.Vector3[]) {
    put(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 54, r, 10), 0, 0, 0)
  }
  for (const y of [0.21, 0.27]) {
    tube(leather, 0.05, [
      new V(-0.471, y, 0.854),
      new V(-0.558, y, 0.52),
      new V(-0.38, y, 0.207),
      new V(-0.06, y, 0.116),
      new V(0.26, y, 0.207),
      new V(0.438, y, 0.52),
      new V(0.351, y, 0.854),
    ])
  }
  tube(leather, 0.018, [
    new V(-0.639, 0.78, 0.09),
    new V(-0.786, 0.624, 0.234),
    new V(-0.821, 0.078, 0.384),
    new V(-0.679, 0.027, 0.789),
    new V(-0.515, 0.035, 0.997),
    new V(-0.443, 0.12, 0.93),
  ])
  for (const [material, geometries] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}
