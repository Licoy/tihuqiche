import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { columns, rows, spacing, north, west } from './land.ts'
import type { Context } from './shared.ts'

const vertexShader = `
  uniform mat4 textureMatrix;
  uniform float seconds, wind;
  varying vec4 projected;
  varying vec3 wp;
  void main() {
    vec3 displaced = position;
    displaced.z += wind * (.082 * sin(position.x * .64 + position.y * .21 - seconds * 1.8)
      + .048 * sin(position.x * .38 - position.y * .66 - seconds * 2.2));
    projected = textureMatrix * vec4(displaced,1.);
    wp = (modelMatrix * vec4(displaced,1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp,1.);
  }`

const fragmentShader = `
  uniform vec3 sun, haze;
  uniform sampler2D tDiffuse, normalField, bed, sky;
  uniform float seconds, light, wind, density, realtime, frozen, angle, lagoon;
  uniform vec4 region;
  varying vec4 projected;
  varying vec3 wp;
  void main() {
    vec2 p = wp.xz;
    float t = seconds * wind;
    vec3 n1 = texture2D(normalField,p / vec2(14.,21.) - vec2(.036,.021) * t).xyz;
    vec3 n2 = texture2D(normalField,p.yx / vec2(4.,-7.) + vec2(.043,.061) * t).xyz;
    vec3 n3 = texture2D(normalField,p / vec2(38.,32.) - vec2(.021,-.007) * t).xyz;
    vec3 eye = normalize(cameraPosition - wp);
    float range = distance(cameraPosition,wp);
    vec2 ripples = ((n1.xy - .5) * .46 + (n2.xy - .5) * .29 + (n3.xy - .5) * .31)
      * mix(1.,.22,smoothstep(16.,380.,range)) * mix(.05,wind,1.-frozen);
    vec3 norm = normalize(vec3(ripples.x,1.,ripples.y));
    vec3 reflection = reflect(-eye,norm);
    float fresnel = .052 + .82 * pow(1. - clamp(dot(eye,norm),0.,1.),4.);
    vec2 skyUV = vec2(atan(reflection.z,reflection.x) * .15915 + angle,
      .5 + asin(clamp(reflection.y,.02,.99)) * .31831);
    vec3 env = texture2D(sky,skyUV).rgb * light;
    if(realtime > .5){
      vec2 uv = projected.xy / projected.w + vec2(ripples.x,ripples.y * 1.5) * .082;
      env = texture2D(tDiffuse, clamp(uv,.001,.999)).rgb;
    }
    float d = texture2D(bed, (p - region.xy) / region.zw).r * 16.;
    if (p.x > 160. || abs(p.y) > 540.) d = 16.;
    float depth = d + wp.y + .6 * (n1.z - .5) + .21 * (n2.z - .5);
    float shoal = 1. - smoothstep(.1,9.5,depth);
    vec3 deepSea = vec3(.004,.099,.206);
    vec3 teal = mix(deepSea, vec3(.008,.37,.398),shoal);
    vec3 bedColor = mix(teal, vec3(.218,.76,.638), pow(shoal,5.));
    bedColor = mix(bedColor,vec3(.009,.41,.42) + n1.z * .16,lagoon * .71);
    vec3 body = mix(bedColor,vec3(.22,.47,.63) + .31 * n2.b, frozen) * (light + .28 * frozen);
    vec3 water = mix(body, env, fresnel * .77);
    float shine = max(0.,dot(reflection,sun));
    water += light * vec3(1.,.91,.73) * (21. * pow(shine,550.) + .42 * pow(shine,23.));
    float crest = sin(d * 6.4 + t * 1.59 + n3.b * 4.);
    float foam = (1. - smoothstep(.04,1.53,depth)) *
      smoothstep(.29,.83,n2.z + n1.z * .57 + .27 * crest - depth * .49);
    foam += smoothstep(.92,1.06, n1.z * .62 + n2.z * .54) * .68;
    water = mix(water, vec3(.78,.97,1.) * light, clamp(foam,0.,1.) * (1.-frozen));
    float air = 1. - exp(-density * density * range * range);
    gl_FragColor = vec4(mix(water,haze,air),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

function seawaterGrid() {
  const geo = new T.PlaneGeometry(1, 1, 110, 180)
  const pos = geo.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const u = .5 - pos.getX(i), v = pos.getY(i) * 2
    pos.setXYZ(i, 240 - 240 * u - 1630 * u ** 7 + 1880 * Math.max(0, 1 - u * 9) ** 2, v * 650 + 1140 * v ** 13, 0)
  }
  return geo
}

export function buildSea(ctx: Context) {
  const { group, textures, map, land, weather, quality, fog } = ctx
  const depth = Uint8Array.from(land.heights, h => Math.max(0, Math.min(255, -16 * h)))
  const bed = new T.DataTexture(depth, columns + 1, rows + 1, T.RedFormat)
  bed.minFilter = bed.magFilter = T.LinearFilter
  bed.needsUpdate = true
  const size = [1, 1, 416, 720][quality]
  const sea = new Reflector(seawaterGrid(), {
    textureWidth: size, textureHeight: size, clipBias: .002, multisample: 0,
    shader: { vertexShader, fragmentShader, uniforms: {
      textureMatrix: { value: null }, tDiffuse: { value: null }, color: { value: null },
    } },
  })
  const uniforms = (sea.material as T.ShaderMaterial).uniforms
  const region = new T.Vector4(west - spacing / 2, north - spacing / 2,
    spacing * (columns + 1), spacing * (rows + 1))
  Object.assign(uniforms, {
    seconds: { value: 0 }, sun: { value: ctx.sun }, wind: { value: map === 7 ? 0 : weather === 'rain' ? 1.55 : 1 },
    haze: { value: fog.color }, density: { value: fog.density }, region: { value: region },
    lagoon: { value: Number(map === 6) }, realtime: { value: 0 }, frozen: { value: Number(map === 7) }, sky: { value: textures.sky },
    light: { value: (.04 + .94 * ctx.daylight) * (1 - .58 * ctx.overcast) },
    normalField: { value: textures.waves }, bed: { value: bed }, angle: { value: .975 },
  })
  sea.rotation.x = -Math.PI / 2
  sea.position.x = -88
  const reflect = sea.onBeforeRender
  sea.onBeforeRender = function (...args) {
    if (uniforms.realtime.value === 1) reflect.apply(this, args)
  }
  group.add(sea)
  ctx.animate.push((time, camera) => {
    uniforms.seconds.value = time
    uniforms.angle.value = .594 - Math.atan2(ctx.sun.z, ctx.sun.x) / (Math.PI * 2)
    uniforms.light.value = (.04 + .94 * ctx.daylight) * (1 - .58 * ctx.overcast)
    uniforms.density.value = fog.density
    uniforms.realtime.value = Number(quality >= 2 && camera.position.y < 120 && camera.position.x < 130)
  })
  ctx.release.push(() => { bed.dispose(); sea.getRenderTarget().dispose() })
}
