import * as T from 'three'
import { smooth } from './land.ts'
import type { Context, WorldOptions } from './shared.ts'

export function climate({ hour, weather, map }: Pick<WorldOptions, 'hour' | 'weather' | 'map'>) {
  const phase = (hour - 6) * Math.PI / 12
  const daylight = smooth((Math.sin(phase) + .25) * 1.9)
  const overcast = { rain: .92, snow: .78, cloudy: .63, fog: .9, clear: 0 }[weather]
  const angle = -2.8 + phase
  const sun = new T.Vector3(Math.cos(angle), .24 + Math.abs(Math.sin(phase)) * .88, Math.sin(angle)).normalize()
  const twilight = 1 - smooth(Math.abs(Math.sin(phase)) * 3.2)
  const color = new T.Color(map === 3 ? 0x413961 : 0x22334f)
    .lerp(new T.Color(0xc3e6fb), daylight)
    .lerp(new T.Color(0xffbf94), twilight * (1 - overcast))
    .lerp(new T.Color(0xb7c5d0), overcast * daylight)
  const fog = new T.FogExp2(color, { clear: .00214, rain: .0054, fog: .016, cloudy: .0028, snow: .006 }[weather])
  return { daylight, overcast, sun, fog, twilight }
}

const fragmentShader = `
  uniform sampler2D clouds, stars, dusk;
  uniform vec3 lightDir, horizon;
  uniform float seconds, day, grey, aurora, angle, twilight;
  varying vec3 ray;
  void main() {
    vec3 d = normalize(ray);
    float h = max(0.,d.y);
    float a = atan(d.z,d.x);
    vec2 uv = vec2(a * .15915 + angle + .00019 * seconds,.5 + asin(min(.999, h)) * .31831);
    vec2 xstep = dFdx(uv), ystep = dFdy(uv);
    xstep.x -= round(xstep.x);
    ystep.x -= round(ystep.x);
    vec3 textureSky = textureGrad(clouds,uv,xstep,ystep).rgb;
    float alignment = clamp(dot(d,lightDir),0.,1.);
    vec3 blue = textureSky * vec3(.59,1.21,1.86) * (1.05 + .41 * pow(1.-h,2.));
    blue += vec3(.74,.59,.43) * smoothstep(.44,.9,textureSky.r);
    vec3 starlight = textureGrad(stars,uv,xstep,ystep).rgb;
    vec3 night = starlight * starlight * vec3(.20,.42,1.07);
    vec3 color = mix(night,blue,day);
    vec3 sunset = textureGrad(dusk,uv,xstep,ystep).rgb * vec3(1.87,.93,.62);
    color = mix(color,sunset,twilight);
    float luminance = dot(color,vec3(.2126,.7152,.0722));
    color = mix(color, vec3(.89,.94,1.) * (luminance + day * .34), grey);
    color = mix(horizon, color, smoothstep(.003,.128 + .22 * grey,h));
    color += vec3(1.,.82,.58) * (1. - grey) * (.13 + day * .91) *
      (.47 * pow(alignment,23.) + 1.9 * pow(alignment,400.) + 22. * smoothstep(.99984,.99997,alignment));
    float wave = .22 + .075 * sin(4. * a + seconds * .21) + .063 * sin(11. * a + seconds * .34);
    float curtain = smoothstep(-.032, .027, h - wave) * exp(-max(0., h - wave) * 9.);
    curtain *= .78 + .16 * sin(77. * a + seconds * .82) + .09 * cos(145. * a);
    color += aurora * mix(vec3(.015,.7,.39),vec3(.38,.05,.82),smoothstep(.0,.21,h - wave)) * curtain;
    gl_FragColor = vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

function dome(ctx: Context) {
  const { sun, daylight, overcast, fog } = ctx
  const angle = .594 - Math.atan2(sun.z, sun.x) / (Math.PI * 2)
  const material = new T.ShaderMaterial({
    uniforms: {
      clouds: { value: ctx.textures.sky }, stars: { value: ctx.textures.stars },
      dusk: { value: ctx.textures.dusk }, twilight: { value: 0 }, lightDir: { value: sun }, horizon: { value: fog.color },
      seconds: { value: 0 }, day: { value: daylight }, grey: { value: overcast },
      aurora: { value: ctx.map === 7 ? (1 - daylight) * (1 - overcast) : 0 }, angle: { value: angle },
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position,1.)).xyww;
      }`,
    fragmentShader,
    side: T.BackSide, depthWrite: false,
  })
  const mesh = new T.Mesh(new T.SphereGeometry(1, 48, 24), material)
  mesh.frustumCulled = false
  mesh.renderOrder = 20
  ctx.group.add(mesh)
  ctx.animate.push(time => {
    const u = material.uniforms
    u.seconds.value = time
    u.day.value = ctx.daylight
    u.twilight.value = 1 - smooth(Math.abs(Math.sin((ctx.hour - 6) * Math.PI / 12)) * 3.2)
    u.aurora.value = ctx.map === 7 ? (1 - ctx.daylight) * (1 - overcast) : 0
    u.angle.value = .594 - Math.atan2(sun.z, sun.x) / (Math.PI * 2)
  })
}

function weatherParticles(ctx: Context) {
  const snow = ctx.weather === 'snow'
  const petals = ctx.map === 5 && ctx.weather === 'clear'
  if (ctx.weather !== 'rain' && !snow && !petals) return
  const count = (snow || petals ? 280 : 630) * (ctx.quality + 1)
  const falling = snow || petals
  const coords = new Float32Array(count * (falling ? 3 : 6))
  for (let i = 0; i < count; i++) {
    const n = i * (falling ? 3 : 6)
    coords[n] = ctx.random() * 48
    coords[n + 1] = ctx.random() * 26
    coords[n + 2] = ctx.random() * 48
    if (!falling) coords.set([coords[n] - .095, coords[n + 1] + .58, coords[n + 2]], n + 3)
  }
  const geom = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(coords, 3))
  const material = new T.ShaderMaterial({
    uniforms: { seconds: { value: 0 }, speed: { value: falling ? .95 : 19 },
      tint: { value: new T.Color(petals ? 0xffb1c6 : 0xe7f7ff) } },
    vertexShader: `
      uniform float seconds,speed;
      varying float opacity;
      void main() {
        vec3 p = position + vec3(1.7 * seconds, -speed * seconds, .32 * seconds);
        vec3 period = vec3(48.,26.,48.);
        vec3 local = mod(p - cameraPosition,period) - period * .5;
        opacity = (1. - smoothstep(13.,24.,length(local))) * (speed > 5. ? .42 : .97);
        gl_Position = projectionMatrix * viewMatrix * vec4(local+cameraPosition,1.);
        gl_PointSize = clamp(27. / max(.1,gl_Position.w),1.,7.);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying float opacity;
      void main(){
        gl_FragColor=vec4(tint,opacity);
        #include <colorspace_fragment>
      }`, transparent: true, depthWrite: false,
  })
  const particles = falling ? new T.Points(geom, material) : new T.LineSegments(geom, material)
  particles.frustumCulled = false
  ctx.group.add(particles)
  ctx.animate.push(time => { material.uniforms.seconds.value = time })
}

export function illuminate(ctx: Context) {
  const { daylight, weather, overcast, sun, group, renderer, fog, quality, scene } = ctx
  scene.fog = fog
  scene.background = fog.color
  scene.environment = ctx.textures.environment
  scene.environmentIntensity = .17 + daylight * .33
  renderer.shadowMap.enabled = quality > 0
  renderer.shadowMap.type = T.PCFShadowMap
  const ambient = new T.HemisphereLight(0xcbe4ff, 0xffdbad, .39 + daylight * (1.09 + .67 * overcast))
  const direct = new T.DirectionalLight(new T.Color(0x9ab8ff).lerp(new T.Color(0xffe6bc), daylight),
    .42 + daylight * (3.15 - overcast * 2.92))
  direct.castShadow = quality > 0
  const side = [16, 1024, 2048, 3072][quality]
  direct.shadow.mapSize.set(side, side)
  Object.assign(direct.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, far: 145 })
  direct.shadow.camera.updateProjectionMatrix()
  direct.shadow.normalBias = .027
  direct.shadow.bias = -.00025
  direct.shadow.radius = 2.3
  group.add(direct, direct.target, ambient)
  const density = fog.density, moon = new T.Color(0x9ab8ff), sunlight = new T.Color(0xffe6bc)
  const sunset = new T.Color(0xff9858)
  let lastHour = -1
  ctx.animate.push((time, camera, focus) => {
    if (lastHour !== ctx.hour) {
      const current = climate(ctx)
      lastHour = ctx.hour
      ctx.daylight = current.daylight
      fog.color.copy(current.fog.color)
      sun.copy(current.sun)
      scene.environmentIntensity = .25 + ctx.daylight * .25
      direct.color.copy(moon).lerp(sunlight, ctx.daylight).lerp(sunset, current.twilight)
      direct.intensity = .94 + ctx.daylight * (2.63 - overcast * 2.92)
      ambient.intensity = .81 + ctx.daylight * (.67 + .67 * overcast)
    }
    fog.density = T.MathUtils.lerp(density, .00039, smooth((camera.position.y - focus.y - 51) / 210))
    direct.target.position.copy(focus)
    direct.position.copy(focus).addScaledVector(sun, 73)
    if (weather === 'rain') ambient.intensity = .43 + ctx.daylight * 1.53 + 1.3 * Math.pow(Math.max(0, Math.sin(time * .33)), 420)
  })
  ctx.release.push(() => direct.shadow.dispose())
  dome(ctx)
  weatherParticles(ctx)
}
