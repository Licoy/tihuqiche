import {
  BufferAttribute, BufferGeometry, Color, Group, Mesh, PlaneGeometry, Points, ShaderMaterial,
} from 'three'
import { clamp, cycles } from './dynamics.ts'
import type { BotState, RiderOptions, RiderState, Weather } from './types.ts'

export function contactShade() {
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    uniforms: { opacity: { value: 1 } },
    vertexShader: `
      varying vec2 uv0;
      void main(){
        uv0 = uv * 2. - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 uv0;
      uniform float opacity;
      void main(){
        vec2 p = vec2(uv0.x,abs(uv0.y)-.45);
        float contact = exp(-dot(p,p) * 47.);
        float ao = exp(-dot(uv0,uv0) * 2.82);
        gl_FragColor = vec4(.006,.011,.016, (.61*contact+.29*ao) * opacity);
      }`,
  })
  const mesh = new Mesh(new PlaneGeometry(.85, 2.22).rotateX(-Math.PI / 2), mat)
  function apply(s: BotState & Partial<RiderState>, bike: number) {
    const altitude = s.altitude ?? 0
    mesh.scale.z = cycles[bike].base
    mesh.rotation.set(s.pitch ?? 0, s.yaw, 0, 'YXZ')
    mesh.position.set(s.x, s.y - altitude + .024, s.z)
    mat.uniforms.opacity.value = 1 - clamp(altitude / .85)
  }
  return { mesh, apply }
}

function dust(capacity: number) {
  const geometry = new BufferGeometry()
  const position = new BufferAttribute(new Float32Array(capacity * 3), 3)
  const velocity = new BufferAttribute(new Float32Array(capacity * 4), 4)
  const color = new BufferAttribute(new Float32Array(capacity * 4), 4)
  geometry.setAttribute('position', position)
  geometry.setAttribute('velocity', velocity)
  geometry.setAttribute('tint', color)
  const mat = new ShaderMaterial({
    uniforms: { time: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec4 velocity,tint;
      uniform float time;
      varying vec4 tint0;
      void main() {
        float t = time - velocity.w;
        vec3 p = position + t*velocity.xyz;
        p.y -= (tint.w<.06 ? 4.8 : 1.15)*t*t;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
        gl_PointSize = clamp((1.+t)*tint.w*700./max(.1,gl_Position.w),1.,77.);
        tint0 = vec4(tint.rgb,tint.w==0. ? 0. : max(0.,.77-t));
      }`,
    fragmentShader: `
      varying vec4 tint0;
      void main(){
        vec2 r = gl_PointCoord-.5;
        gl_FragColor = vec4(tint0.rgb,tint0.a * (1.-smoothstep(.0,.25,dot(r,r))));
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Points(geometry, mat)
  mesh.frustumCulled = false
  let index = 0, time = 0
  function pose(s: RiderState, dt: number, weather: Weather) {
    time += dt
    mat.uniforms.time.value = time
    const wet = s.surface === 'water' || weather === 'rain'
    const skid = Math.abs(s.slip) + s.braking
    if (!dt || !s.rearContact || s.speed < 1 || (s.surface === 'road' && !wet && skid < .54)) return
    const snow = s.surface === 'snow' || s.surface === 'ice'
    const rgb = new Color(wet ? 0xc3e6ff : snow ? 0xf4faff : s.surface === 'grass' ? 0x929f5a : 0xb19c89)
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw)
    const count = capacity * dt * clamp(.14 * s.speed)
    for (let i = 0; i < count; i++) {
      const j = index++ % capacity
      const spread = (Math.random() - .5) * (wet ? 3.8 : 1.54)
      const u = Math.random() * s.speed * .17
      position.setXYZ(j, s.x + sin * .54, s.y - s.grade * .54 + .025, s.z + cos * .54)
      velocity.setXYZW(j, sin * u + spread * cos, Math.random() * (wet ? 3.7 : 1.45), cos * u - spread * sin, time)
      color.setXYZW(j, rgb.r, rgb.g, rgb.b, wet ? .028 : snow ? .056 : .098)
    }
    position.needsUpdate = velocity.needsUpdate = color.needsUpdate = true
  }
  return { mesh, pose }
}

function trail(opts: RiderOptions) {
  const n = 186
  const positions = new BufferAttribute(new Float32Array(n * 18), 3)
  const stamp = new BufferAttribute(new Float32Array(n * 6), 1)
  const geo = new BufferGeometry().setAttribute('position', positions).setAttribute('stamp', stamp)
  const material = new ShaderMaterial({
    uniforms: { time: { value: 0 } }, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, side: 2,
    vertexShader: `
      attribute float stamp;
      varying float opacity;
      uniform float time;
      void main(){
        opacity = stamp == 0. ? 0. : max(0.,1.-(time-stamp)*.19);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying float opacity;
      void main(){ gl_FragColor = vec4(.041,.032,.024,opacity*.34); }
    `,
  })
  const mesh = new Mesh(geo, material)
  mesh.frustumCulled = false
  let prev: number[] | undefined, time = 0, index = 0
  function pose(s: RiderState, dt: number) {
    time += dt
    material.uniforms.time.value = time
    if (!dt || s.speed < .4) return
    const skid = Math.abs(s.slip) > .49 || s.braking > .69
    if (!s.rearContact || (s.surface === 'road' && !skid)) { prev = undefined; return }
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw)
    const x = s.x + .52 * sin, z = s.z + .52 * cos
    const y = opts.world.sample(x, z).height + .025
    const points = [x + cos * .046, y, z - sin * .046, x - cos * .046, y, z + sin * .046]
    if (prev && Math.hypot(x - prev[0], z - prev[2]) < 2) {
      const start = index++ % n * 6
      positions.set([...prev, ...points, ...prev.slice(3), ...points.slice(0, 3)], start * 3)
      for (let j = 0; j < 6; j++) stamp.setX(start + j, time)
      positions.needsUpdate = stamp.needsUpdate = true
    }
    prev = points
  }
  return { mesh, pose }
}

export function effects(opts: RiderOptions) {
  const shade = contactShade(), spray = dust(48 + 48 * opts.quality), marks = trail(opts)
  const group = new Group()
  group.add(shade.mesh, spray.mesh, marks.mesh)
  opts.scene.add(group)
  let { weather, outfit } = opts
  return {
    pose(s: RiderState, dt: number) {
      shade.apply(s, outfit.bike)
      spray.pose(s, dt, weather)
      marks.pose(s, dt)
    },
    setWeather(next: typeof weather) { weather = next },
    setOutfit(next: typeof outfit) { outfit = next },
    dispose() {
      group.removeFromParent()
      for (const { mesh } of [shade, spray, marks]) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    },
  }
}
