import {
  DepthTexture, Mesh, OrthographicCamera, PlaneGeometry, Scene,
  ShaderMaterial, WebGLRenderTarget, Vector2, HalfFloatType,
} from 'three'
import type { PerspectiveCamera, WebGLRenderer } from 'three'

const vertexShader = `
varying vec2 coord;
void main(){
  coord=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`
const fragmentShader = `
uniform sampler2D frame, depthMap;
uniform vec2 pixel;
uniform float zNear, zFar, focus, aperture, speed;
varying vec2 coord;
void main(){
  vec2 dir=coord-vec2(.5,.46);
  float depth=texture2D(depthMap,coord).x;
  float metres=(zNear*zFar)/(zFar-depth*(zFar-zNear));
  float coc=min(abs(1.-focus/metres),1.)*aperture;
  vec3 colour=texture2D(frame,coord).rgb;
  for(int i=1;i<=12;++i){
    float t=float(i)/12.;
    float angle=float(i)*2.39996;
    vec2 spread=vec2(cos(angle),sin(angle))*sqrt(t)*pixel*coc;
    vec2 trail=speed*dir*dot(dir,dir)*t;
    colour+=texture2D(frame,clamp(coord+spread-trail,vec2(.0),vec2(1.))).rgb;
  }
  gl_FragColor=vec4(colour/13.,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export interface Effects { speed: number; focus: number; aperture: number }
export function lens(renderer: WebGLRenderer) {
  const size = new Vector2()
  const post = new Scene()
  const eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const target = new WebGLRenderTarget(1, 1, {
    depthTexture: new DepthTexture(1, 1),
    type: renderer.extensions.has('EXT_color_buffer_float') ? HalfFloatType : undefined,
  })
  const uniforms = {
    frame: { value: target.texture }, depthMap: { value: target.depthTexture },
    pixel: { value: new Vector2(1, 1) }, speed: { value: 0 }, focus: { value: 0 },
    zNear: { value: 0 }, zFar: { value: 0 }, aperture: { value: 0 },
  }
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false })
  const geometry = new PlaneGeometry(2, 2)
  post.add(new Mesh(geometry, material))
  function draw(scene: Scene, camera: PerspectiveCamera, effects: Effects) {
    if (!effects.speed && !effects.aperture) return renderer.render(scene, camera)
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    uniforms.pixel.value.set(1 / size.x, 1 / size.y)
    uniforms.zNear.value = camera.near
    uniforms.zFar.value = camera.far
    uniforms.speed.value = effects.speed
    uniforms.focus.value = effects.focus
    uniforms.aperture.value = effects.aperture
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(post, eye)
  }
  return {
    draw,
    dispose() { target.dispose(); material.dispose(); geometry.dispose() },
  }
}
