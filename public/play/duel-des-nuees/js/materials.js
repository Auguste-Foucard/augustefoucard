// Matériaux « figurine peinte » : ombrage toon adouci, liseré de lumière, contour coloré et flash d'impact.
import * as THREE from './three.js';

let gradientTex = null;
/** Rampe d'ombrage douce (3 paliers fondus) : rendu satiné, pas de bandes dures. */
export function toonGradient() {
  if (gradientTex) return gradientTex;
  const w = 64;
  const data = new Uint8Array(w * 4);
  const step = (x, e0, e1) => {
    const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1);
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < w; i++) {
    const x = i / (w - 1);
    let v = 0.5 + 0.24 * step(x, 0.18, 0.34) + 0.18 * step(x, 0.52, 0.66) + 0.08 * step(x, 0.86, 0.96);
    v = Math.round(v * 255);
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  gradientTex = new THREE.DataTexture(data, w, 1, THREE.RGBAFormat);
  gradientTex.minFilter = gradientTex.magFilter = THREE.LinearFilter;
  gradientTex.needsUpdate = true;
  return gradientTex;
}

export const sharedUniforms = {
  uResolution: { value: new THREE.Vector2(1280, 720) },
  uPixelRatio: { value: 1 },
  uTime: { value: 0 },
};

/** Uniforms propres à un personnage (flash blanc à l'impact, teinte d'élément...). */
export function makeFx() {
  return {
    uFlash: { value: 0 },
    uFlashColor: { value: new THREE.Color(1, 1, 1) },
    uRim: { value: new THREE.Color(0xfff1dc) },
    uRimStrength: { value: 0.55 },
    uTint: { value: new THREE.Color(1, 1, 1) },
  };
}

const defaultFx = makeFx();

/**
 * Matériau toon principal.
 * opts: { fx, map, emissive, emissiveIntensity, rim, transparent, opacity, side, flat }
 */
export function toon(color, opts = {}) {
  const fx = opts.fx || defaultFx;
  const m = new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient(),
    map: opts.map || null,
    emissive: opts.emissive != null ? opts.emissive : 0x000000,
    emissiveIntensity: opts.emissiveIntensity != null ? opts.emissiveIntensity : 1,
    emissiveMap: opts.emissiveMap || null,
    transparent: !!opts.transparent,
    opacity: opts.opacity != null ? opts.opacity : 1,
    side: opts.side || THREE.FrontSide,
    depthWrite: opts.depthWrite != null ? opts.depthWrite : true,
  });
  const rimStrength = opts.rim != null ? opts.rim : null;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uFlash = fx.uFlash;
    shader.uniforms.uFlashColor = fx.uFlashColor;
    shader.uniforms.uRim = fx.uRim;
    shader.uniforms.uRimStrength = rimStrength != null ? { value: rimStrength } : fx.uRimStrength;
    shader.uniforms.uTint = fx.uTint;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uFlash; uniform vec3 uFlashColor; uniform vec3 uRim; uniform float uRimStrength; uniform vec3 uTint;`
      )
      .replace(
        '#include <opaque_fragment>',
        `{
  vec3 vdir = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition);
  float fres = 1.0 - clamp(dot(normal, vdir), 0.0, 1.0);
  float rim = smoothstep(0.55, 0.95, fres) * (0.55 + 0.45 * clamp(normal.y * 0.5 + 0.6, 0.0, 1.0));
  outgoingLight += uRim * rim * uRimStrength * (0.35 + 0.65 * diffuseColor.rgb);
  outgoingLight *= uTint;
  outgoingLight = mix(outgoingLight, uFlashColor, uFlash);
}
#include <opaque_fragment>`
      );
  };
  m.customProgramCacheKey = () => 'toon' + (rimStrength != null ? 'r' : '');
  return m;
}

const outlineCache = new Map();
/** Contour par coque inversée, épaisseur constante à l'écran. */
export function outlineMat(color = 0x2a2140, width = 2.2) {
  const key = color + ':' + width;
  if (outlineCache.has(key)) return outlineCache.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uWidth: { value: width },
      uResolution: sharedUniforms.uResolution,
      uPixelRatio: sharedUniforms.uPixelRatio,
    },
    vertexShader: /* glsl */ `
      uniform float uWidth; uniform vec2 uResolution; uniform float uPixelRatio;
      void main(){
        vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec3 vn = normalize(normalMatrix * normal);
        vec2 dir = vn.xy; float l = length(dir);
        dir = l > 1e-4 ? dir / l : vec2(0.0);
        clip.xy += dir * (uWidth * uPixelRatio) / uResolution * 2.0 * clip.w;
        clip.z += 0.0004 * clip.w;
        gl_Position = clip;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main(){ gl_FragColor = vec4(uColor, 1.0); }`,
    side: THREE.BackSide,
  });
  outlineCache.set(key, m);
  return m;
}

/** Matériau lumineux additif (cristaux, braises, effets). */
export function glow(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
  });
}

/** Texture canvas utilitaire. */
export function canvasTexture(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Texture ronde douce (particules, ombres, halos). */
let softDot = null;
export function softDotTexture() {
  if (softDot) return softDot;
  softDot = canvasTexture(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
  return softDot;
}
