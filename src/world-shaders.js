import * as T from 'three';

// Atmospheric sky dome with 3-stop gradient, sun/moon corona, painted clouds and twinkling stars.
export function createSkyDome() {
  const geometry = new T.SphereGeometry(285, 24, 14);
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: new T.Color('#3899c4') },
      uMid: { value: new T.Color('#a8e3dc') },
      uHorizon: { value: new T.Color('#e6f6e6') },
      uSunColor: { value: new T.Color('#fff1c1') },
      uGlowColor: { value: new T.Color('#ffe0a3') },
      uSunDir: { value: new T.Vector3(-0.3, 0.22, -0.92).normalize() },
      uNight: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uGlowColor;
      uniform vec3 uSunDir;
      uniform float uNight;
      uniform float uTime;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p = p * 2.03 + vec2(17.1, 31.7);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        // Smooth 3-stop atmospheric sky gradient
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
        col = mix(col, uZenith, smoothstep(0.22, 0.85, h));

        // Subtle warm/luminous horizon atmospheric band
        float horizonBand = exp(-abs(d.y) * 9.0);
        col = mix(col, uHorizon, horizonBand * 0.45);

        // Sun / Moon disc & Mie atmospheric halo
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 5.5) * (uNight > 0.5 ? 0.18 : 0.42);
        float tightGlow = pow(sunDot, uNight > 0.5 ? 84.0 : 48.0) * (uNight > 0.5 ? 0.32 : 0.68);
        float discEdge = uNight > 0.5 ? 0.9990 : 0.9968;
        float disc = smoothstep(discEdge - 0.0011, discEdge + 0.0004, sunDot);
        col += uGlowColor * halo + uSunColor * tightGlow;
        col = mix(col, uSunColor * (uNight > 0.5 ? 1.08 : 1.16), disc);

        // High drifting soft stylized cloud wisps
        if (d.y > 0.03) {
          vec2 cloudUv = d.xz / (d.y + 0.24) * 1.15 + vec2(uTime * 0.006, -uTime * 0.003);
          float c = fbm(cloudUv);
          float cloudMask = smoothstep(0.50, 0.76, c) * smoothstep(0.03, 0.22, d.y) * (1.0 - smoothstep(0.55, 0.95, d.y));
          vec3 cloudCol = mix(uHorizon * 1.08, uSunColor, pow(sunDot, 3.0) * 0.65);
          cloudCol = mix(cloudCol, vec3(0.24, 0.33, 0.48), uNight * 0.72);
          col = mix(col, cloudCol, cloudMask * (uNight > 0.5 ? 0.22 : 0.42));
        }

        // Twinkling night starfield + subtle zenith aurora ribbon
        if (uNight > 0.01 && d.y > 0.05) {
          vec2 starUv = d.xz / (d.y + 0.35) * 65.0;
          vec2 cell = floor(starUv);
          vec2 local = fract(starUv) - 0.5;
          float rnd = hash21(cell);
          if (rnd > 0.965) {
            float dist = length(local);
            float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + rnd * 4.0) + rnd * 62.0);
            float star = smoothstep(0.18, 0.02, dist) * twinkle * smoothstep(0.05, 0.25, d.y);
            vec3 starTint = mix(vec3(0.85, 0.93, 1.0), vec3(1.0, 0.92, 0.75), fract(rnd * 19.3));
            col += starTint * star * uNight * 1.15;
          }
          // Subtle night sky aurora shimmer
          float aurora = sin(d.x * 5.0 + uTime * 0.22 + noise(d.xz * 3.0) * 2.5) * 0.5 + 0.5;
          float band = smoothstep(0.16, 0.45, d.y) * (1.0 - smoothstep(0.45, 0.78, d.y));
          col += vec3(0.14, 0.52, 0.58) * aurora * band * uNight * 0.09;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'sky-dome';
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, material, geometry };
}

// Animated stylized ocean / river / desert dunes surface shader with shoreline foam & specular glints.
export function createWaterSurface() {
  const geometry = new T.PlaneGeometry(660, 620, 40, 40);
  geometry.rotateX(-Math.PI / 2);

  const material = new T.ShaderMaterial({
    uniforms: {
      uShallow: { value: new T.Color('#2fb8b2') },
      uDeep: { value: new T.Color('#0e6f84') },
      uFoam: { value: new T.Color('#e8fff8') },
      uSpecColor: { value: new T.Color('#fff4cc') },
      uFogColor: { value: new T.Color('#e6f6e6') },
      uFogNear: { value: 58.0 },
      uFogFar: { value: 215.0 },
      uSunDir: { value: new T.Vector3(-0.3, 0.25, -0.92).normalize() },
      uTime: { value: 0.0 },
      uDistance: { value: 0.0 },
      uDesert: { value: 0.0 },
      uNight: { value: 0.0 },
      uCityGlow: { value: 0.0 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uDistance;
      uniform float uDesert;
      varying vec3 vWorldPos;
      varying float vWave;
      varying float vFogDepth;

      void main() {
        vec3 pos = position;
        float wz = pos.z - uDistance;
        float wave = 0.0;
        if (uDesert > 0.5) {
          // Sculpted rolling desert dunes outside the roadway
          float outside = smoothstep(5.5, 16.0, abs(pos.x));
          wave = (sin(pos.x * 0.09 + wz * 0.045) * 0.95 + cos(pos.x * 0.05 - wz * 0.07) * 0.65) * outside;
        } else {
          float w1 = sin(pos.x * 0.24 + wz * 0.16 + uTime * 1.45) * 0.13;
          float w2 = cos(pos.x * 0.14 - wz * 0.22 + uTime * 1.05) * 0.09;
          float w3 = sin((pos.x + wz) * 0.42 + uTime * 2.1) * 0.04;
          wave = w1 + w2 + w3;
        }
        pos.y += wave;
        vWave = wave;
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPos = viewMatrix * worldPos;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uFoam;
      uniform vec3 uSpecColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uDistance;
      uniform float uDesert;
      uniform float uNight;
      uniform float uCityGlow;

      varying vec3 vWorldPos;
      varying float vWave;
      varying float vFogDepth;

      void main() {
        vec3 col;
        float wz = vWorldPos.z - uDistance;

        if (uDesert > 0.5) {
          // Wind-rippled sunlit golden sand dunes
          float ripple = sin(vWorldPos.x * 1.8 + wz * 0.65 + sin(wz * 0.12) * 2.0) * 0.5 + 0.5;
          float slope = clamp(vWave * 0.42 + 0.5, 0.0, 1.0);
          col = mix(uDeep, uShallow, slope);
          col += vec3(0.08, 0.06, 0.02) * ripple * (1.0 - uNight * 0.65);
          // Tiny sun sparkles on sand grains
          float grain = fract(sin(dot(floor(vec2(vWorldPos.x * 3.0, wz * 3.0)), vec2(12.9898, 78.233))) * 43758.5453);
          float glint = smoothstep(0.992, 1.0, grain) * (0.4 + 0.6 * sin(uTime * 3.0 + grain * 40.0));
          col += uSpecColor * glint * (1.0 - uNight * 0.7) * 0.45;
          col = mix(col, col * vec3(0.32, 0.36, 0.52), uNight * 0.75);
        } else {
          // Depth gradient: bright turquoise near road & shore, deep ocean further out
          float distFromRoad = abs(vWorldPos.x);
          float depthT = smoothstep(6.0, 58.0, distFromRoad);
          col = mix(uShallow, uDeep, depthT);

          // Subtle wave crest brightening & stylized caustic bands
          float crest = smoothstep(0.05, 0.22, vWave);
          col = mix(col, uShallow * 1.22, crest * 0.42);

          // Animated shoreline foam lapping near road piers & beach edge
          float shoreWave = sin(wz * 0.38 + uTime * 2.1) * 0.7 + cos(wz * 0.17 - uTime * 1.3) * 0.5;
          float leftEdge = abs(vWorldPos.x + 6.4 + shoreWave * 0.55);
          float rightEdge = abs(vWorldPos.x - 6.6 + shoreWave * 0.55);
          float foamLine = smoothstep(1.35, 0.2, min(leftEdge, rightEdge)) * 0.75;
          float outerFoam = smoothstep(0.18, 0.24, vWave) * (0.45 + 0.35 * sin(wz * 0.7 + uTime * 3.2)) * 0.45;
          col = mix(col, uFoam, clamp(foamLine + outerFoam, 0.0, 0.85));

          // Procedural wave normal for crisp sun/moon specular shimmer
          vec3 N = normalize(vec3(
            cos(vWorldPos.x * 0.24 + wz * 0.16 + uTime * 1.45) * 0.14,
            1.0,
            sin(vWorldPos.x * 0.14 - wz * 0.22 + uTime * 1.05) * 0.14
          ));
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 56.0);
          float broadSpec = pow(max(dot(N, H), 0.0), 14.0) * 0.13;
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

          col = mix(col, uFogColor, fresnel * 0.28);
          col += uSpecColor * (spec * 0.72 + broadSpec) * (uNight > 0.5 ? 0.58 : 0.78);

          // City river night reflections (warm amber & magenta-cyan ripples)
          if (uNight > 0.1 && uCityGlow > 0.1) {
            float shimmer = sin(wz * 0.9 + uTime * 3.4 + vWorldPos.x * 0.6) * 0.5 + 0.5;
            float stripe = exp(-pow((vWorldPos.x + 14.0) * 0.09, 2.0)) + exp(-pow((vWorldPos.x - 14.0) * 0.09, 2.0));
            vec3 cityTint = mix(vec3(1.0, 0.72, 0.35), vec3(0.45, 0.88, 0.98), sin(wz * 0.08) * 0.5 + 0.5);
            col += cityTint * shimmer * stripe * uNight * uCityGlow * 0.38;
          }

          // Dark mode ambient water deepening
          col = mix(col, col * vec3(0.44, 0.52, 0.68), uNight * 0.55);
        }

        // Smooth distance fog matching scene.fog
        float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
        col = mix(col, uFogColor, fogFactor);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(0, -2.08, -105);
  mesh.name = 'animated-water';
  return { mesh, material, geometry };
}
