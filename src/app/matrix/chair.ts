import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

function leatherMaterial() {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  let seed = 1968
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pixels = ctx.createImageData(canvas.width, canvas.height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (random() - 0.5) * 40
    pixels.data[i] = 131 + grain
    pixels.data[i + 1] = 75 + grain
    pixels.data[i + 2] = 43 + grain * 0.78
    pixels.data[i + 3] = 255
  }
  ctx.putImageData(pixels, 0, 0)
  for (let i = 0; i < 240; i++) {
    const x = random() * 768,
      y = random() * 512
    const stain = ctx.createRadialGradient(x, y, 0, x, y, 8 + random() * 72)
    stain.addColorStop(0, i % 2 ? '#ffd99325' : '#35190d38')
    stain.addColorStop(1, 'transparent')
    ctx.fillStyle = stain
    ctx.fillRect(x - 80, y - 80, 160, 160)
  }
  // Fine cracks radiate inwards from the compressed edges.
  for (let i = 0; i < 370; i++) {
    const x = random() * 768,
      y = i % 2 ? 0 : 512
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(
      x + random() * 30,
      y ? 460 : 60,
      x + (random() - 0.5) * 82,
      y + (y ? -1 : 1) * (45 + random() ** 3 * 76)
    )
    ctx.strokeStyle = i % 3 ? '#3216094c' : '#ffdf9a50'
    ctx.lineWidth = random() * 2
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.roundRect(37, 37, 694, 438, 48)
  for (const x of [136, 632]) {
    ctx.moveTo(x, 37)
    ctx.bezierCurveTo(x * 0.72 + 108, 144, x * 0.72 + 108, 368, x, 475)
  }
  ctx.strokeStyle = '#2a120963'
  ctx.lineWidth = 7
  ctx.stroke()
  ctx.setLineDash([6, 5])
  ctx.strokeStyle = '#e4b47c'
  ctx.lineWidth = 2
  ctx.stroke()
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.003, roughness: 0.54 })
}

// Both cushions use the same rolled edge. Dish the seat and sweep the
// backrest forwards at the shoulders before welding the six box faces.
function cushion(back: boolean) {
  const h = back ? 1.26 : 1.83
  const geometry = new THREE.BoxGeometry(2, h, 0.28, 20, 14, 4)
  const position = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  const normal = new THREE.Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i)
    const cx = THREE.MathUtils.clamp(x, -0.86, 0.86)
    const cy = THREE.MathUtils.clamp(y, 0.14 - h / 2, h / 2 - 0.14)
    normal.set(x - cx, y - cy, position.getZ(i)).setLength(0.14)
    const u = cx + normal.x,
      v = cy + normal.y
    const curve = back ? 0.13 * v - 0.245 * u * u : 0.06 * u * u + 0.025 * v
    position.setXYZ(i, u, v - (back ? 0.065 * u * u : 0), normal.z + curve)
    uv.setXY(i, u / 2 + 0.5, v / h + 0.5)
  }
  geometry.deleteAttribute('normal')
  const pad = mergeVertices(geometry)
  pad.computeVertexNormals()
  return back ? pad.translate(0, 2.775, 0.83) : pad.rotateX(-Math.PI / 2).translate(0, 1.69, 0)
}

export function createChair(): THREE.Group {
  const chair = new THREE.Group()
  chair.position.set(-1.45, -3.05, 3.9)
  chair.rotation.y = -0.33
  const iron = new THREE.MeshStandardMaterial({ color: 0x464541, metalness: 0.68, roughness: 0.38 })
  const chrome = new THREE.MeshStandardMaterial({
    color: 0xbfb8a3,
    metalness: 0.9,
    roughness: 0.24,
  })
  const rubber = new THREE.MeshStandardMaterial({ color: 0x21201d, roughness: 0.78 })
  const leather = leatherMaterial()
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>()
  function part(material: THREE.Material, shape: THREE.BufferGeometry) {
    const batch = batches.get(material) ?? []
    batch.push(shape.index ? shape.toNonIndexed() : shape)
    batches.set(material, batch)
  }
  const post = (radius: number, height: number) =>
    new THREE.CylinderGeometry(radius, radius, height, 16)
  function bend(points: [number, number, number][], radius: number) {
    const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
    return new THREE.TubeGeometry(path, 12, radius, 8)
  }
  part(leather, cushion(true))
  part(leather, cushion(false))
  part(iron, new RoundedBoxGeometry(1.78, 0.105, 1.58, 2, 0.05).translate(0, 1.535, 0))
  part(iron, new RoundedBoxGeometry(0.7, 0.18, 0.72, 1, 0.045).translate(0, 1.42, 0))
  part(
    chrome,
    bend(
      [
        [0, 1.42, 0],
        [0.53, 1.36, 0],
        [0.81, 1.31, -0.14],
      ],
      0.023
    )
  )
  part(rubber, new RoundedBoxGeometry(0.22, 0.076, 0.12, 1, 0.032).translate(0.86, 1.31, -0.14))

  // Twin bent steel stays wrap beneath the pan and bolt through the back.
  for (const x of [-0.53, 0.53]) {
    part(
      iron,
      bend(
        [
          [x, 1.49, -0.32],
          [x, 1.49, 0.69],
          [x, 1.58, 0.95],
          [x, 1.82, 1],
          [x, 2.32, 0.88],
        ],
        0.048
      )
    )
    part(
      iron,
      new RoundedBoxGeometry(0.18, 0.36, 0.075, 2, 0.035).rotateX(0.13).translate(x, 2.4, 0.86)
    )
    for (const y of [2.33, 2.51]) {
      part(
        chrome,
        post(0.027, 0.02)
          .rotateX(Math.PI / 2)
          .translate(x, y, 0.91 + (y - 2.4) * 0.13)
      )
    }
  }
  part(iron, post(0.148, 0.57).translate(0, 0.72, 0))
  part(chrome, post(0.092, 0.46).translate(0, 1.18, 0))
  part(rubber, post(0.156, 0.066).translate(0, 1, 0))
  part(iron, post(0.22, 0.19).translate(0, 0.52, 0))
  for (let i = 0; i < 5; i++) {
    const yaw = i * Math.PI * 0.4
    part(
      iron,
      bend(
        [
          [0, 0.515, 0],
          [0, 0.5, 0.33],
          [0, 0.37, 0.88],
          [0, 0.36, 1.11],
        ],
        0.077
      ).rotateY(yaw)
    )
    part(iron, post(0.085, 0.154).translate(0, 0.36, 1.1).rotateY(yaw))
    part(chrome, post(0.055, 0.19).translate(0, 0.265, 1.08).rotateY(yaw))
    part(
      iron,
      new RoundedBoxGeometry(0.08, 0.15, 0.215, 1, 0.035).translate(0, 0.19, 1.12).rotateY(yaw)
    )
    for (const side of [-1, 1]) {
      part(
        rubber,
        post(0.135, 0.07)
          .rotateZ(Math.PI / 2)
          .translate(side * 0.069, 0.135, 1.17)
          .rotateY(yaw)
      )
      part(
        iron,
        post(0.074, 0.012)
          .rotateZ(Math.PI / 2)
          .translate(side * 0.105, 0.135, 1.17)
          .rotateY(yaw)
      )
    }
  }
  for (const [material, shapes] of batches) {
    const mesh = new THREE.Mesh(mergeGeometries(shapes), material)
    mesh.receiveShadow = mesh.castShadow = true
    chair.add(mesh)
  }
  return chair
}
