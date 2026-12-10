// L'arène : une île de pierre suspendue au-dessus d'une mer de nuages, cascades, arbres en fleurs, îles lointaines.
import * as THREE from './three.js';
import { ARENA } from './config.js';
import { toon, outlineMat, canvasTexture, sharedUniforms } from './materials.js';
import * as G from './geo.js';
import { rand, TAU, sdRoundRect, clamp } from './util.js';

function roundRectShape(hw, hd, r) {
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd); s.absarc(hw - r, -hd + r, r, -Math.PI / 2, 0, false);
  s.lineTo(hw, hd - r); s.absarc(hw - r, hd - r, r, 0, Math.PI / 2, false);
  s.lineTo(-hw + r, hd); s.absarc(-hw + r, hd - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hd + r); s.absarc(-hw + r, -hd + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Point du contour du rectangle arrondi pour un paramètre t ∈ [0, 1). */
function perimeterPoints(hw, hd, r, n) {
  const pts = roundRectShape(hw, hd, r).getSpacedPoints(n);
  pts.pop();
  return pts.map((p) => ({ x: p.x, z: -p.y }));
}

function floorTexture(hw, hd, r, palette) {
  const W = 1536, H = Math.round((W * hd) / hw);
  return canvasTexture(W, H, (g) => {
    const sx = W / (hw * 2), sz = H / (hd * 2);
    const toPx = (x, z) => [(x + hw) * sx, (z + hd) * sz];
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = palette.grout; g.fillRect(0, 0, W, H);
    // Dalles irrégulières
    const tile = 0.82;
    for (let row = 0, z = -hd; z < hd; row++, z += tile * 0.82) {
      const off = row % 2 ? tile * 0.5 : 0;
      for (let x = -hw - off; x < hw; x += tile * (0.8 + rnd() * 0.5)) {
        const w = tile * (0.75 + rnd() * 0.45), d = tile * 0.72;
        const [px, pz] = toPx(x + 0.04, z + 0.04);
        const pw = (w - 0.08) * sx, pd = (d - 0.06) * sz;
        const k = rnd();
        const base = palette.stones[Math.floor(k * palette.stones.length)];
        g.fillStyle = base;
        const rr = 14 + rnd() * 10;
        g.beginPath(); g.roundRect(px, pz, pw, pd, rr); g.fill();
        // Lumière peinte sur le haut de la dalle
        const gr = g.createLinearGradient(px, pz, px, pz + pd);
        gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(60,30,80,0.12)');
        g.fillStyle = gr; g.beginPath(); g.roundRect(px, pz, pw, pd, rr); g.fill();
        // Petites taches
        for (let i = 0; i < 3; i++) {
          g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '90,60,100'},${0.04 + rnd() * 0.05})`;
          g.beginPath(); g.ellipse(px + rnd() * pw, pz + rnd() * pd, 6 + rnd() * 14, 4 + rnd() * 8, 0, 0, TAU); g.fill();
        }
      }
    }
    // Mousse près des bords
    for (let i = 0; i < 260; i++) {
      const a = rnd() * TAU;
      const x = (rnd() * 2 - 1) * hw, z = (rnd() * 2 - 1) * hd;
      const d = sdRoundRect(x, z, hw, hd, r);
      if (d > -0.12 || d < -0.8 || rnd() > 0.4) continue;
      const [px, pz] = toPx(x, z);
      g.fillStyle = rnd() > 0.5 ? palette.moss : palette.moss2;
      g.globalAlpha = 0.55 + rnd() * 0.35;
      g.beginPath(); g.ellipse(px, pz, 10 + rnd() * 26, 7 + rnd() * 16, a, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    // Rosace centrale incrustée
    const [cx, cz] = toPx(0, 0);
    const R = 1.6 * sx;
    g.strokeStyle = palette.inlay; g.lineWidth = 10;
    g.beginPath(); g.arc(cx, cz, R, 0, TAU); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.arc(cx, cz, R * 0.72, 0, TAU); g.stroke();
    g.fillStyle = palette.inlay;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.save(); g.translate(cx, cz); g.rotate(a);
      g.beginPath(); g.moveTo(0, -R * 0.68); g.quadraticCurveTo(R * 0.12, -R * 0.35, 0, -R * 0.1); g.quadraticCurveTo(-R * 0.12, -R * 0.35, 0, -R * 0.68); g.fill();
      g.restore();
    }
    g.beginPath(); g.arc(cx, cz, R * 0.12, 0, TAU); g.fill();
    // Liseré clair le long du bord (on lit immédiatement la limite)
    g.save();
    g.translate(W / 2, H / 2); g.scale(sx, sz);
    const trim = (inset, color, lw) => {
      g.strokeStyle = color; g.lineWidth = lw / sx;
      g.beginPath(); g.roundRect(-hw + inset, -hd + inset, (hw - inset) * 2, (hd - inset) * 2, Math.max(0.1, r - inset)); g.stroke();
    };
    trim(0.2, palette.trim, 0.36 * sx);
    trim(0.42, 'rgba(70,40,80,0.35)', 0.05 * sx);
    trim(0.05, palette.trimDark, 0.08 * sx);
    g.restore();
  });
}

function waterTexture() {
  const t = canvasTexture(128, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(190,230,255,0)'); gr.addColorStop(0.2, 'rgba(190,230,255,0.75)'); gr.addColorStop(0.5, 'rgba(230,248,255,0.95)'); gr.addColorStop(0.8, 'rgba(190,230,255,0.75)'); gr.addColorStop(1, 'rgba(190,230,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.5})`;
      const x = 12 + Math.random() * (w - 24);
      g.fillRect(x, Math.random() * h, 2 + Math.random() * 4, 20 + Math.random() * 60);
    }
  }, { repeat: true });
  return t;
}

export const AMBIENCES = {
  aube: { label: 'Aube dorée', desc: 'Lumière chaude et ciel lavande : la signature du jeu.',
    sky: [0x7f93f0, 0xc3b4f4, 0xffd6e4, 0xf6d2e8], sun: [-0.5, 0.45, -0.75], fog: 0xe2d0f2,
    hemi: [0xdcd8ff, 0x9a7aa8, 1.0], key: [0xfff0dc, 1.75], rim: [0xb7c7ff, 0.9], clouds: 0xfdf6ff, lantern: 0.9 },
  zenith: { label: 'Plein ciel', desc: 'Midi clair et bleu, contrastes nets, idéal pour la lisibilité.',
    sky: [0x4f9ff0, 0x9fd0f8, 0xeaf7ff, 0xdff0ff], sun: [-0.3, 0.8, -0.5], fog: 0xd6eafa,
    hemi: [0xe8f3ff, 0x8f9db4, 1.08], key: [0xfffaf0, 1.9], rim: [0xd4e6ff, 0.7], clouds: 0xffffff, lantern: 0.45 },
  crepuscule: { label: 'Crépuscule', desc: 'Soleil couchant ambré, lanternes allumées, ombres violettes.',
    sky: [0x45468f, 0xb27ab6, 0xffb27a, 0xe99aa6], sun: [-0.7, 0.12, -0.7], fog: 0xd9a6b6,
    hemi: [0xcab2ea, 0x765488, 0.88], key: [0xffc58c, 1.7], rim: [0x9aa6ff, 1.15], clouds: 0xffe2ea, lantern: 1.5 },
};

function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x7f93f0) }, uMid: { value: new THREE.Color(0xc3b4f4) },
      uHorizon: { value: new THREE.Color(0xffd6e4) }, uBottom: { value: new THREE.Color(0xf6d2e8) },
      uSun: { value: new THREE.Vector3(-0.5, 0.45, -0.75).normalize() }, uTime: sharedUniforms.uTime,
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHorizon, uBottom, uSun; varying vec3 vDir;
      void main(){
        float y = vDir.y;
        vec3 c = mix(uHorizon, uMid, smoothstep(0.02, 0.32, y));
        c = mix(c, uTop, smoothstep(0.3, 0.85, y));
        c = mix(c, uBottom, smoothstep(0.0, -0.25, y));
        float s = max(dot(normalize(vDir), uSun), 0.0);
        c += vec3(1.0, 0.92, 0.8) * (pow(s, 64.0) * 0.6 + pow(s, 6.0) * 0.18);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

export class Arena {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.anim = [];
    this.t = 0;
    this.palette = {
      grout: '#bba6a4', trim: '#f8efe2', trimDark: '#86708a', inlay: 'rgba(255,246,230,0.6)',
      stones: ['#e3d4c6', '#dacbc2', '#ddd0cf', '#e8dacb', '#d6c6c1', '#e0cfbd'], moss: '#a6c982', moss2: '#bcd69a',
    };
    this.buildSky();
    this.buildIsland();
    this.buildDecor();
    this.buildFar();
    this.buildClouds();
  }

  /** Variantes d'ambiance (même famille artistique, lumière différente). */
  setAmbience(name, stage) {
    const A = AMBIENCES[name] || AMBIENCES.aube;
    this.ambience = name;
    const u = this.sky.material.uniforms;
    u.uTop.value.setHex(A.sky[0]); u.uMid.value.setHex(A.sky[1]); u.uHorizon.value.setHex(A.sky[2]); u.uBottom.value.setHex(A.sky[3]);
    u.uSun.value.set(...A.sun).normalize();
    if (this.cloudMats) this.cloudMats.forEach((m) => m.color.setHex(A.clouds));
    if (this.lanternMat) this.lanternMat.emissiveIntensity = A.lantern;
    if (stage) {
      stage.scene.fog.color.setHex(A.fog);
      stage.hemi.color.setHex(A.hemi[0]); stage.hemi.groundColor.setHex(A.hemi[1]); stage.hemi.intensity = A.hemi[2];
      stage.key.color.setHex(A.key[0]); stage.key.intensity = A.key[1];
      stage.rim.color.setHex(A.rim[0]); stage.rim.intensity = A.rim[1];
    }
  }

  buildSky() {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMaterial());
    sky.renderOrder = -10;
    this.scene.add(sky);
    this.sky = sky;
  }

  buildIsland() {
    const { hw, hd, r } = ARENA;
    const depth = 0.55, bevel = 0.2;
    const geo = new THREE.ExtrudeGeometry(roundRectShape(hw, hd, r), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -(depth + bevel), 0);
    // UV du dessus en coordonnées monde
    const tex = floorTexture(hw + bevel, hd + bevel, r + bevel, this.palette);
    tex.repeat.set(1 / ((hw + bevel) * 2), 1 / ((hd + bevel) * 2));
    tex.offset.set(0.5, 0.5);
    const top = toon(0xffffff, { map: tex, rim: 0.15 });
    const side = toon(0xbfa6a8, { rim: 0.2 });
    const slab = new THREE.Mesh(geo, [top, side]);
    slab.receiveShadow = true;
    slab.add(new THREE.Mesh(geo, outlineMat(0x4a3656, 2.2)));
    this.group.add(slab);

    // Rebord herbu légèrement débordant
    const lipGeo = new THREE.ExtrudeGeometry(roundRectShape(hw + 0.32, hd + 0.32, r + 0.32), { depth: 0.18, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3, curveSegments: 24 });
    lipGeo.rotateX(-Math.PI / 2);
    lipGeo.translate(0, -1.02, 0);
    const lip = new THREE.Mesh(lipGeo, toon(0x86b866, { rim: 0.3 }));
    lip.add(new THREE.Mesh(lipGeo, outlineMat(0x3b5a3a, 2)));
    lip.receiveShadow = true;
    this.group.add(lip);

    // Masse rocheuse sous l'île (anneaux successifs bruités)
    const rings = 9, n = 72;
    const per = perimeterPoints(hw + 0.3, hd + 0.3, r + 0.3, n);
    const pos = [], col = [], idx = [];
    const cTop = new THREE.Color(0xb48f92), cMid = new THREE.Color(0x8d6f95), cBot = new THREE.Color(0x5d4d86);
    for (let k = 0; k <= rings; k++) {
      const t = k / rings;
      const s = 1 - Math.pow(t, 1.25) * 0.9;
      const y = -1.05 - t * 8.5;
      for (let i = 0; i < n; i++) {
        const p = per[i];
        const noise = k === 0 ? 0 : (Math.sin(i * 1.7 + k * 2.3) * 0.5 + Math.sin(i * 0.53 + k) * 0.6) * (0.25 + t * 0.4);
        const sc = s + noise * 0.06;
        pos.push(p.x * sc, y + (k ? Math.sin(i * 2.1 + k) * 0.25 : 0), p.z * sc);
        const c = t < 0.5 ? cTop.clone().lerp(cMid, t * 2) : cMid.clone().lerp(cBot, (t - 0.5) * 2);
        col.push(c.r, c.g, c.b);
      }
    }
    pos.push(0, -11.5, 0); col.push(cBot.r, cBot.g, cBot.b);
    for (let k = 0; k < rings; k++) for (let i = 0; i < n; i++) {
      const a = k * n + i, b = k * n + ((i + 1) % n), c = (k + 1) * n + i, d = (k + 1) * n + ((i + 1) % n);
      idx.push(a, c, b, b, c, d);
    }
    const tip = (rings + 1) * n;
    for (let i = 0; i < n; i++) idx.push(rings * n + i, tip, rings * n + ((i + 1) % n));
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    rg.setIndex(idx);
    rg.computeVertexNormals();
    const rockMat = toon(0xffffff, { rim: 0.35 });
    rockMat.vertexColors = true;
    const rock = new THREE.Mesh(rg, rockMat);
    rock.add(new THREE.Mesh(rg, outlineMat(0x3e2f55, 2)));
    this.group.add(rock);

    // Mousse qui pend sous le rebord et racines
    const drip = toon(0x7aab5c, { rim: 0.2 });
    const root = toon(0x7d5d6a);
    const om = outlineMat(0x3b5a3a, 1.6);
    perimeterPoints(hw + 0.38, hd + 0.38, r + 0.38, 54).forEach((p, i) => {
      const len = 0.25 + ((i * 7) % 5) * 0.09;
      const m = new THREE.Mesh(G.sphere(10), drip);
      m.position.set(p.x, -1.12 - len * 0.5, p.z);
      m.scale.set(0.16, len, 0.16);
      m.add(new THREE.Mesh(G.sphere(10), om));
      this.group.add(m);
      if (i % 9 === 4) {
        const out = Math.hypot(p.x, p.z) || 1;
        const nx = p.x / out, nz = p.z / out;
        const tube = new THREE.Mesh(G.taperTube([[p.x, -1.2, p.z], [p.x + nx * 0.3, -2.0, p.z + nz * 0.3], [p.x + nx * 0.1, -2.9, p.z + nz * 0.1], [p.x + nx * 0.4, -3.6, p.z + nz * 0.4]], 0.07, 0.015, 16, 6), root);
        this.group.add(tube);
      }
    });

    // Cascades sur les côtés
    this.waterTex = waterTexture();
    const waterMat = new THREE.MeshBasicMaterial({ map: this.waterTex, transparent: true, depthWrite: false, opacity: 0.9 });
    for (const [x, z, ry] of [[-(hw + 0.42), -1.4, Math.PI / 2], [hw + 0.42, 1.2, -Math.PI / 2], [-2.6, -(hd + 0.42), 0]]) {
      const geoW = new THREE.PlaneGeometry(0.9, 9, 1, 12);
      const p = geoW.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        const t = (4.5 - y) / 9;
        p.setZ(i, t * t * 1.8 + 0.05);
        p.setX(i, p.getX(i) * (1 + t * 0.9));
      }
      geoW.computeVertexNormals();
      const w = new THREE.Mesh(geoW, waterMat);
      w.position.set(x, -0.95 - 4.5, z);
      w.rotation.y = ry;
      w.renderOrder = 3;
      this.group.add(w);
      // Source : bouillons d'écume
      const foamMat = toon(0xf4fbff, { rim: 0.4 });
      for (let i = 0; i < 4; i++) {
        const f = new THREE.Mesh(G.sphere(10), foamMat);
        f.position.set(x + Math.cos(ry) * (i - 1.5) * 0.25, -1.0, z - Math.sin(ry) * (i - 1.5) * 0.25);
        f.scale.setScalar(0.18 + (i % 2) * 0.06);
        this.group.add(f);
        this.anim.push((t) => { f.scale.setScalar((0.18 + (i % 2) * 0.06) * (1 + Math.sin(t * 6 + i * 2) * 0.15)); });
      }
      this.falls = this.falls || [];
      this.falls.push({ x, z, ry });
    }
  }

  buildDecor() {
    const { hw, hd, r } = ARENA;
    // Bornes de pierre et lanternes de cristal aux angles (en dehors de la zone jouable)
    const stone = toon(0xe0d0c4, { rim: 0.3 }), om = outlineMat(0x4a3656, 2);
    const cryst = toon(0xffe3a8, { emissive: 0xffb860, emissiveIntensity: 0.9, rim: 1, flat: true });
    this.lanternMat = cryst;
    const corners = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
    this.lanterns = [];
    for (const [sx, sz] of corners) {
      const x = sx * (hw - r + (r + 0.2) * Math.SQRT1_2), z = sz * (hd - r + (r + 0.2) * Math.SQRT1_2);
      const back = sz < 0;
      const h = back ? 0.85 : 0.45;
      const post = new THREE.Mesh(G.roundBox(0.42, h, 0.42, 0.12, 2), stone);
      post.position.set(x, h / 2 - 0.02, z); post.castShadow = true;
      post.add(new THREE.Mesh(post.geometry, om));
      this.group.add(post);
      const c = new THREE.Mesh(G.crystal(6, 0.36, 0.11, 0.12), cryst);
      c.position.set(x, h + 0.2, z);
      this.group.add(c);
      this.lanterns.push(c);
      const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(64, 64, (g) => { const rr = g.createRadialGradient(32, 32, 0, 32, 32, 32); rr.addColorStop(0, 'rgba(255,220,150,0.9)'); rr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = rr; g.fillRect(0, 0, 64, 64); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
      glowS.scale.setScalar(1.3); glowS.position.copy(c.position);
      this.group.add(glowS);
      this.anim.push((t) => { c.rotation.y = t * 0.8 + sx; c.position.y = h + 0.22 + Math.sin(t * 1.6 + sx * 2) * 0.04; glowS.material.opacity = 0.75 + Math.sin(t * 3 + sz) * 0.15; });
    }
    // Herbe et fleurs le long du rebord (instanciées)
    const blade = new THREE.ConeGeometry(0.06, 0.32, 5);
    blade.translate(0, 0.16, 0);
    const grassMat = toon(0x95c66d, { rim: 0.3 });
    const per = perimeterPoints(hw + 0.3, hd + 0.3, r + 0.3, 220);
    const grass = new THREE.InstancedMesh(blade, grassMat, per.length * 3);
    const flowerGeo = new THREE.SphereGeometry(0.07, 8, 6);
    const flowerMat = toon(0xffffff, { rim: 0.3 });
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, 90);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let gi = 0, fi = 0;
    const fcols = [0xffb3cf, 0xfff0a8, 0xffffff, 0xc9b6ff, 0xffc79a];
    per.forEach((pt, i) => {
      for (let k = 0; k < 3; k++) {
        const jx = rand(-0.12, 0.12), jz = rand(-0.12, 0.12);
        p.set(pt.x + jx, -0.86, pt.z + jz);
        e.set(rand(-0.4, 0.4), rand(0, TAU), rand(-0.4, 0.4)); q.setFromEuler(e);
        const h = rand(0.6, 1.3); s.set(1, h, 1);
        m4.compose(p, q, s); grass.setMatrixAt(gi++, m4);
      }
      if (i % 3 === 0 && fi < 90) {
        p.set(pt.x + rand(-0.15, 0.15), -0.72 + rand(0, 0.1), pt.z + rand(-0.15, 0.15));
        q.identity(); s.setScalar(rand(0.8, 1.3));
        m4.compose(p, q, s); flowers.setMatrixAt(fi, m4);
        flowers.setColorAt(fi, new THREE.Color(fcols[fi % fcols.length]));
        fi++;
      }
    });
    flowers.count = fi;
    this.group.add(grass, flowers);

    // Arbres en fleurs sur des promontoires à l'arrière
    this.trees = [];
    for (const [x, z, sc] of [[-hw - 1.2, -hd - 0.6, 1.25], [hw + 1.5, -hd + 0.6, 1.0], [hw + 0.6, -hd - 1.6, 0.8]]) this.tree(x, z, sc);
    // Rochers et buissons à l'avant (bas, pour ne rien masquer)
    for (const [x, z, s2] of [[-hw - 0.6, hd + 0.3, 0.5], [hw + 0.5, hd - 0.2, 0.42], [1.5, hd + 0.8, 0.35]]) this.bush(x, z, s2);
  }

  tree(x, z, sc) {
    const g = new THREE.Group();
    g.position.set(x, -1.1, z); g.scale.setScalar(sc);
    const rockM = toon(0xb08e95, { rim: 0.3 }), grassM = toon(0x8cbf68, { rim: 0.3 }), bark = toon(0x7a5867), leaf = toon(0xffb3cc, { rim: 0.55 }), leaf2 = toon(0xff94b8, { rim: 0.5 });
    const om = outlineMat(0x4a3656, 2), omL = outlineMat(0x9a4a78, 2);
    const base = new THREE.Mesh(G.lathe([[0.01, -3.2], [0.4, -2.4], [0.9, -1.2], [1.1, -0.2], [1.05, 0.15], [0.01, 0.2]], 18, 4, 'promo'), rockM);
    base.add(new THREE.Mesh(base.geometry, om)); g.add(base);
    const cap = new THREE.Mesh(G.cyl(1.12, 1.08, 0.18, 22), grassM); cap.position.y = 0.2; cap.add(new THREE.Mesh(cap.geometry, outlineMat(0x3b5a3a, 2))); g.add(cap);
    const trunk = new THREE.Mesh(G.taperTube([[0, 0.2, 0], [0.12, 1.0, 0.05], [-0.1, 1.8, -0.05], [0.15, 2.5, 0]], 0.2, 0.08, 16, 8), bark);
    trunk.add(new THREE.Mesh(trunk.geometry, om)); trunk.castShadow = true; g.add(trunk);
    const crown = new THREE.Group(); crown.position.y = 2.6; g.add(crown);
    const blobs = [[0, 0.2, 0, 1.0], [0.75, -0.1, 0.2, 0.7], [-0.7, -0.05, 0.1, 0.75], [0.2, 0.55, -0.3, 0.7], [-0.3, -0.35, 0.5, 0.6], [0.4, -0.4, -0.5, 0.55]];
    blobs.forEach(([bx, by, bz, br], i) => {
      const m = new THREE.Mesh(G.sphere(18), i % 2 ? leaf2 : leaf);
      m.position.set(bx, by, bz); m.scale.setScalar(br);
      m.add(new THREE.Mesh(G.sphere(18), omL)); m.castShadow = true;
      crown.add(m);
    });
    this.group.add(g);
    this.trees.push({ crown, x, z, sc });
    this.anim.push((t) => { crown.rotation.z = Math.sin(t * 0.9 + x) * 0.03; crown.rotation.x = Math.sin(t * 0.7 + z) * 0.02; });
  }

  bush(x, z, s) {
    const m = toon(0x8fc46b, { rim: 0.4 }), om = outlineMat(0x3b5a3a, 1.8);
    const g = new THREE.Group(); g.position.set(x, -0.95, z);
    for (const [bx, by, bz, br] of [[0, 0, 0, 1], [0.6, -0.1, 0.1, 0.7], [-0.55, -0.12, 0.05, 0.75]]) {
      const b = new THREE.Mesh(G.sphere(14), m);
      b.position.set(bx * s, by * s, bz * s); b.scale.setScalar(br * s);
      b.add(new THREE.Mesh(G.sphere(14), om)); g.add(b);
    }
    this.group.add(g);
  }

  buildFar() {
    // Îles lointaines (silhouettes douces dans la brume)
    const rockM = toon(0xbaa0c8, { rim: 0.2 }), topM = toon(0xa9c99a, { rim: 0.2 }), treeM = toon(0xf6bfd6, { rim: 0.3 });
    this.far = [];
    const islands = [[-34, -6, -48, 2.2], [30, -10, -60, 3], [-12, -16, -80, 3.4], [44, 2, -34, 1.4], [-52, 4, -30, 1.6], [14, 8, -95, 2.6]];
    for (const [x, y, z, s] of islands) {
      const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s);
      const r = new THREE.Mesh(G.lathe([[0.01, -3], [0.6, -2], [1.4, -0.8], [1.6, 0], [0.01, 0.1]], 14, 3, 'far'), rockM); g.add(r);
      const tp = new THREE.Mesh(G.cyl(1.62, 1.55, 0.2, 18), topM); tp.position.y = 0.05; g.add(tp);
      const t1 = new THREE.Mesh(G.sphere(12), treeM); t1.position.set(0.4, 0.8, 0); t1.scale.setScalar(0.55); g.add(t1);
      const t2 = new THREE.Mesh(G.sphere(12), treeM); t2.position.set(-0.5, 0.6, 0.3); t2.scale.setScalar(0.4); g.add(t2);
      this.scene.add(g);
      this.far.push({ g, y, ph: rand(0, TAU) });
    }
  }

  buildClouds() {
    // Mer de nuages (boules toon instanciées) + nuages qui dérivent
    const geo = new THREE.SphereGeometry(1, 16, 12);
    const mat = toon(0xfdf6ff, { rim: 0.45 });
    mat.fog = true;
    const count = 140;
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU), d = rand(12, 90);
      p.set(Math.cos(a) * d, rand(-22, -16), Math.sin(a) * d - 10);
      const sc = rand(4, 9);
      s.set(sc * rand(1.2, 1.8), sc * rand(0.5, 0.8), sc);
      m4.compose(p, q, s); inst.setMatrixAt(i, m4);
      const tint = new THREE.Color(0xffffff).lerp(new THREE.Color(0xe7d6ff), rand(0, 0.6));
      inst.setColorAt(i, tint);
    }
    this.scene.add(inst);
    this.cloudSea = inst;
    // Nuages volumineux en suspension
    this.drift = [];
    const cm = toon(0xffffff, { rim: 0.5 });
    this.cloudMats = [mat, cm];
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group();
      const n = 5 + (i % 3);
      for (let k = 0; k < n; k++) {
        const b = new THREE.Mesh(geo, cm);
        b.position.set((k - n / 2) * 1.1 + rand(-0.3, 0.3), rand(-0.2, 0.6) + (k % 2) * 0.4, rand(-0.4, 0.4));
        b.scale.setScalar(rand(0.9, 1.6) * (1 - Math.abs(k - n / 2) / n));
        g.add(b);
      }
      const z = -14 - rand(0, 40);
      g.position.set(rand(-50, 50), rand(-6, 10), z);
      g.scale.setScalar(rand(1.2, 2.4));
      this.scene.add(g);
      this.drift.push({ g, v: rand(0.3, 0.8) });
    }
  }

  update(dt, vfx) {
    this.t += dt;
    const t = this.t;
    for (const f of this.anim) f(t);
    if (this.waterTex) this.waterTex.offset.y += dt * 1.4;
    for (const fi of this.far) fi.g.position.y = fi.y + Math.sin(t * 0.3 + fi.ph) * 0.6;
    for (const d of this.drift) {
      d.g.position.x += d.v * dt;
      if (d.g.position.x > 60) d.g.position.x = -60;
    }
    // Particules d'ambiance : pétales, poussières de lumière, embruns des cascades
    if (vfx) {
      if (Math.random() < dt * 2.2) {
        vfx.norm.spawn({ x: rand(-14, 4), y: rand(2, 6), z: rand(-8, 6), vx: rand(0.6, 1.3), vy: -rand(0.1, 0.35), vz: rand(-0.2, 0.3), life: 7, size: 0.16, color: Math.random() < 0.5 ? 0xffb3cf : 0xffd6e6, frame: 6, drag: 0, spin: rand(-2, 2), fadeIn: 0.6, alpha: 0.9 });
      }
      if (Math.random() < dt * 3) {
        vfx.add.spawn({ x: rand(-9, 9), y: rand(0.2, 3), z: rand(-6, 6), vy: rand(0.05, 0.2), vx: rand(-0.1, 0.1), life: 4, size: 0.12, color: Math.random() < 0.5 ? 0xfff2c4 : 0xd8e6ff, frame: 0, drag: 0, fadeIn: 1, alpha: 0.7 });
      }
      if (this.falls) for (const f of this.falls) {
        if (Math.random() < dt * 6) vfx.norm.spawn({ x: f.x + rand(-0.4, 0.4), y: -1.0, z: f.z + rand(-0.4, 0.4), vx: Math.sin(-f.ry) * rand(0.2, 0.6), vy: rand(0.1, 0.5), vz: Math.cos(f.ry) * 0, life: 1.2, size: 0.35, size1: 0.7, color: 0xf4fbff, frame: 7, drag: 1, alpha: 0.45 });
      }
    }
  }
}
