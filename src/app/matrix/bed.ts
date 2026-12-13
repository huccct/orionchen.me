import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI, abs, max } = Math
const ridge = (distance: number) => Math.exp(-distance * distance)

function textile(plaid: boolean) {
  const pixels = new Uint8Array(256 * 256 * 4)
  let seed = 826
  for (let i = 0; i < pixels.length; i += 4) {
    const x = (i >> 2) % 256,
      y = i >> 10
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const weave = 0.9 + (seed >>> 24) / 1400 + ((x + y) % 2 ? 0.045 : -0.045)
    const warp = abs(x - 128),
      weft = abs(y - 128)
    const pin = abs(warp - 50) < 3 || abs(weft - 50) < 3 || warp < 2 || weft < 2
    const dark = Number(warp < 36) + Number(weft < 36)
    const fade = plaid ? 1 - 0.24 * dark : 0.93 + 0.05 * cos(x * 0.49)
    pixels[i] = weave * (plaid ? (pin ? 198 : 143 * fade) : 211 * fade)
    pixels[i + 1] = weave * (plaid ? (pin ? 184 : 146 * fade) : 200 * fade)
    pixels[i + 2] = weave * (plaid ? (pin ? 140 : 117 * fade + 16 * dark) : 167 * fade)
    pixels[i + 3] = 255
  }
  const map = new THREE.DataTexture(pixels, 256, 256)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(plaid ? 4 : 2, plaid ? 7 : 3)
  map.colorSpace = THREE.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.0018,
    roughness: 0.94,
    side: THREE.DoubleSide,
    vertexColors: plaid,
  })
}

function quilt() {
  const cloth = new THREE.PlaneGeometry(1, 1, 72, 102)
  const points = cloth.getAttribute('position')
  const colors = []
  for (let i = 0; i < points.count; i++) {
    const u = (i % 73) / 72,
      row = Math.floor(i / 73) - 14
    const across = 4.25 * u - 2.4
    // The first rows turn back over the blanket, around a soft roll at the head.
    const turn = THREE.MathUtils.clamp(-row / 5, 0, 1) * PI
    const start = -0.71 + 0.22 * across + 0.13 * sin(3 * across)
    const end = 4.77 + 0.045 * sin(across * 4)
    const z =
      start +
      (max(0, row) / 88) * (end - start) +
      (max(0, -5 - row) * (0.6 + 0.16 * sin(across * 2))) / 9 -
      0.09 * sin(turn)
    const edge = max(0, abs(across) - 1.425)
    const bend = Math.min(PI / 2, edge / 0.17)
    const drop = max(0, edge - (0.17 * PI) / 2)
    const x = across - Math.sign(across) * (edge - 0.17 * sin(bend))
    const diagonal = z - 0.47 * x - 0.13 * sin(x * 4)
    const wrinkle =
      0.055 * sin(4 * z + 2 * x) + 0.025 * sin(7 * x - 6 * z) + 0.017 * sin(11 * x + 5 * z)
    const loft =
      0.14 +
      wrinkle +
      0.29 * ridge((diagonal - 0.48) * 3) +
      0.17 * ridge((diagonal - 3.4) * 4) +
      0.22 * ridge((x + 0.64 + 0.18 * sin(z * 2)) * 3.2) +
      0.14 * ridge((z + 0.4 * x - 2.2) * 4)
    const gather = 0.036 * sin(8 * z + drop) + 0.021 * sin(14 * z - 2 * drop)
    const roll = 0.091 * (1 - cos(turn))
    const y =
      -1.34 +
      loft * (1 - 0.8 * sin(bend)) * (1 - THREE.MathUtils.smoothstep(row, 80, 88)) +
      roll * cos(bend) -
      0.17 * (1 - cos(bend)) -
      drop * (1 + 0.14 * sin(2 * z))
    points.setXYZ(i, x + (gather + Math.sign(across) * roll * 0.1) * sin(bend), y, z)
    const shade =
      row < -12 || u === 0 || u === 1 || row === 88 ? 0.45 : row < 0 ? 1.23 : 0.91 + wrinkle
    colors.push(shade, shade, shade)
  }
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  cloth.computeVertexNormals()
  return cloth
}

export function createBed() {
  const bed = new THREE.Group()
  bed.position.x = 6.35
  function add(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const part = new THREE.Mesh(geometry, material)
    part.castShadow = part.receiveShadow = true
    bed.add(part)
  }
  const linen = textile(false)
  const steel = new THREE.MeshStandardMaterial({
    color: 0x556057,
    map: linen.map,
    metalness: 0.48,
    roughness: 0.43,
  })
  const brass = new THREE.MeshStandardMaterial({
    color: 0xb29159,
    map: linen.map,
    metalness: 0.65,
    roughness: 0.38,
  })
  const frame = [],
    fittings = []
  for (const side of [-1, 1]) {
    frame.push(new THREE.BoxGeometry(0.096, 0.17, 7.66).translate(1.49 * side, -1.95, 1.21))
  }
  for (const [z, top] of [
    [-2.62, 0.12],
    [5.04, -1.46],
  ] as const) {
    for (const side of [-1, 1]) {
      const x = 1.56 * side
      frame.push(
        new THREE.CylinderGeometry(0.065, 0.065, top + 3.05, 16).translate(x, (top - 3.05) / 2, z)
      )
      fittings.push(new THREE.SphereGeometry(0.087, 16, 10).translate(x, top, z))
      for (const y of [top - 0.135, -1.95, -2.974])
        fittings.push(new THREE.CylinderGeometry(0.078, 0.078, 0.052, 16).translate(x, y, z))
    }
    frame.push(
      new THREE.CylinderGeometry(0.055, 0.055, 3.12, 12).rotateZ(PI / 2).translate(0, -1.95, z)
    )
    const arch = (x: number) => top - 0.16 + 0.185 * (1 - (x / 1.56) ** 2)
    const curve = Array.from({ length: 13 }, (_, i) => {
      const x = (i - 6) * 0.26
      return new THREE.Vector3(x, arch(x), z)
    })
    frame.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), 24, 0.052, 12))
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.39
      frame.push(
        new THREE.CylinderGeometry(0.027, 0.027, arch(x) + 1.95, 10).translate(
          x,
          (arch(x) - 1.95) / 2,
          z
        )
      )
    }
  }
  add(mergeGeometries(frame), steel)
  add(mergeGeometries(fittings), brass)
  add(new RoundedBoxGeometry(3.07, 0.54, 7.45, 4, 0.124).translate(0, -1.6, 1.21), linen)

  // Pinch the pillow towards the welt, with a shallow hollow in its centre.
  const pillow = new THREE.SphereGeometry(1, 64, 24)
  const p = pillow.getAttribute('position')
  const soft = (value: number) => Math.sign(value) * abs(value) ** 0.55
  const welt = []
  for (let i = 0; i < p.count; i++) {
    const x = soft(p.getX(i)),
      y = soft(p.getY(i)),
      z = soft(p.getZ(i))
    const crease = 0.028 * sin(x * 25 + z * 5) * z ** 6 + 0.023 * sin(z * 19 + x) * x ** 6
    const height = 0.29 * y - 0.12 * z + crease - 0.13 * max(0, y) * ridge(2 * x) * ridge(2 * z)
    p.setXYZ(i, x * 1.21, height, z * 0.64)
    if (Math.floor(i / 65) === 12 && i % 65 !== 64)
      welt.push(new THREE.Vector3(x * 1.21, height, z * 0.64))
  }
  pillow.computeVertexNormals()
  const seam = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(welt, true), 72, 0.014, 5, true)
  add(mergeGeometries([pillow, seam]).rotateY(-0.126).translate(-0.13, -1.105, -1.72), linen)
  add(quilt(), textile(true))
  return bed
}
