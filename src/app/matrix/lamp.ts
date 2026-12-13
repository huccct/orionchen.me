import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { drawOrion } from './table'

const turned = (...profile: [number, number][]) =>
  new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
    48
  )

function add(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = material instanceof THREE.MeshStandardMaterial
  parent.add(mesh)
}

// The linear map puts chipped enamel, tarnish and rough patches in the same places.
function patina() {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 320
  const ctx = canvas.getContext('2d')!
  let seed = 893
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  ctx.fillStyle = '#3b403e'
  ctx.fillRect(0, 0, 768, 320)
  for (let i = 0; i < 1800; i++) {
    const x = random() * 768,
      y = random() * 320
    const worn = y > 240 || y < 32 || x < 34 || x > 730
    ctx.fillStyle = i % 3 ? '#160d0a49' : worn ? '#ffc36ca0' : '#bfa88773'
    for (let j = 0; j < (worn ? 10 : 4); j++) {
      const size = 0.5 + random() ** 4 * 2.7
      ctx.fillRect(x + random() * 15, y + random() * 7, size * 1.6, size)
    }
  }
  return new THREE.CanvasTexture(canvas)
}

function goldLeaf() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 384
  const ink = canvas.getContext('2d')!
  ink.fillStyle = '#393a34'
  ink.fillRect(0, 0, 1024, 384)
  ink.fillStyle = ink.strokeStyle = '#e6bd7e'
  ink.fillRect(0, 11, 1024, 6)
  ink.fillRect(0, 336, 1024, 3)
  ink.translate(367, 70)
  ink.scale(0.88, 0.88)
  ink.lineWidth = 6
  drawOrion(ink)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function createLamp() {
  const group = new THREE.Group()
  const lamp = new THREE.Group()
  group.add(lamp)
  const wear = patina()
  const enamel = new THREE.MeshStandardMaterial({
    color: 0x626059,
    map: wear,
    bumpMap: wear,
    bumpScale: 0.0011,
    roughnessMap: wear,
    metalness: 0.43,
    roughness: 0.79,
  })
  const brass = new THREE.MeshStandardMaterial({
    color: 0xd8a963,
    metalness: 0.78,
    bumpMap: wear,
    bumpScale: 0.0007,
    roughnessMap: wear,
  })
  const rubber = new THREE.MeshStandardMaterial({ color: 0x151917, roughness: 0.76 })
  const bulb = new THREE.MeshBasicMaterial({
    color: 0xffefbd,
    vertexColors: true,
    toneMapped: false,
  })

  // The balancing springs and the two rails share the pivots' local vertical axis.
  const foot = new THREE.Vector3(-3.33, 0.31, 0.32)
  const elbow = new THREE.Vector3(-3.65, 1.54, 0.32)
  const hinge = new THREE.Vector3(-2.88, 2.32, 0.32)
  const base = turned(
    [0, 0],
    [0.4, 0],
    [0.43, 0.018],
    [0.43, 0.04],
    [0.422, 0.045],
    [0.422, 0.105],
    [0.41, 0.13],
    [0.378, 0.146],
    [0.16, 0.163],
    [0.107, 0.18],
    [0.084, 0.21],
    [0.084, 0.29],
    [0, 0.29]
  )
  add(lamp, base.translate(foot.x, 0, foot.z), enamel)
  add(
    lamp,
    new THREE.TorusGeometry(0.422, 0.006, 6, 48)
      .rotateX(Math.PI / 2)
      .translate(foot.x, 0.046, foot.z),
    brass
  )

  const arms = []
  const springs = []
  for (const [start, end] of [
    [foot, elbow],
    [elbow, hinge],
  ] as const) {
    const delta = end.clone().sub(start)
    const angle = Math.atan2(-delta.x, delta.y)
    const length = delta.length()
    for (const side of [-1, 1]) {
      arms.push(
        new RoundedBoxGeometry(0.043, length, 0.076, 1, 0.008)
          .translate(side * 0.059, length / 2, 0)
          .rotateZ(angle)
          .translate(start.x, start.y, start.z)
      )
    }
    const coil = Array.from({ length: 161 }, (_, i) => {
      const a = (i * Math.PI) / 4
      return new THREE.Vector3(
        0.023 * Math.cos(a),
        0.08 + (length * 0.47 * i) / 160,
        0.023 * Math.sin(a)
      )
    })
    coil.push(new THREE.Vector3(0, length - 0.08, 0))
    springs.push(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 164, 0.006, 5)
        .rotateZ(angle)
        .translate(start.x, start.y, start.z)
    )
  }
  arms.push(new RoundedBoxGeometry(0.35, 0.075, 0.085, 1, 0.014).translate(-2.72, 2.32, 0.32))
  add(lamp, mergeGeometries(arms), enamel)
  add(lamp, mergeGeometries(springs), brass)
  const joints = [foot, elbow, hinge]
  add(
    lamp,
    mergeGeometries(
      joints.map(({ x, y, z }) =>
        new THREE.CylinderGeometry(0.097, 0.097, 0.118, 24).rotateX(Math.PI / 2).translate(x, y, z)
      )
    ),
    enamel
  )
  add(
    lamp,
    mergeGeometries(
      joints.flatMap(({ x, y, z }) => [
        new THREE.CylinderGeometry(0.058, 0.058, 0.125, 24).rotateX(Math.PI / 2).translate(x, y, z),
        new THREE.CylinderGeometry(0.029, 0.044, 0.145, 6).rotateX(Math.PI / 2).translate(x, y, z),
      ])
    ),
    brass
  )
  add(
    lamp,
    mergeGeometries(
      joints.map(({ x, y, z }) =>
        new THREE.BoxGeometry(0.048, 0.008, 0.004).rotateZ(0.7).translate(x, y, z + 0.073)
      )
    ),
    rubber
  )
  const cord = [
    [-2.61, 2.58, 0.32],
    [-2.8, 2.69, 0.26],
    [-2.93, 2.29, 0.22],
    [-3.31, 1.94, 0.23],
    [-3.73, 1.61, 0.22],
    [-3.65, 1.28, 0.23],
    [-3.4, 0.56, 0.23],
    [-3.39, 0.24, 0.21],
    [-3.48, 0.034, -0.11],
    [-3.52, 0.018, -0.17],
    [-3.59, 0.018, -0.24],
    [-4.03, 0.018, -0.64],
    [-3.66, 0.018, -1.48],
    [-3.15, 0.018, -2.62],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
  add(lamp, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cord), 80, 0.016, 8), rubber)

  const shade = new THREE.Group()
  shade.position.set(-2.38, 2.01, 0.49)
  shade.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(-0.31, 0.92, -0.236).normalize()
  )
  lamp.add(shade)
  const shell = turned(
    [0.411, 0.01],
    [0.413, -0.006],
    [0.428, -0.009],
    [0.434, 0.002],
    [0.429, 0.026],
    [0.414, 0.035],
    [0.395, 0.104],
    [0.37, 0.167],
    [0.339, 0.226],
    [0.303, 0.279],
    [0.26, 0.325],
    [0.207, 0.365],
    [0.157, 0.391],
    [0.157, 0.421],
    [0.169, 0.426],
    [0.169, 0.449],
    [0.153, 0.459],
    [0.15, 0.685],
    [0.14, 0.707],
    [0.124, 0.712],
    [0.053, 0.717],
    [0.05, 0.766],
    [0, 0.766]
  )
  add(shade, shell, enamel)
  const vents = Array.from({ length: 14 }, (_, i) =>
    new RoundedBoxGeometry(0.032, 0.156, 0.012, 1, 0.006)
      .translate(0, 0.57, 0.151)
      .rotateY((i * Math.PI) / 7)
  )
  add(shade, mergeGeometries(vents), rubber)
  add(
    shade,
    new THREE.TorusGeometry(0.424, 0.007, 6, 48).rotateX(Math.PI / 2).translate(0, -0.008, 0),
    brass
  )
  const reflector = turned(
    [0, -0.062],
    [0.065, -0.05],
    [0.105, -0.02],
    [0.136, 0.023],
    [0.144, 0.079],
    [0.129, 0.149],
    [0.091, 0.201],
    [0.094, 0.328],
    [0.172, 0.358],
    [0.248, 0.305],
    [0.32, 0.218],
    [0.38, 0.094],
    [0.412, 0.003]
  )
  const positions = reflector.getAttribute('position')
  const tones = []
  const rim = new THREE.Color(0xff8625)
  for (let i = 0; i < positions.count; i++) {
    const r = Math.hypot(positions.getX(i), positions.getZ(i))
    const color = new THREE.Color().lerp(rim, THREE.MathUtils.smoothstep(r, 0.144, 0.411))
    tones.push(color.r, color.g, color.b)
  }
  reflector.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3))
  add(shade, reflector, bulb)

  const pages = new THREE.MeshStandardMaterial({
    color: 0xbb9d65,
    roughness: 0.95,
    bumpMap: wear,
    bumpScale: 0.002,
  })
  const edges = new THREE.MeshStandardMaterial({ color: 0x654b30, roughness: 0.87 })
  let height = 0
  for (const [x, yaw, thickness, color] of [
    [-2.39, 0.07, 0.166, 0xa07c53],
    [-2.4, Math.PI - 0.075, 0.138, 0x686e5e],
    [-2.38, 0.125, 0.172, 0x986848],
  ] as const) {
    const book = new THREE.Group()
    book.position.set(x, height + thickness / 2, -0.05)
    book.rotation.y = yaw
    group.add(book)
    height += thickness
    const covers = [-1, 1].map((side) =>
      new RoundedBoxGeometry(0.91, 0.018, 0.7, 1, 0.005).translate(
        0,
        (side * (thickness - 0.018)) / 2,
        0
      )
    )
    covers.push(new RoundedBoxGeometry(0.91, thickness, 0.062, 2, 0.027).translate(0, 0, 0.32))
    add(
      book,
      mergeGeometries(covers),
      new THREE.MeshStandardMaterial({
        color,
        map: wear,
        bumpMap: wear,
        bumpScale: 0.002,
        roughness: 0.7,
      })
    )
    add(
      book,
      new RoundedBoxGeometry(0.875, thickness - 0.033, 0.626, 1, 0.007).translate(0, 0, -0.015),
      pages
    )
    const leaves = Array.from({ length: 7 }, (_, i) =>
      new THREE.BoxGeometry(0.878, 0.003, 0.616).translate(
        0,
        ((i - 3) * (thickness - 0.042)) / 7,
        -0.021 + Math.sin(i * 2) * 0.003
      )
    )
    add(book, mergeGeometries(leaves), edges)
    add(
      book,
      mergeGeometries(
        [-0.39, -0.35, 0.35, 0.39].map((offset) =>
          new THREE.BoxGeometry(0.008, thickness - 0.015, 0.004).translate(offset, 0, 0.35)
        )
      ),
      brass
    )
  }

  const mug = new THREE.Group()
  mug.position.set(-1.98, 0, 0.98)
  mug.rotation.y = 0.25
  group.add(mug)
  const foil = goldLeaf()
  const glaze = new THREE.MeshStandardMaterial({
    map: foil,
    emissiveMap: foil,
    emissive: 0x574b39,
    emissiveIntensity: 0.45,
    roughness: 0.19,
    bumpMap: wear,
    bumpScale: 0.0004,
  })
  const cup = turned(
    [0, 0.04],
    [0.174, 0.04],
    [0.199, 0.055],
    [0.21, 0.091],
    [0.222, 0.55],
    [0.22, 0.564],
    [0.212, 0.569],
    [0.203, 0.566],
    [0.2, 0.556],
    [0.19, 0.106],
    [0, 0.087]
  )
  const handle = [
    [0.202, 0.436],
    [0.32, 0.449],
    [0.372, 0.397],
    [0.375, 0.259],
    [0.32, 0.168],
    [0.196, 0.152],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0))
  // Wrap the print by physical height and keep the seam at the back of the cup.
  cup.rotateY(Math.PI)
  const uv = cup.getAttribute('uv')
  for (let i = 0; i < uv.count; i++)
    uv.setY(i, (cup.getAttribute('position').getY(i) - 0.04) / 0.529)
  const grip = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handle), 32, 0.029, 10)
  grip.getAttribute('uv').array.fill(0.3)
  add(mug, mergeGeometries([cup, grip]), glaze)
  add(mug, turned([0, 0], [0.28, 0], [0.305, 0.01], [0.305, 0.03], [0.29, 0.04], [0, 0.04]), edges)
  add(
    mug,
    new THREE.CylinderGeometry(0.201, 0.201, 0.008, 48).translate(0, 0.493, 0),
    new THREE.MeshStandardMaterial({ color: 0x1b0f08, roughness: 0.09 })
  )
  return { group, lamp, bulb }
}
