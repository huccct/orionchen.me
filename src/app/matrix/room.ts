import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createApartment } from './apartment'
import { createKeyboard } from './keyboard'
import { createLamp } from './lamp'
import { createMonitor } from './monitor'
import { createStereo } from './stereo'
import { createTable } from './table'
import { createWindow } from './window'

const { clamp, lerp, damp, smootherstep } = THREE.MathUtils
const tubeWidth = 2.54
const tubeHeight = 1.76

// Leave just the moulded lip around the glass when the camera settles.
const fillX = 0.9
const fillY = 0.88

export function frameCamera(
  camera: THREE.PerspectiveCamera,
  zoom: number,
  yaw: number,
  lift: number,
  close = 0,
  height = 900,
  entering = false
) {
  // Pull the lens in as we move from the room to the desk and finally the glass.
  const scale = 2 * Math.tan(THREE.MathUtils.degToRad(17))
  const portrait = 1 - smootherstep(camera.aspect, 0.58, 1.35)
  const wide = smootherstep(camera.aspect, 1.55, 2.1)
  const desk = Math.max(8.86 - 0.78 * wide, 2.53 / (scale * camera.aspect * 0.66))
  const far = lerp(12.65 - wide * 1.21, desk, close)
  const near = entering
    ? 0.06 + Math.min(2.2 / camera.aspect, 1.48) / scale
    : 0.06 + tubeHeight / (scale * fillY)
  const radius = lerp(far, near, zoom)
  const angle = (lerp(0.125, 0.165 + portrait * 0.09, close) + yaw) * (1 - zoom)
  // Frame the furniture on both sides, keeping ~150px of glass on smaller displays.
  const framing = clamp(Math.max(camera.aspect * 0.725, 638 / height), 0.58, 1)
  const overview = (1 - close) * (1 - zoom)
  camera.fov = lerp(34, 44, overview)
  camera.zoom = lerp(1, framing, overview)
  camera.updateProjectionMatrix()
  if (!entering && zoom > 0.7) {
    // Fit the glass to the viewport only in the last part of the approach.
    // The HTML beneath it reflows at its own native pixel dimensions.
    const fit = (camera.aspect * fillX * tubeHeight) / (fillY * tubeWidth)
    camera.projectionMatrix.elements[0] *= lerp(1, fit, smootherstep(zoom, 0.7, 1))
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  camera.position.set(
    Math.sin(angle) * radius,
    lerp(lerp(4.08, 2.77 + 0.19 * (desk - 8.04), close) + lift, 1.91, zoom),
    Math.cos(angle) * radius
  )
  camera.lookAt(0.075 * (1 - zoom), lerp(lerp(0.86, 1.36 + 0.12 * portrait, close), 1.91, zoom), 0)
  camera.updateMatrixWorld()
}

function tube() {
  const face = new THREE.PlaneGeometry(tubeWidth, tubeHeight, 52, 36)
  const points = face.getAttribute('position')
  for (let i = 0; i < points.count; i++) {
    const x = (2 * points.getX(i)) / tubeWidth
    const y = (2 * points.getY(i)) / tubeHeight
    points.setZ(i, 0.022 + 0.083 * (1 - x ** 2) * (1 - y ** 2))
  }
  const glass = new THREE.Mesh(
    face,
    new THREE.ShaderMaterial({
      uniforms: {
        light: { value: 0 },
        lamp: { value: 0 },
        transmission: { value: 0 },
      },
      vertexShader: `
        varying vec2 pane;
        varying vec3 eye;
        void main() {
          pane = uv * 2. - 1.;
          vec4 world = modelMatrix * vec4(position, 1.);
          eye = cameraPosition - world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `
        varying vec2 pane;
        varying vec3 eye;
        uniform float light, lamp, transmission;
        void main() {
          // Reflections travel along the steep shoulders of the convex tube.
          vec2 p = abs(pane);
          vec2 curved = pane * (1. + vec2(.155,.27) * p.yx * p.yx);
          vec2 v = normalize(eye).xy;
          vec2 edge = curved - v * .16;
          float rim = pow(p.x, 8.) + pow(p.y, 8.);
          float gloss = exp(-82. * pow(abs(edge.y - 1.), 2.)) * pow(p.x, 4.);
          float glint = exp(-1450. * pow(abs(abs(edge.x) - 1.06), 2.)) * smoothstep(.38,.86,p.y);
          vec3 color = vec3(.0007, .009, .003) * (1. - .5 * rim);
          color += vec3(.024,.14,.068) * (.58 * gloss + .39 * glint) * (1. + light);
          color += vec3(.083,.039,.008) * lamp * glint * smoothstep(.0,.95,-pane.x);
          // Write the tube's alpha directly. The browser composites the live
          // display behind this pane, with the housing still fully opaque.
          float scan = .018 * (1. + cos(gl_FragCoord.y * 2.0944));
          float opacity = clamp(.02 + scan + .48 * rim * rim + .32 * glint, 0., 1.);
          gl_FragColor = vec4(color, mix(1., opacity, transmission));
          #include <colorspace_fragment>
          gl_FragColor.rgb *= gl_FragColor.a;
        }`,
    })
  )
  glass.position.y = 1.91
  return glass
}

function glow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#ffdc86')
  g.addColorStop(0.17, '#ff962dc9')
  g.addColorStop(0.55, '#ff7c143b')
  g.addColorStop(1, '#ff801000')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(canvas),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.58,
      depthTest: false,
    })
  )
  sprite.scale.set(2.18, 2.05, 1)
  return sprite
}

// The lamp picks up only the dust inside its pool of light.
function lamplight() {
  const cloud = new THREE.BufferGeometry()
  const points = Float32Array.from({ length: 130 * 3 }, () => Math.random() - 0.5)
  cloud.setAttribute('position', new THREE.BufferAttribute(points, 3))
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { seconds: { value: 0 }, color: { value: new THREE.Color() }, density: { value: 1 } },
    vertexShader: `
      uniform float seconds, density;
      varying float intensity;
      void main() {
        float phase = seconds * .45 + position.y * 86.;
        vec3 dust = position * vec3(1.7,1.54,1.38);
        dust += vec3(.095 * sin(phase), .1 * cos(.67 * phase), 0.);
        float distanceToAxis = length(dust.xz + dust.y * vec2(.25,.16));
        intensity = smoothstep(0.,.7,.78 - distanceToAxis - dust.y * .38);
        intensity *= (.46 + .28 * sin(phase)) * smoothstep(-.78,-.2,dust.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(dust,1.);
        gl_PointSize = density * (1.6 + position.z) * 8. / gl_Position.w;
      }`,
    fragmentShader: `
      uniform vec3 color;
      varying float intensity;
      void main() {
        gl_FragColor = vec4(color, intensity * (1. - smoothstep(.08,.5,length(gl_PointCoord-.5))));
        #include <colorspace_fragment>
      }`,
  })
  const dust = new THREE.Points(cloud, material)
  dust.position.set(-2.16, 1.1, 0.75)
  return dust
}

// One instanced draw call. Each column has its own depth, speed and glyph sequence.
function codeRain(atlas: HTMLCanvasElement) {
  const glyphs = new THREE.CanvasTexture(atlas)
  glyphs.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      atlas: { value: glyphs },
      count: { value: (2 * atlas.width) / atlas.height },
      seconds: { value: 0 },
      strength: { value: 0 },
    },
    vertexShader: `
      varying vec2 cell;
      varying vec3 location;
      void main() {
        cell = vec2(uv.x, (1. - uv.y) * 96.);
        vec4 world = instanceMatrix * vec4(position, 1.);
        location = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform float count, seconds, strength;
      varying vec2 cell;
      varying vec3 location;
      void main() {
        float seed = fract(location.z * 11.37);
        float head = seconds * (12. + 15. * seed) + seed * 113.;
        float age = mod(floor(head) - floor(cell.y), 68.);
        float trail = max(0., 1. - age / (26. + seed * 24.));
        if (trail == 0.) discard;
        float index = mod(floor(seed * 157. + floor(cell.y) * (11. + seed * 8.) + floor(head / 68.)), count);
        vec2 uv = vec2((index + cell.x) / count, (.5 + step(.5, age) * .5) - fract(cell.y) * .5);
        vec4 ink = texture2D(atlas, uv);
        float spread = length(location.xy - vec2(0., 1.91));
        float reveal = smoothstep(0., 2., strength * 10. - spread);
        gl_FragColor = vec4(ink.rgb, ink.a * trail * trail * reveal * .9);
        #include <colorspace_fragment>
      }`,
  })
  const columns = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.092, 8.832), material, 188)
  const pose = new THREE.Matrix4()
  for (let i = 0; i < columns.count; i++) {
    columns.setMatrixAt(
      i,
      pose.makeTranslation((i - 94) * 0.075, 2, -2.9 + 5.6 * ((i * 0.618034) % 1))
    )
  }
  return columns
}

export function createRoom(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  atlas: HTMLCanvasElement
) {
  const desk = stage.parentElement!
  const room = desk.parentElement!
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  // Only the camera and rain move. The lamp's occluders stay put.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x030705)
  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 80)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const studio = new RoomEnvironment()
  const environment = pmrem.fromScene(studio, 0.04)
  scene.environment = environment.texture
  studio.dispose()
  pmrem.dispose()

  const monitor = createMonitor()
  const glass = tube()
  const lamp = createLamp()
  const keyboard = createKeyboard()
  const outside = createWindow()
  const apartment = createApartment()
  scene.add(
    apartment.group,
    createTable(),
    outside.group,
    lamp.group,
    monitor.group,
    glass,
    keyboard,
    createStereo()
  )

  const ambient = new THREE.HemisphereLight(0xd0fff3, 0x88644b)
  const key = new THREE.DirectionalLight(0xffebb7)
  key.position.set(3.7, 4.4, 2.5)
  const rim = new THREE.DirectionalLight()
  rim.position.set(2.8, 2.9, -5.8)
  rim.castShadow = true
  Object.assign(rim.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, near: 0.1, far: 20 })
  rim.shadow.camera.updateProjectionMatrix()
  rim.shadow.mapSize.set(1536, 1536)
  rim.shadow.normalBias = 0.009
  rim.shadow.radius = 6
  const phosphor = new THREE.PointLight(0x47ff89, 1.4, 3.8)
  phosphor.position.set(0, 1.47, 0.93)
  const spot = new THREE.SpotLight(0xffa83f, 24, 7, 0.97, 0.78)
  spot.position.set(-2.37, 1.98, 0.51)
  spot.target.position.set(-1.95, 0.1, 1.12)
  spot.castShadow = true
  spot.shadow.mapSize.set(1024, 1024)
  spot.shadow.camera.near = 0.12
  spot.shadow.normalBias = 0.007
  spot.shadow.bias = -0.0003
  spot.shadow.radius = 5
  const bounce = new THREE.PointLight(0xff931e, 1.45, 3.6)
  bounce.position.set(-2.21, 1.38, 1.02)
  const halo = glow()
  halo.position.set(-2.37, 1.94, 0.58)
  const bedside = new THREE.PointLight(0xffae60, 14, 9)
  bedside.position.copy(apartment.pendant)
  bedside.position.y -= 0.39
  const amber = glow()
  amber.position.copy(apartment.pendant)
  amber.position.y -= 0.15
  amber.scale.set(2.8, 2.8, 1)
  const spill = new THREE.SpotLight(0x75ffcb, 8, 9, 1.14, 0.95)
  spill.position.set(-3.45, 3.14, 0.58)
  spill.target.position.set(-6.3, 1.24, -1.83)
  spill.castShadow = true
  spill.shadow.mapSize.set(768, 768)
  spill.shadow.normalBias = 0.009
  spill.shadow.radius = 4
  scene.add(bedside, amber, spill, spill.target)
  const dust = lamplight()
  scene.add(ambient, key, rim, phosphor, spot, spot.target, bounce, halo, dust)

  const streams = codeRain(atlas)
  scene.add(streams)

  // Project the real buttons into the same camera as their physical counterparts.
  // Native text, keyboard focus and hit areas stay aligned even while orbiting.
  const screen = stage.querySelector<HTMLButtonElement>('.matrix-glass')!
  const display = room.querySelector<HTMLElement>('.matrix-monitor-content')!
  const targets = [
    { selector: '.matrix-lamp', part: lamp.lamp, x: -2.43, y: 2.12, z: 0.49, w: 0.82, h: 0.73 },
    { selector: '.matrix-knobs', part: monitor.knobs, x: 0.86, y: 0.75, z: 0.16, w: 0.58, h: 0.22 },
    { selector: '.matrix-keyboard', part: keyboard, x: 0, y: 0.14, z: 1.23, w: 3.1, h: 1.42 },
  ].map((target) => ({
    ...target,
    button: stage.querySelector<HTMLButtonElement>(target.selector)!,
  }))
  const projection = new THREE.Matrix4()
  const model = new THREE.Matrix4()
  const displayCorner = new THREE.Vector3(-tubeWidth / 2, 1.91 + tubeHeight / 2, 0.06)
  let width = 0,
    height = 0
  function projectControls() {
    projection
      .set(width / 2, 0, 0, width / 2, 0, -height / 2, 0, height / 2, 0, 0, 1, 0, 0, 0, 0, 1)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
    function place(
      button: HTMLElement,
      w: number,
      h: number,
      x: number,
      y: number,
      z: number,
      flat = false
    ) {
      model.makeScale(w / 1000, -h / 690, 1)
      if (flat) model.premultiply(tilt)
      model.setPosition(x - w / 2, flat ? y : y + h / 2, flat ? z - h / 2 : z)
      model.premultiply(projection)
      button.style.transform = 'matrix3d(' + model.elements.join(',') + ')'
    }
    place(screen, 2.5, 1.725, 0, 1.91, 0.07)
    if (zoom === 1) {
      // The camera is square to the tube. Snap the iframe to whole pixels
      // so the compositor doesn't resample its text while reading.
      const { x, y } = displayCorner.clone().applyMatrix4(projection).round()
      display.style.setProperty('--tube-transform', `translate(${x}px, ${y}px)`)
    } else if (zoom > 0) {
      model.makeScale(tubeWidth / (width * fillX), -tubeHeight / (height * fillY), 1)
      model.setPosition(displayCorner)
      model.premultiply(projection)
      display.style.setProperty('--tube-transform', 'matrix3d(' + model.elements.join(',') + ')')
    }
    for (const t of targets) place(t.button, t.w, t.h, t.x, t.y, t.z, t.part === keyboard)
  }
  const tilt = new THREE.Matrix4().makeRotationX(-Math.PI / 2)
  const ray = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  let yaw = 0,
    lift = 0,
    orbit = 0,
    elevation = 0
  let drag: { x: number; y: number; angle: number; height: number } | undefined
  let moved = false
  let running = false
  const inputs = new AbortController()
  const { signal } = inputs
  stage.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0) return
      moved = false
      if (running) drag = { x: event.clientX, y: event.clientY, angle: orbit, height: elevation }
    },
    { signal }
  )
  stage.addEventListener(
    'pointermove',
    (event) => {
      if (!running || !event.isPrimary) return
      if (!drag) {
        if (event.pointerType === 'mouse')
          pointer.set((event.clientX / width) * 2 - 1, 1 - (event.clientY / height) * 2)
        return
      }
      const dx = event.clientX - drag.x
      const dy = event.clientY - drag.y
      if (!moved && Math.hypot(dx, dy) < 6) return
      moved = true
      stage.setPointerCapture(event.pointerId)
      stage.classList.add('is-orbiting')
      if (!desk.dataset.orbit) desk.dataset.orbit = 'true'
      orbit = clamp(drag.angle - (dx / width) * 1.65, -0.54, 0.45)
      elevation = clamp(drag.height + (dy / height) * 4, -0.7, 1.5)
    },
    { signal }
  )
  const release = () => {
    drag = undefined
    stage.classList.remove('is-orbiting')
  }
  stage.addEventListener('pointerup', release, { signal })
  stage.addEventListener('pointercancel', release, { signal })
  stage.addEventListener('pointerleave', () => pointer.set(0, 0), { signal })
  const recenter = () => {
    orbit = elevation = 0
    pointer.set(0, 0)
    delete desk.dataset.orbit
  }
  desk.querySelector('.matrix-recenter')!.addEventListener('click', recenter, { signal })
  stage.addEventListener(
    'dblclick',
    (event) => {
      if (event.target === stage) recenter()
    },
    { signal }
  )
  stage.addEventListener(
    'click',
    (event) => {
      if (!event.detail) return
      if (moved) {
        event.stopPropagation()
        return
      }
      if (event.target !== stage) return
      ray.setFromCamera(
        new THREE.Vector2((event.clientX / width) * 2 - 1, 1 - (event.clientY / height) * 2),
        camera
      )
      for (const t of targets) {
        if (ray.intersectObject(t.part).length) {
          t.button.click()
          return
        }
      }
    },
    { capture: true, signal }
  )

  let zoom = room.dataset.zoomed === 'true' ? 1 : 0
  let close = 0
  let matrix = 0
  function draw(elapsed: number, delta: number, reduced: boolean) {
    const entering = room.dataset.launching === 'true'
    const zoomed = entering || room.dataset.zoomed === 'true'
    const paused = room.dataset.paused === 'true'
    running = !paused && !reduced && !zoomed
    const w = desk.clientWidth,
      h = desk.clientHeight
    if (!w || !h) return false
    const resized = width !== w || height !== h
    if (resized) {
      width = w
      height = h
      display.style.setProperty('--tube-width', Math.round(w * fillX) + 'px')
      display.style.setProperty('--tube-height', Math.round(h * fillY) + 'px')
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2600000 / (w * h))))
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      outside.frame(camera.aspect)
    }
    if (!running && drag) release()
    const nextZoom = clamp(zoom + (zoomed ? 1 : -1) * (reduced ? 1 : delta / 720), 0, 1)
    const atDesk = desk.dataset.close === 'true'
    const nextClose = clamp(close + (atDesk ? 1 : -1) * (reduced || paused ? 1 : delta / 850), 0, 1)
    const nextYaw = running ? damp(yaw, orbit + pointer.x * 0.064, 8, delta / 1000) : yaw
    const nextLift = running ? damp(lift, elevation + pointer.y * 0.2, 8, delta / 1000) : lift
    const moving = Math.abs(nextYaw - yaw) + Math.abs(nextLift - lift) > 0.00004
    if (resized || nextZoom !== zoom || nextClose !== close || moving) {
      zoom = nextZoom
      close = nextClose
      yaw = nextYaw
      lift = nextLift
      frameCamera(
        camera,
        smootherstep(zoom, 0, 1),
        yaw,
        lift,
        smootherstep(close, 0, 1),
        h,
        entering
      )
      projectControls()
    }
    const active = room.dataset.matrix === 'true' && !zoomed
    matrix = clamp(matrix + (active ? 1 : -1) * (reduced || paused ? 1 : delta / 550), 0, 1)
    streams.visible = matrix > 0
    streams.material.uniforms.strength!.value = matrix
    streams.material.uniforms.seconds!.value = elapsed / 1000
    const day = document.documentElement.classList.contains('light')
    const power = room.dataset.lamp === 'true'
    outside.update(elapsed, day, active)
    renderer.toneMappingExposure = day ? 0.98 : 0.88
    scene.environmentIntensity = (day ? 0.2 : 0.1) * (1 - 0.55 * matrix)
    ambient.intensity = (day ? 0.73 : 0.15) * (1 - matrix * 0.76)
    key.intensity = (day ? 0.76 : 0.13) * (1 - matrix * 0.85)
    rim.color.set(day && !active ? 0xffdeb3 : 0x58d9a0)
    rim.intensity = day && !active ? 3.2 : 1.2
    phosphor.intensity = (day ? 0.6 : 1.08) + matrix * 1.2
    glass.material.uniforms.light!.value = Number(day)
    glass.material.uniforms.lamp!.value = power ? 1 - matrix : 0
    glass.material.uniforms.transmission!.value =
      zoomed && !entering ? smootherstep(zoom, 0.64, 1) : 0
    lamp.bulb.color.set(power ? (active ? 0xaaffbd : 0xffefbc) : 0x403b30)
    spot.color.set(active ? 0x47fd8b : 0xffb764)
    bounce.color.set(active ? 0x1aff5b : 0xff952a)
    halo.material.color.set(active ? 0x00ff55 : 0xffedc1)
    halo.material.opacity = day ? 0.32 : 0.64
    spot.intensity = power ? 26 - matrix * 16 : 0
    bounce.intensity = power ? 2.15 : 0
    halo.visible = power
    bedside.color.set(active ? 0x47fd8b : 0xff9e47)
    bedside.intensity = day ? 4 : 14 - 8 * matrix
    amber.material.color.copy(halo.material.color)
    amber.material.opacity = day ? 0.18 : 0.64
    apartment.filament.color.set(active ? 0xc5ffda : 0xffefbc)
    spill.color.set(day && !active ? 0xffeec6 : 0x75ffcb)
    dust.visible = power
    dust.material.uniforms.seconds!.value = elapsed / 1000
    dust.material.uniforms.color!.value.copy(spot.color)
    dust.material.uniforms.density!.value = renderer.getPixelRatio()
    renderer.render(scene, camera)
    if (!desk.dataset.renderer) desk.dataset.renderer = 'three'
    return moving || zoom !== Number(zoomed) || close !== Number(atDesk)
  }
  function dispose() {
    inputs.abort()
    recenter()
    delete desk.dataset.renderer
    release()
    for (const button of [screen, ...targets.map((t) => t.button)])
      button.style.removeProperty('transform')
    const resources = new Set<{ dispose(): void }>()
    scene.traverse((object) => {
      if (object instanceof THREE.InstancedMesh) resources.add(object)
      if (
        !(
          object instanceof THREE.Mesh ||
          object instanceof THREE.Sprite ||
          object instanceof THREE.Points ||
          object instanceof THREE.Line
        )
      )
        return
      resources.add(object.geometry)
      const material = object.material
      resources.add(material)
      for (const value of Object.values(material))
        if (value instanceof THREE.Texture) resources.add(value)
      if (material instanceof THREE.ShaderMaterial) {
        for (const uniform of Object.values(material.uniforms))
          if (uniform.value instanceof THREE.Texture) resources.add(uniform.value)
      }
    })
    resources.forEach((resource) => resource.dispose())
    environment.dispose()
    spot.shadow.dispose()
    spill.shadow.dispose()
    rim.shadow.dispose()
    renderer.dispose()
  }
  return { draw, dispose }
}
