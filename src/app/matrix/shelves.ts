import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function createShelves(): THREE.Group {
  const group = new THREE.Group()
  group.position.x = -6.335
  let seed = 1959
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const board = document.createElement('canvas')
  board.width = 512
  board.height = 128
  const grain = board.getContext('2d')!
  grain.fillStyle = '#916143'
  grain.fillRect(0, 0, 512, 128)
  for (let j = 0; j < 780; j++) {
    const y = random() * 132 - 2
    grain.strokeStyle = j % 4 ? '#29131027' : '#ffc57751'
    grain.lineWidth = random() * 1.4
    grain.beginPath()
    grain.moveTo(0, y)
    grain.bezierCurveTo(96, y + random() * 4, 316, y + 6 * Math.sin(y / 9), 512, y)
    grain.stroke()
  }
  const oak = new THREE.CanvasTexture(board)
  oak.colorSpace = THREE.SRGBColorSpace
  const wood = new THREE.MeshStandardMaterial({
    map: oak,
    bumpMap: oak,
    bumpScale: 0.004,
    roughness: 0.57,
  })
  const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
  const metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.53,
    roughness: 0.36,
  })
  const amber = new THREE.MeshBasicMaterial({ color: 0xffad53, toneMapped: false })
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>()
  const black = 0x282923,
    brass = 0xc9a56c,
    silver = 0xb2ac99
  function put(
    material: THREE.Material,
    geometry: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    color?: number
  ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    if (color !== undefined) {
      const tint = new THREE.Color(color)
      const rgb = new THREE.BufferAttribute(
        new Float32Array(g.getAttribute('position').count * 3),
        3
      )
      for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, tint.r, tint.g, tint.b)
      g.setAttribute('color', rgb)
    }
    if (!parts.has(material)) parts.set(material, [])
    parts.get(material)!.push(g.translate(x, y, z))
  }
  function box(
    color: number,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    m = matte
  ) {
    put(m, new THREE.BoxGeometry(w, h, d), x, y, z, color)
  }
  function disc(color: number, r: number, depth: number, x: number, y: number, z: number) {
    put(metal, new THREE.CylinderGeometry(r, r, depth, 28).rotateX(Math.PI / 2), x, y, z, color)
  }

  // Stained side panels, inset back, overhanging cornice and brass shelf pins.
  box(0x30221b, 3.16, 7.24, 0.065, 0, 0.65, -2.73)
  for (const side of [-1, 1]) {
    put(
      wood,
      new RoundedBoxGeometry(7.28, 0.115, 1.28, 1, 0.014).rotateZ(Math.PI / 2),
      side * 1.57,
      0.59,
      -2.11
    )
    box(black, 0.083, 7.17, 0.079, side * 1.57, 0.65, -1.443, metal)
  }
  for (const top of [-2.81, -1.59, -0.39, 0.82, 2.02, 3.21, 4.32]) {
    put(wood, new RoundedBoxGeometry(3.14, 0.095, 1.29, 1, 0.013), 0, top - 0.0475, -2.114)
    for (const side of [-1, 1]) disc(brass, 0.023, 0.012, side * 1.57, top - 0.054, -1.402)
  }
  for (const y of [-2.98, 4.22, 4.36])
    put(wood, new RoundedBoxGeometry(3.35, y < 0 ? 0.14 : 0.08, 1.39, 2, 0.024), 0, y, -2.085)

  // One printed cloth atlas for the rounded spines. The page blocks sit behind them.
  const atlas = document.createElement('canvas')
  atlas.width = 1024
  atlas.height = 256
  const ink = atlas.getContext('2d')!
  const titles = [
    '黑客与画家',
    'CAPITAL',
    '摄影笔记',
    'THE MOM TEST',
    '禅与摩托车维修艺术',
    'ORION',
    '史蒂夫·乔布斯传',
    'STUDIES',
  ]
  ink.textAlign = 'center'
  titles.forEach((title, i) => {
    const x = i * 128
    const cloth = ink.createLinearGradient(x, 0, x + 128, 0)
    for (const [stop, color] of [
      [0, '#473b33'],
      [0.25, '#fdf4d5'],
      [0.68, '#d8cbb4'],
      [1, '#63554a'],
    ] as const)
      cloth.addColorStop(stop, color)
    ink.fillStyle = cloth
    ink.fillRect(x, 0, 128, 256)
    ink.fillStyle = '#342b24'
    for (const y of [19, 23, 203, 230]) ink.fillRect(x + 14, y, 100, 2)
    ink.font = 'bold 21px serif'
    ink.fillText(String(i + 1).padStart(2, '0'), x + 64, 224)
    if (i % 2) {
      ink.save()
      ink.translate(x + 48, 113)
      ink.rotate(-Math.PI / 2)
      ink.scale(1, 2.4)
      ink.fillText(title, 0, 0, 152)
      ink.restore()
    } else {
      ink.font = 'bold 42px serif'
      ink.save()
      ink.scale(1, 0.48)
      Array.from(title).forEach((letter, k) => ink.fillText(letter, x + 64, 136 + k * 39))
      ink.restore()
    }
  })
  const map = new THREE.CanvasTexture(atlas)
  map.colorSpace = THREE.SRGBColorSpace
  const binding = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.67 })
  const palette = [0x9c654d, 0xd1b989, 0x55746a, 0x958658, 0x7f443c, 0x849691, 0xac915e, 0x6e7281]
  function books(start: number, end: number, y: number) {
    let last = -1
    for (let left = start; left < end - 0.12; ) {
      const w = Math.min(end - left, 0.115 + random() * 0.134)
      const h = 0.69 + random() * 0.29
      const z = -1.65 - random() * 0.17
      const lean = end - left < 0.42 ? 0.11 : 0
      const index = (last + 1 + Math.floor(random() * 7)) % 8
      last = index
      const color = palette[index]!
      const x = left + w / 2 + (h * lean) / 2
      const core = new THREE.BoxGeometry(w - 0.018, h - 0.034, 0.75).rotateZ(-lean)
      put(matte, core, x, y + h / 2, z - 0.401, 0xbba77e)
      for (const side of [-1, 1])
        put(
          matte,
          new THREE.BoxGeometry(0.011, h, 0.788).rotateZ(-lean),
          x + (side * (w - 0.011)) / 2,
          y + h / 2,
          z - 0.4,
          color
        )
      const spine = new RoundedBoxGeometry(w, h, 0.072, 1, 0.036)
      const p = spine.getAttribute('position')
      for (let i = 0; i < p.count; i++)
        spine
          .getAttribute('uv')
          .setXY(i, (index + 0.5 + (p.getX(i) * 0.95) / w) / 8, 0.5 + p.getY(i) / h)
      put(binding, spine.rotateZ(-lean), x, y + h / 2, z, color)
      left += w + 0.007
    }
  }
  books(-0.4, 1.36, 3.21)
  books(0.18, 1.36, 2.02)
  books(-1.49, -0.84, 0.82)
  books(-1.49, 1.36, -0.39)
  books(-1.48, -0.61, -1.59)

  // Archive cartons with folded lids, label holders and recessed finger pulls.
  for (const [x, y, w, h] of [
    [-0.78, -2.81, 1.34, 0.93],
    [0.72, -2.81, 1.45, 0.84],
    [0.47, -1.59, 1.8, 0.89],
  ] as const) {
    box(0x987953, w, h, 1.04, x, y + h / 2, -2.09)
    box(0xba976a, w + 0.038, 0.126, 1.076, x, y + h - 0.06, -2.09)
    box(black, 0.409, 0.204, 0.03, x, y + 0.338, -1.56, metal)
    box(0xe5cf9e, 0.368, 0.151, 0.028, x, y + 0.338, -1.548)
    put(matte, new RoundedBoxGeometry(0.33, 0.084, 0.052, 1, 0.026), x, y + 0.597, -1.569, black)
    for (let i = 0; i < 3; i++)
      box(0x68462e, 0.23 - random() * 0.12, 0.009, 0.006, x - 0.045, y + 0.37 - i * 0.032, -1.533)
  }

  // Analogue tape deck, exposed reels, transport switches and jewel lights.
  put(matte, new RoundedBoxGeometry(2.045, 1.012, 0.72, 2, 0.041), 0.324, 1.326, -2.091, black)
  box(0x857d6a, 1.96, 0.953, 0.033, 0.324, 1.33, -1.726, metal)
  for (const x of [-0.146, 0.792]) {
    disc(black, 0.349, 0.106, x, 1.462, -1.647)
    disc(silver, 0.344, 0.023, x, 1.462, -1.585)
    disc(black, 0.075, 0.052, x, 1.462, -1.564)
    disc(brass, 0.035, 0.048, x, 1.462, -1.545)
    for (let i = 0; i < 5; i++)
      disc(
        black,
        0.082,
        0.01,
        x + 0.209 * Math.cos(i * 1.257 + x),
        1.462 + 0.209 * Math.sin(i * 1.257 + x),
        -1.572
      )
    disc(black, 0.065, 0.091, x - 0.297, 0.999, -1.678)
    put(amber, new THREE.SphereGeometry(0.018, 8, 6), x + 0.268, 0.987, -1.708)
  }
  for (let i = 0; i < 6; i++)
    box(i === 0 ? 0x844232 : black, 0.109, 0.102, 0.089, 0.01 + i * 0.126, 0.973, -1.683)

  // A rangefinder resting on clothbound notebooks.
  for (let i = 0; i < 3; i++) {
    const x = -0.76 + random() * 0.1,
      y = 2.073 + i * 0.106
    box(0xd0b783, 1.174, 0.082, 0.776, x, y, -2.085)
    for (const side of [-1, 1]) box(palette[i]!, 1.204, 0.014, 0.805, x, y + 0.046 * side, -2.085)
  }
  put(matte, new RoundedBoxGeometry(0.86, 0.434, 0.388, 2, 0.035), -0.74, 2.555, -2.051, black)
  for (const y of [2.37, 2.754])
    put(metal, new RoundedBoxGeometry(0.88, 0.073, 0.396, 1, 0.024), -0.74, y, -2.051, silver)
  box(black, 0.158, 0.085, 0.052, -0.463, 2.721, -1.862)
  put(metal, new THREE.CylinderGeometry(0.082, 0.082, 0.064, 24), -1.026, 2.823, -2.044, silver)
  disc(silver, 0.215, 0.119, -0.757, 2.557, -1.821)
  disc(black, 0.204, 0.199, -0.757, 2.557, -1.69)
  put(metal, new THREE.TorusGeometry(0.174, 0.01, 6, 32), -0.757, 2.557, -1.589, brass)
  disc(0x274442, 0.121, 0.018, -0.757, 2.557, -1.586)

  // Trailing pothos hangs over the shelf lip, with leaves turned toward the window.
  const V = THREE.Vector3
  put(matte, new THREE.CylinderGeometry(0.282, 0.213, 0.376, 24), -0.968, 3.398, -1.909, 0xa85f42)
  put(matte, new THREE.CylinderGeometry(0.305, 0.303, 0.071, 24), -0.968, 3.561, -1.909, 0xbf7552)
  put(matte, new THREE.CylinderGeometry(0.263, 0.263, 0.013, 24), -0.968, 3.598, -1.909, black)
  for (let i = 0; i < 7; i++) {
    const target = -1.385 + i * 0.138
    const path = new THREE.CatmullRomCurve3([
      new V(-0.968, 3.598, -1.909),
      new V(target, 3.84 + random() * 0.19, -1.76),
      new V(target + 0.088, 3.46, -1.47),
      new V(target, 3.077 - random() * 0.76, -1.393),
    ])
    put(matte, new THREE.TubeGeometry(path, 18, 0.011, 4), 0, 0, 0, 0x627735)
    for (let j = 1; j <= 8; j++) {
      const pos = path.getPointAt(j / 8)
      const angle = (j % 2 ? 1 : -1) * (0.44 + random() * 0.89)
      const leaf = new THREE.SphereGeometry(1, 8, 5)
        .scale(0.077, 0.15, 0.023)
        .rotateZ(angle)
        .rotateY(random() - 0.5)
      put(
        matte,
        leaf,
        pos.x + 0.091 * Math.sin(angle),
        pos.y - 0.105 * Math.cos(angle),
        pos.z,
        j % 3 ? 0x628148 : 0x94a95a
      )
    }
  }
  for (const [material, pieces] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material)
    mesh.castShadow = mesh.receiveShadow = material !== amber
    group.add(mesh)
  }
  return group
}
