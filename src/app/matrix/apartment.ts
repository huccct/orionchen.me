import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createBed } from './bed'
import { createChair } from './chair'
import { createShelves } from './shelves'
import { drawOrion } from './table'

function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return { ctx: canvas.getContext('2d')!, map }
}

// Paint, dirt and contact shadows are in room coordinates, independent of the camera.
function plaster() {
  const { ctx, map } = surface(1536, 1024)
  const random = THREE.MathUtils.seededRandom
  ctx.fillStyle = '#82816a'
  ctx.fillRect(0, 0, 1536, 1024)
  ctx.fillStyle = '#40554b'
  ctx.fillRect(0, 648, 1536, 376)
  for (let i = 0; i < 17000; i++) {
    const x = random() * 1536,
      y = random() * 1024
    const size = 1 + 65 * random() ** 5
    ctx.fillStyle = i % 3 ? '#261b0e10' : '#faedc514'
    ctx.fillRect(x, y, size * random(), size * 2 * random())
    if (i % 8 === 0) ctx.fillRect(x, y, random() * 2, random() * 165)
  }
  for (let i = 0; i < 950; i++) {
    const x = random() * 1536
    const y = i % 3 ? random() * 1024 : 648 + random() * 14
    ctx.fillStyle = i % 2 ? '#cbbc9a84' : '#110f0b60'
    for (let j = 0; j < 26; j++)
      ctx.fillRect(x + random() ** 2 * 17, y + random() ** 3 * 33, random() * 4, random() * 3)
  }
  const falloff = ctx.createRadialGradient(768, 464, 188, 768, 464, 854)
  falloff.addColorStop(0, '#0c0b0500')
  falloff.addColorStop(0.82, '#0c0b0542')
  falloff.addColorStop(1, '#0c0b05da')
  ctx.fillStyle = falloff
  ctx.fillRect(0, 0, 1536, 1024)
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.012, roughness: 0.94 })
}

function floorboards() {
  const { ctx, map } = surface(1536, 1536)
  const random = THREE.MathUtils.seededRandom
  ctx.fillStyle = '#1c1009'
  ctx.fillRect(0, 0, 1536, 1536)
  for (let x = 0; x < 1536; x += 64) {
    for (let y = -random() * 370; y < 1536; y += 392) {
      ctx.fillStyle = ['#664833', '#71543d', '#795538', '#58432f'][Math.floor(random() * 4)]!
      ctx.fillRect(x + 1, y + 1, 62, 390)
      for (let j = 0; j < 190; j++) {
        ctx.fillStyle = j % 2 ? '#12090427' : '#edbf901a'
        ctx.fillRect(x + random() * 62, y + random() * 328, random() * 2, random() * 64)
      }
      for (const dx of [7, 56]) {
        ctx.fillStyle = '#231c15'
        ctx.fillRect(x + dx, y + 8, 2, 2)
      }
    }
  }
  ctx.scale(1536 / 16.3, 1536 / 18)
  ctx.translate(8.15, 3.1)
  ctx.shadowColor = '#090805'
  ctx.fillStyle = '#0f090576'
  for (const blur of [65, 22]) {
    ctx.shadowBlur = blur
    ctx.fillRect(-8, -3, 3.45, 1.7)
    ctx.fillRect(4.85, -2.7, 3, 7.6)
    ctx.fillRect(-4.11, -2.28, 0.24, 4.49)
    ctx.fillRect(2.05, -1.35, 2.05, 3.34)
    ctx.beginPath()
    ctx.ellipse(-1.45, 3.9, 1.06, 0.91, 0, 0, 2 * Math.PI)
    ctx.fill()
  }
  return new THREE.MeshStandardMaterial({ map, roughness: 0.87 })
}

function chart() {
  const { ctx, map } = surface(480, 640)
  ctx.fillStyle = '#c6b38c'
  ctx.fillRect(0, 0, 480, 640)
  ctx.strokeStyle = ctx.fillStyle = '#242923'
  ctx.strokeRect(14, 14, 452, 612)
  ctx.fillRect(30, 30, 420, 450)
  ctx.textAlign = 'center'
  ctx.font = '46px Georgia,serif'
  ctx.fillText('O R I O N', 240, 550)
  ctx.font = 'italic 20px Georgia,serif'
  ctx.fillText('The winter sky', 240, 589)
  ctx.strokeStyle = '#b3a9878a'
  for (let i = 1; i <= 6; i++) {
    ctx.beginPath()
    ctx.arc(240, 255, 32 * i, 0, Math.PI * 2)
    ctx.stroke()
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    ctx.beginPath()
    ctx.moveTo(240, 255)
    ctx.lineTo(240 + 192 * Math.cos(a), 255 + 192 * Math.sin(a))
    ctx.stroke()
  }
  ctx.fillStyle = ctx.strokeStyle = '#f7e9b6'
  for (let i = 0; i < 470; i++) {
    const r = THREE.MathUtils.seededRandom() * 2.4
    ctx.fillRect(
      36 + THREE.MathUtils.seededRandom() * 406,
      36 + THREE.MathUtils.seededRandom() * 434,
      r,
      r
    )
  }
  ctx.translate(62, 118)
  ctx.lineWidth = 2
  drawOrion(ctx)
  return new THREE.MeshStandardMaterial({ map, roughness: 1 })
}

export function createApartment() {
  const group = new THREE.Group()
  group.add(createBed(), createChair(), createShelves())
  const wall = plaster()
  const iron = new THREE.MeshStandardMaterial({ color: 0x353832, metalness: 0.64, roughness: 0.5 })
  const wood = new THREE.MeshStandardMaterial({ color: 0x573c26, roughness: 0.82 })
  const trim = new THREE.MeshStandardMaterial({ color: 0x23241d, roughness: 0.74 })
  const paper = chart()
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>()
  function add(mat: THREE.Material, geo: THREE.BufferGeometry, x: number, y: number, z: number) {
    if (!batches.has(mat)) batches.set(mat, [])
    batches.get(mat)!.push(geo.translate(x, y, z).toNonIndexed())
  }
  function box(
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number
  ) {
    add(mat, new THREE.BoxGeometry(w, h, d), x, y, z)
  }
  function cord(r: number, ...points: [number, number, number][]) {
    const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
    add(trim, new THREE.TubeGeometry(line, points.length * 9, r, 6, false), 0, 0, 0)
  }
  // The desk surface is y=0. The side walls face inward so the camera can
  // never see a solid exterior when the user leans out to look around.
  add(wall, new THREE.PlaneGeometry(16.3, 10.8), 0, 2.35, -3.1)
  add(wall, new THREE.PlaneGeometry(16.3, 18).rotateX(Math.PI / 2), 0, 7.75, 5.9)
  add(floorboards(), new THREE.PlaneGeometry(16.3, 18).rotateX(-Math.PI / 2), 0, -3.05, 5.9)
  for (const side of [-1, 1]) {
    add(
      wall,
      new THREE.PlaneGeometry(18, 10.8).rotateY((-side * Math.PI) / 2),
      8.15 * side,
      2.35,
      5.9
    )
    box(trim, 8.1 * side, -2.9, 5.9, 0.1, 0.3, 18)
    box(wood, 8.1 * side, 0.9, 5.9, 0.12, 0.09, 18)
    box(wood, 6.33 * side, 0.9, -3.04, 3.62, 0.09, 0.11)
    box(iron, side * 7.91, 2.35, -2.83, 0.15, 10.8, 0.15)
    for (const y of [-2.5, 0, 2.5, 5]) box(iron, side * 7.91, y, -2.83, 0.21, 0.15, 0.21)
  }
  for (const y of [5.41, 5.69]) {
    add(iron, new THREE.CylinderGeometry(0.084, 0.084, 16.3, 16).rotateZ(Math.PI / 2), 0, y, -2.88)
    for (const x of [-7, -4.6, -1, 0.56, 4.6, 6.3])
      add(iron, new THREE.CylinderGeometry(0.12, 0.12, 0.13, 16).rotateZ(Math.PI / 2), x, y, -2.88)
  }
  cord(
    0.029,
    [-7.84, 6.5, -2.77],
    [-5.7, 4.92, -2.66],
    [-3.4, 4.78, -2.68],
    [-1, 5.68, -2.73],
    [2, 5.22, -2.68],
    [6.9, 6.8, -2.64]
  )
  cord(
    0.016,
    [-7.91, 6.68, -2.68],
    [-4.67, 5.08, -2.56],
    [-1, 5.68, -2.58],
    [2, 4.94, -2.56],
    [5.7, 5.46, -2.53],
    [8.1, 4.04, -2.66]
  )
  box(wood, 0, 5.02, -2.93, 9.31, 0.14, 0.38)
  box(wood, 0, 0.12, -2.82, 9.31, 0.16, 0.55)
  box(trim, 6.23, 2.48, -3.03, 2.37, 3.08, 0.11)
  add(paper, new THREE.PlaneGeometry(2.18, 2.9), 6.23, 2.48, -2.96)
  // A recessed door on the left and exposed heating pipes above the bed.
  box(trim, -8.07, 1.03, 2.91, 0.2, 8.16, 3.93)
  box(wood, -7.95, 0.97, 2.91, 0.09, 8.04, 3.61)
  for (const z of [1.98, 3.84]) {
    for (const y of [-1.04, 2.9]) {
      box(trim, -7.89, y, z, 0.06, 3.43, 1.5)
      box(wood, -7.85, y, z, 0.05, 3.32, 1.39)
    }
  }
  const brass = new THREE.MeshStandardMaterial({
    color: 0xbb8953,
    metalness: 0.72,
    roughness: 0.41,
  })
  box(brass, -7.78, 0.68, 1.48, 0.1, 0.55, 0.28)
  add(brass, new THREE.SphereGeometry(0.149, 20, 14), -7.62, 0.68, 1.48)
  box(brass, -7.79, 2.94, 2.91, 0.16, 0.16, 0.16)
  for (const z of [-0.84, -0.56]) {
    add(iron, new THREE.CylinderGeometry(0.079, 0.079, 10.8, 14), 7.92, 2.35, z)
    for (const y of [-2, 0.83, 3.16, 5]) box(iron, 7.94, y, z, 0.31, 0.13, 0.21)
  }
  for (const y of [4.91, 5.3]) {
    add(iron, new THREE.CylinderGeometry(0.11, 0.11, 17, 14).rotateX(Math.PI / 2), 7.87, y, 5.43)
  }
  // Apron, left trestle, pedestal drawers and the leads hanging behind them.
  box(wood, 0, -0.36, 2.17, 8.31, 0.41, 0.18)
  box(iron, 0, -0.57, 2.16, 8.29, 0.046, 0.21)
  for (const z of [-2.21, 2.09]) box(iron, -3.99, -1.6, z, 0.23, 2.9, 0.23)
  box(iron, -3.99, -2.55, 0, 0.2, 0.19, 4.38)
  box(wood, 3.05, -1.56, -0.04, 2.12, 2.78, 4.36)
  for (let i = 0; i < 3; i++) {
    const y = -0.97 - 0.77 * i
    box(trim, 3.05, y, 2.15, 1.97, 0.77, 0.08)
    box(wood, 3.05, y, 2.23, 1.89, 0.698, 0.12)
    box(iron, 3.05, y + 0.05, 2.33, 0.68, 0.104, 0.12)
  }
  for (let i = 0; i < 7; i++) {
    const x = i * 0.65 - 2.9
    cord(
      0.024,
      [x, 0, -2.4],
      [x - 0.27, -1.3, -2.29],
      [x + 0.2, -2.91 + i * 0.17, -1.92],
      [1, -2.24 + i * 0.2, -2.32],
      [2, -0.12, -2.25]
    )
  }
  cord(
    0.038,
    [-4.16, -0.4, -2.14],
    [-3.86, -2.94, -1.82],
    [-3.81, -3.01, -1.62],
    [-3.77, -3.01, -1.35],
    [-3.11, -3.01, 1.47],
    [-1.34, -3.01, 0.4],
    [0.8, -3.01, 1.04],
    [2.34, -3.01, -0.24]
  )
  cord(
    0.027,
    [1.7, -0.21, -2.36],
    [1.6, -2.87, -2.1],
    [1.54, -3.01, -1.88],
    [1.47, -3.01, -1.67],
    [0.55, -3.01, -0.3],
    [-0.5, -3.01, -0.73],
    [-2.55, -3.01, 1.2],
    [-4.17, -3.01, 0.55],
    [-5.63, -3, -1.98]
  )
  // A porcelain socket with a folded metal shade and a warm enamel lining.
  const pendant = new THREE.Vector3(3.52, 3.85, 1.16)
  const { x, y, z } = pendant
  cord(0.021, [x, 7.75, z], [x, 5.5, z], [x, y + 0.53, z])
  const shade = new THREE.LatheGeometry(
    [
      [0.075, 0.65],
      [0.14, 0.59],
      [0.14, 0.42],
      [0.32, 0.35],
      [0.59, 0.09],
      [0.68, 0.04],
      [0.68, 0],
      [0.65, 0],
      [0.65, 0.018],
      [0.56, 0.065],
      [0.29, 0.32],
      [0.1, 0.37],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    42
  )
  add(iron, shade, x, y, z)
  const filament = new THREE.MeshBasicMaterial({ color: 0xffefb6, toneMapped: false })
  add(filament, new THREE.SphereGeometry(0.146, 20, 16).scale(1, 1.33, 1), x, y, z)
  add(filament, new THREE.CylinderGeometry(0.64, 0.65, 0.02, 36), x, y + 0.015, z)
  for (const [material, parts] of batches) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), material)
    mesh.receiveShadow = true
    mesh.castShadow = material === wood || material === iron
    group.add(mesh)
  }
  return { group, filament, pendant }
}
