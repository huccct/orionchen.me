import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A repeatable skyline keeps the silhouettes in place when the light changes.
function skyline(day: boolean) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = 3072)
  const h = (canvas.height = 640)
  const c = canvas.getContext('2d')!
  let seed = 1989
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, day ? '#98bac6' : '#031a1c')
  sky.addColorStop(0.44, day ? '#ffe3ba' : '#177369')
  sky.addColorStop(1, day ? '#e5bc91' : '#062934')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 58; i++) {
    const x = rnd() * w,
      y = rnd() * h * 0.63,
      r = 120 + rnd() * 300
    const fog = c.createRadialGradient(x, y, 0, x, y, r)
    fog.addColorStop(0, day ? '#ffeedf6b' : '#57da9729')
    fog.addColorStop(1, 'transparent')
    c.fillStyle = fog
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const facades = day ? ['#a8a194', '#778183', '#434f53'] : ['#1d5549', '#0a2f28', '#071918']
  for (let layer = 0; layer < 3; layer++) {
    for (let x = -60; x < w; ) {
      const dx = (4.2 + layer * 2.6) * (0.8 + rnd() * 0.5)
      const dy = dx * 1.6
      const width = dx * (6 + Math.floor(rnd() * 9))
      const y = h * (0.29 + layer * 0.069 + rnd() * (0.2 + layer * 0.1))
      const side = width * (0.15 + rnd() * 0.24)
      c.fillStyle = facades[layer]!
      c.fillRect(x, y, width, h - y)
      if (rnd() < 0.63) {
        c.fillRect(x + width * 0.14, y - dy * 0.57, width * 0.55, dy)
        c.fillRect(x + width * 0.3, y - dy, width * 0.27, dy)
      }
      c.fillStyle = '#00111845'
      c.fillRect(x, y, side, h - y)
      if (rnd() < 0.47) {
        const antenna = y - dy * (1.5 + rnd() * 3.2)
        c.fillRect(x + width * 0.36, antenna, 1.5, y - antenna)
        c.fillStyle = day ? '#94635a' : '#ff7847'
        c.shadowBlur = day ? 0 : 7
        c.shadowColor = '#ff491d'
        c.fillRect(x + width * 0.36 - 1, antenna, 3.5, 3.5)
        c.shadowBlur = 0
      }
      const panes = rnd() < 0.5 ? 0.42 : 0.64
      for (let j = y + dy * 0.63; j < h; j += dy) {
        const occupied = rnd() < 0.14
        c.fillStyle = '#060c1129'
        c.fillRect(x, j - 2, width, 1.5)
        for (let k = x + dx * 0.3; k < x + width - dx * 0.8; k += dx) {
          const lit = rnd() < (occupied ? 0.71 : 0.22)
          const warm = rnd() < 0.155
          c.globalAlpha = (0.23 + rnd() ** 1.25 * 0.76) * (0.32 + layer * 0.34)
          if (!lit && !layer) continue
          if (!lit) c.fillStyle = day ? '#18323c' : '#041617'
          else c.fillStyle = day ? '#fff0c8' : warm ? '#ffae49' : '#99ffba'
          c.fillRect(k, j, dx * panes, dy * 0.51)
          if (panes > 0.5) {
            c.fillStyle = '#11171299'
            c.fillRect(k + dx * 0.32, j, 1, dy * 0.51)
          }
        }
        c.globalAlpha = 1
      }
      x += width * (0.87 + rnd() * 0.23)
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  return map
}

// Refract the distant city through stationary beads and slower, wavering rivulets.
const glass = `
  uniform sampler2D nightSky, daySky;
  uniform float seconds, rise;
  uniform bool daylight, matrixMode;
  varying vec3 world;
  varying vec2 pane;
  float hash(vec2 p) {
    vec3 v = fract(p.xyx * vec3(.1031,.11369,.13787));
    v += dot(v, v.yzx + 19.19);
    return fract((v.x + v.y) * v.z);
  }
  vec3 bead(vec2 p) {
    vec2 cell = floor(p);
    vec2 center = vec2(hash(cell), hash(cell + 28.6));
    vec2 d = (fract(p) - .5 + (center - .5) * .56) / (.075 + .134 * hash(cell + 13.));
    float drop = 1. - smoothstep(.35, 1., dot(d,d));
    return vec3(d * drop, drop * (.22 - d.y));
  }
  vec3 stream(vec2 p) {
    float slot = floor(p.x);
    float seed = hash(vec2(slot, 21.));
    float t = seconds * (.08 + .38 * seed * seed) + 51. * seed;
    float y = fract(p.y + t + .043 * sin(t * 14.));
    float x = fract(p.x) - .5 + .59 * (seed - .5) + .032 * sin(37. * p.y + seed * 56.);
    vec2 d = vec2(x * 9., (y - .08) * 52.);
    float head = 1. - smoothstep(.24, 1., dot(d,d));
    float trail = smoothstep(.07,.095,y) * (1. - smoothstep(.14, .97, y));
    float tail = (1. - smoothstep(.025, .106, abs(x))) * trail;
    float glint = (1. - smoothstep(.008, .059, abs(x + .034))) * trail * (.02 + seed * .16);
    return vec3(d * head + vec2(x * 5. * tail, 0.), head * (.2 - d.y) + tail * .044 + glint);
  }
  void main() {
    vec2 p = world.xy;
    vec2 uv = vec2(.5 + (p.x - cameraPosition.x * .45) / 20.4, pane.y - rise);
    vec2 rim = smoothstep(vec2(0.), vec2(.13,.18), min(pane, 1. - pane));
    vec3 wet = bead(p * vec2(16.,14.)) * .54 + bead(p * 39.) * .26
             + stream(p * vec2(8.6, .69)) + stream(p * vec2(16.4, 1.08) + 25.3) * .68;
    uv += wet.xy * vec2(.009,.047);
    vec3 col;
    if (daylight && !matrixMode) {
      col = textureLod(daySky, uv, 1.6).rgb + vec3(.15,.12,.093);
      col += vec3(.66,.35,.11) * exp(-.28 * dot(p-vec2(-3.6,3.2),p-vec2(-3.6,3.2)));
      col *= 1. + wet.z;
      col *= .75 + .25 * rim.x * rim.y;
    } else {
      // Broad haze between towers and a tighter halo around each lit window.
      vec3 haze = textureLod(nightSky, uv, 4.6).rgb;
      vec3 halo = textureLod(nightSky, uv, 2.9).rgb;
      col = textureLod(nightSky, uv, 1.53).rgb + haze * .33 + halo * .46;
      col += (vec3(.059,.27,.248) + haze * 2.2) * wet.z;
      col *= matrixMode ? vec3(.28,.47,.27) : vec3(.84,1.08,.86);
      col *= (.35 + .65 * rim.x * rim.y) * (1. - .61 * smoothstep(.53,1.,pane.y));
    }
    col *= .92 + .16 * hash(gl_FragCoord.xy);
    gl_FragColor = vec4(max(col, 0.), 1.);
    #include <colorspace_fragment>
  }
`

export function createWindow() {
  const group = new THREE.Group()
  const uniforms = {
    nightSky: { value: skyline(false) },
    daySky: { value: skyline(true) },
    seconds: { value: 0 },
    rise: { value: 0 },
    daylight: { value: false },
    matrixMode: { value: true },
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    toneMapped: false,
    fragmentShader: glass,
    vertexShader: `
      varying vec3 world;
      varying vec2 pane;
      void main() {
        pane = uv;
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
  })
  const frames: THREE.BufferGeometry[] = []
  const panes: THREE.BufferGeometry[] = []
  const slats: THREE.BufferGeometry[] = []
  for (const x of [-2.24, 2.24]) {
    panes.push(new THREE.PlaneGeometry(4.45, 4.7).translate(x, 2.6, -3.085))
    for (const side of [-1, 1]) {
      frames.push(
        new THREE.BoxGeometry(0.119, 4.86, 0.183).translate(x + side * 2.225, 2.6, -3.025)
      )
      frames.push(new THREE.BoxGeometry(4.58, 0.117, 0.177).translate(x, 2.6 + side * 2.35, -3.021))
      slats.push(new THREE.BoxGeometry(0.016, 2, 0.014).translate(x + side * 1.39, 4.02, -2.823))
    }
    frames.push(new THREE.BoxGeometry(4.61, 0.066, 0.33).translate(x, 0.176, -2.947))
    for (let i = 0; i < 14; i++) {
      slats.push(
        new THREE.BoxGeometry(4.37, 0.019, 0.16)
          .rotateX(-0.36)
          .translate(x, 4.84 - i * 0.136, -2.91)
      )
    }
  }
  const trim = new THREE.Mesh(
    mergeGeometries(frames),
    new THREE.MeshStandardMaterial({ color: 0x302c25, roughness: 0.59 })
  )
  const blinds = new THREE.Mesh(
    mergeGeometries(slats),
    new THREE.MeshStandardMaterial({ color: 0x313b36, metalness: 0.38, roughness: 0.48 })
  )
  trim.receiveShadow = blinds.receiveShadow = true
  group.add(trim, blinds, new THREE.Mesh(mergeGeometries(panes), material))
  function frame(aspect: number) {
    const portrait = 1 - THREE.MathUtils.smootherstep(aspect, 0.58, 1.1)
    blinds.scale.y = 1 - portrait * 0.36
    blinds.position.y = 4.95 * (1 - blinds.scale.y)
    uniforms.rise.value = 0.13 * portrait
  }
  function update(elapsedMs: number, day: boolean, matrix: boolean) {
    uniforms.seconds.value = elapsedMs / 1000
    uniforms.daylight.value = day
    uniforms.matrixMode.value = matrix
  }
  return { group, frame, update }
}
