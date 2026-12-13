import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Key = string | [legend: string, width: number, height?: number] | number

export function createKeyboard(): THREE.Group {
  const group = new THREE.Group()
  const graphite = new THREE.MeshStandardMaterial({ color: '#65655b', roughness: 0.64 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#181a17', roughness: 0.82 })
  const ivory = new THREE.MeshStandardMaterial({ color: '#b6b4a4', roughness: 0.54 })

  function add(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const part = new THREE.Mesh(geometry, material)
    part.castShadow = part.receiveShadow = true
    group.add(part)
    return part
  }

  // The back of the deck sits higher than the wrist edge.
  const pitch = 0.129
  const left = -11.5 * pitch
  const rowZ = [0.707, 0.964, 1.147, 1.33, 1.513, 1.696]
  const slope = 0.046
  const deck = (z: number) => 0.106 + slope * (1.23 - z)
  add(new RoundedBoxGeometry(3.065, 0.044, 1.386, 2, 0.016), rubber).position.set(0, 0.022, 1.23)
  const shell = new RoundedBoxGeometry(3.1, 0.07, 1.42, 3, 0.018)
  const vertices = shell.attributes.position!
  for (let i = 0; i < vertices.count; i++) {
    const z = vertices.getZ(i)
    vertices.setY(i, 0.036 + (vertices.getY(i) + 0.035) * (1 - (slope * z) / 0.07))
  }
  shell.computeVertexNormals()
  add(shell, graphite).position.z = 1.23

  const wells: THREE.BufferGeometry[] = []
  function well(start: number, units: number, z: number, depth: number) {
    wells.push(
      new RoundedBoxGeometry(units * pitch, 0.009, depth, 1, 0.004)
        .rotateX(slope)
        .translate(left + (start + units / 2) * pitch, deck(z), z)
    )
  }
  for (const start of [2, 6.5, 11]) well(start, 4, rowZ[0]!, 0.184)
  well(0, 1, rowZ[0]!, 0.184)
  well(15.5, 3, rowZ[0]!, 0.184)
  well(0, 15, 1.33, 0.916)
  well(15.5, 3, 1.056, 0.367)
  well(16.5, 1, 1.513, 0.184)
  well(15.5, 3, 1.696, 0.184)
  well(19, 4, 1.33, 0.916)
  add(mergeGeometries(wells), rubber)

  // The legends live on the keycaps themselves. One atlas keeps the whole set in one draw.
  const atlas = document.createElement('canvas')
  atlas.width = 2048
  atlas.height = 640
  const ink = atlas.getContext('2d')!
  ink.textAlign = 'center'
  ink.textBaseline = 'middle'
  const keys: THREE.BufferGeometry[] = []
  let seed = 101
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function row(index: number, column: number, layout: Key[]) {
    for (const key of layout) {
      if (typeof key === 'number') {
        column += key
        continue
      }
      const [legend, w = 1, h = 1] = typeof key === 'string' ? [key] : key
      const x = left + (column + w / 2) * pitch
      const z = rowZ[index]! + (h - 1) * 0.0915
      const u = 24 + column * 86
      const v = 24 + index * 98
      const accent = legend === 'Enter' && w > 1
      const light =
        (legend.length === 1 && column < 15) || (column >= 19 && /^[0-9.]$/.test(legend))
      const worn = ' AERSDFTIO'.includes(legend)
      ink.fillStyle = accent ? '#65816d' : light ? (worn ? '#cac4ad' : '#bdbdab') : '#61635a'
      ink.fillRect(u, v, w * 86, h * 98)
      // A polished contact patch, with grime collecting at the key's shoulder.
      const cx = u + w * 43,
        cy = v + h * 49
      const wear = ink.createRadialGradient(cx - 6, cy, 5, cx, cy, w * 47)
      wear.addColorStop(0, worn ? '#fff4d935' : '#fff8db12')
      wear.addColorStop(1, '#311e0e46')
      ink.fillStyle = wear
      ink.fillRect(u, v, w * 86, h * 98)
      ink.fillStyle = light ? '#292b25' : '#e2e0ce'
      ink.globalAlpha = worn ? 0.69 : 0.95
      ink.font = `bold ${legend.length === 1 ? 39 : 25}px Arial, sans-serif`
      ink.fillText(legend, cx, cy, w * 58)
      ink.globalAlpha = 1
      for (let i = 0; i < 28 * w; i++) {
        ink.fillStyle = i % 3 ? '#33241938' : '#fff6d63b'
        ink.fillRect(u + random() * w * 84, v + random() * h * 95, 0.6 + random() * 3, 1.4)
      }
      column += w

      const width = pitch * w - 0.009
      const depth = 0.183 * h - 0.017
      const cap = new RoundedBoxGeometry(width, 0.076, depth, 1, 0.014)
      const position = cap.attributes.position!
      const uv = cap.attributes.uv!
      const color = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3)
      for (let i = 0; i < position.count; i++) {
        const t = position.getY(i) / 0.076 + 0.5
        const dx = position.getX(i) * (1 - (0.022 * t) / width)
        const dz = position.getZ(i) * (1 - (0.029 * t) / depth)
        position.setXYZ(i, dx, position.getY(i), dz)
        uv.setXY(
          i,
          (u + w * 43 + dx * 640) / atlas.width,
          1 - (v + h * 49 + dz * 510) / atlas.height
        )
        const ao = 0.26 + 0.74 * t
        color.setXYZ(i, ao, ao, ao)
      }
      cap.setAttribute('color', color)
      cap.computeVertexNormals()
      cap.rotateX(0.085 - index * 0.013)
      keys.push(cap.translate(x, deck(z) + 0.043, z))
    }
  }
  const fn = Array.from({ length: 12 }, (_, i) => `F${i + 1}`)
  row(0, 0, ['Esc', 1, ...fn.slice(0, 4), 0.5, ...fn.slice(4, 8), 0.5, ...fn.slice(8)])
  row(1, 0, [...'`1234567890-=', ['Backspace', 2]])
  row(2, 0, [['Tab', 1.5], ...'QWERTYUIOP[]', ['\\', 1.5]])
  row(3, 0, [['Caps Lock', 1.75], ..."ASDFGHJKL;'", ['Enter', 2.25]])
  row(4, 0, [['Shift', 2.25], ...'ZXCVBNM,./', ['Shift', 2.75]])
  row(5, 0, [['Ctrl', 1.5], 1, ['Alt', 1.5], [' ', 7], ['Alt', 1.5], 1, ['Ctrl', 1.5]])
  row(0, 15.5, ['Print', 'Scroll', 'Pause'])
  row(1, 15.5, ['Ins', 'Home', 'PgUp'])
  row(2, 15.5, ['Del', 'End', 'PgDn'])
  row(4, 16.5, ['↑'])
  row(5, 15.5, ['←', '↓', '→'])
  row(1, 19, ['Num', '/', '*', '-'])
  row(2, 19, ['7', '8', '9', ['+', 1, 2]])
  row(3, 19, ['4', '5', '6'])
  row(4, 19, ['1', '2', '3', ['Enter', 1, 2]])
  row(5, 19, [['0', 2], '.'])
  const map = new THREE.CanvasTexture(atlas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  add(
    mergeGeometries(keys),
    new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.58 })
  )
  const led = new THREE.MeshBasicMaterial({ color: '#9ed675' })
  for (let i = 0; i < 3; i++) {
    add(new RoundedBoxGeometry(0.052, 0.011, 0.021, 1, 0.004), i === 0 ? led : rubber).position.set(
      1.08 + 0.143 * i,
      deck(0.707),
      0.707
    )
  }

  // The two mouse buttons and palm rest share a curved profile across their seams.
  function mousePart(x: number, z: number, width: number, depth: number, base: boolean) {
    const part = new THREE.BoxGeometry(width, 0.18, depth, 18, 10, 22)
    const radius = base ? 0.063 : 0.038
    const half = new THREE.Vector3(width / 2, 0.09, depth / 2).subScalar(radius)
    const min = half.clone().negate()
    const point = new THREE.Vector3()
    const core = new THREE.Vector3()
    const p = part.attributes.position!
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i)
      core.copy(point).clamp(min, half)
      point.sub(core).setLength(radius).add(core)
      const u = (point.x + x) / 0.24
      const v = (point.z + z) / 0.37
      const height = 0.166 - 0.046 * u * u - 0.072 * v * v + 0.026 * v
      const t = (point.y + 0.09) / 0.18
      p.setXYZ(
        i,
        0.24 * u * (1 - 0.106 * v * v + 0.042 * v),
        base ? t * 0.065 : 0.066 + t * height,
        0.37 * v
      )
    }
    part.computeVertexNormals()
    return part.rotateY(0.23).translate(2.03, 0, 1.44)
  }
  add(mousePart(0, 0, 0.48, 0.74, true), rubber)
  add(
    mergeGeometries([
      mousePart(0, 0.16, 0.48, 0.42, false),
      mousePart(-0.122, -0.214, 0.234, 0.312, false),
      mousePart(0.122, -0.214, 0.234, 0.312, false),
    ]),
    ivory
  )
  const mouseCord = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.949, 0.087, 1.095),
    new THREE.Vector3(1.94, 0.028, 0.921),
    new THREE.Vector3(2.078, 0.018, 0.639),
    new THREE.Vector3(1.741, 0.019, 0.244),
    new THREE.Vector3(1.803, 0.021, -0.568),
    new THREE.Vector3(1.611, 0.093, -1.802),
  ])
  const keyboardCord = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.212, 0.087, 0.538),
    new THREE.Vector3(-1.245, 0.059, 0.361),
    new THREE.Vector3(-1.661, 0.026, 0.282),
    new THREE.Vector3(-1.753, 0.024, -0.139),
    new THREE.Vector3(-1.611, 0.063, -1.635),
  ])
  add(
    mergeGeometries([
      new THREE.TubeGeometry(mouseCord, 52, 0.015, 8),
      new THREE.TubeGeometry(keyboardCord, 40, 0.019, 8),
    ]),
    rubber
  )
  return group
}
