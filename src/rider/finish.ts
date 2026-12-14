import { MeshStandardMaterial } from 'three'

const grain = `
  float hash(vec2 p) {
    vec3 n = fract(vec3(p.xyx) * vec3(.1031,.11369,.13787));
    n += dot(n,n.yzx + 19.19);
    return fract((n.x+n.y)*n.z);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
      mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
  }
`

const plumage = `
  float detail(vec3 p) {
    vec2 st = p.xy;
    st += vec2(.37*noise2(st*.56),.4*noise2(st*vec2(.73,.38)));
    float plumage = .0;
    for (int i=0; i<2; i++) {
      vec2 uv = st + .5*float(i);
      vec2 cell = floor(uv);
      vec2 local = fract(uv) - .5;
      float w = local.x + .08 * sin(local.y*3.1 + cell.x);
      float y = local.y + w*w * 1.43;
      float barbs = noise2(vec2(w*14., y*2.7 + abs(w)*2.1));
      float edge = smoothstep(.34,.48,y+.08*barbs)*smoothstep(.08,.27,local.y+.22);
      float rachis = (1.-smoothstep(.0,.049,abs(w)))*(1.-smoothstep(.07,.46,abs(local.y)));
      float coat = .63*barbs + .37*hash(cell);
      plumage += .33*coat - .37*edge + .112*rachis;
    }
    return plumage;
  }
`

const bill = `
  float detail(vec3 p) {
    float z = p.z + .29 * p.y;
    float angle = p.y + .048*sin(p.z*5.) + .127*p.x*p.x;
    float ridges = noise2(vec2(z*10.,angle*180.));
    float pores = noise2(vec2(p.z*329.,p.y*323.));
    return .44*ridges + .33*pores + .26*noise2(vec2(z*21.,angle*49.));
  }
`

const vanes = `
  float detail(vec3 p) {
    float z = p.z - .53*p.y + .039*sin(p.z*12.1);
    float y = p.y + .12*p.x + .26*p.z + .024*sin(p.z*7.);
    float streak = noise2(vec2(y*220.,z*23.));
    float barbs = noise2(vec2(y*339.,z*46.));
    return .59*streak + .41*barbs;
  }
`

// The varied surface is evaluated in rest space so its strands follow head turns
// and wing strokes. Derivatives attenuate detail on distant or grazing surfaces.
export function finish(material: MeshStandardMaterial, kind: 'body' | 'wing' | 'bill') {
  material.customProgramCacheKey = () => 'pelican-' + kind
  material.onBeforeCompile = shader => {
    const body = kind === 'body'
    const coords = body ? 'vec3(uv, 0.)' : 'position'
    const source = body ? plumage : kind === 'wing' ? vanes : bill
    const scale = body ? '.46' : kind === 'wing' ? '.52' : '.33'
    shader.vertexShader = 'varying vec3 rest;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n rest = ' + coords + ';')
    shader.fragmentShader = 'varying vec3 rest;\n' + grain + source + shader.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float relief = detail(rest);
        float attenuation = 1. - smoothstep(.02,.18,length(fwidth(rest)) * ${body ? '1.' : '16.'});
        diffuseColor.rgb *= 1. + ${scale} * (relief - .51) * attenuation;
        normal = normalize(normal + vec3(-dFdx(relief),-dFdy(relief),0.) * .84 * attenuation);
      `)
  }
}
