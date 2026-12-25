// Shared 3D world: renderer, morning sky, steppe, mountains and yurts.
import * as THREE from 'three';
import { TEX } from '../tex';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const COLORS = { madder: 0x00707f, saffron: 0xffd23e, grass: 0x8dbb4e, far: 0x5fa6b8 };
export const mat = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const r = new THREE.Mesh(g, m);
  r.position.set(x, y, z);
  r.castShadow = shadow;
  return r;
}
// ---------- Textures ----------
export type Tile = 'bone' | 'brick' | 'cloth' | 'cloud' | 'felt' | 'grass' | 'hair' | 'hide' | 'leaf' | 'leather' | 'metal' | 'moon' | 'orna' | 'paper' | 'plume' | 'quill' | 'scales' | 'soil' | 'stone' | 'water' | 'wood';
const photos = new Map<string, HTMLImageElement>();
type Held = { tex: { value: THREE.Texture }; on: { value: number }; ready: ((t: THREE.Texture) => void)[] };
/** Every stage has its own copies, so that closing a game frees them. */
type Pool = { held: Map<string, Held>; redraw: () => void; plain: boolean };
let pool: Pool = { held: new Map(), redraw: () => {}, plain: false };
export function tile(kind: Tile, color = false) {
  const key = kind + color, mine = pool, had = mine.held.get(key);
  if (had) return had;
  const t = new THREE.Texture(), h: Held = { tex: { value: t }, on: { value: 0 }, ready: [] };
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = kind === 'grass' || kind === 'soil' ? 4 : 1; if (color) t.colorSpace = THREE.SRGBColorSpace;
  mine.held.set(key, h);
  let img = photos.get(kind);
  if (!img) { img = new Image(); img.src = TEX[kind]; photos.set(kind, img) }
  const go = () => { t.image = img; t.needsUpdate = true; h.on.value = mine.plain ? 0 : 1; h.ready.forEach(f => f(t)); mine.redraw() };
  if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  return h;
}
type Look = THREE.MeshStandardMaterialParameters & {
  /** Depth of the relief, 1 by default. */ bump?: number;
  /** Turns the pattern by a quarter: 1. */ turn?: 0 | 1;
  /** The pattern stays in place while the mesh follows the camera. */ world?: boolean;
  /** Colour of a Kazakh ornament laid over the surface, and its size. */ orna?: THREE.ColorRepresentation; ornaSize?: number;
};
/** A textured material. The pattern is projected from three sides, so any shape can wear it; `size` is the width of one tile. */
export function stuff(kind: Tile, color: THREE.ColorRepresentation, size = 1, look: Look = {}) {
  const { bump = 1, turn = 0, world, orna, ornaSize = 1, ...o } = look, m = mat(color, o), a = tile(kind), b = orna === undefined ? null : tile('orna');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { skin: a.tex, skinOn: a.on, skinK: { value: 1 / size }, skinB: { value: bump }, skinT: { value: turn } }, b && { orna: b.tex, ornaOn: b.on, ornaC: { value: new THREE.Color(orna) }, ornaK: { value: 1 / ornaSize } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkinP, vSkinN;').replace('#include <begin_vertex>', `#include <begin_vertex>
      ${world ? 'vSkinP = (modelMatrix * vec4(position, 1.)).xyz;' : 'vSkinP = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));'} vSkinN = normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSkinP, vSkinN; uniform sampler2D skin; uniform float skinOn, skinK, skinB, skinT; ${b ? 'uniform sampler2D orna; uniform float ornaOn, ornaK; uniform vec3 ornaC;' : ''} float skinH;
      // Reads only the sides that are really seen, so most points cost one look at the picture.
      vec4 wrap3(sampler2D t, vec3 p, vec3 w, float turn) {
        vec2 a = p.zy, b = p.xz, c = p.xy; if (turn > .5) { a = a.yx; b = b.yx; c = c.yx; }
        vec3 dx = dFdx(p), dy = dFdy(p); vec4 o = vec4(0.);
        vec2 ax = dx.zy, ay = dy.zy, bx = dx.xz, by = dy.xz, cx = dx.xy, cy = dy.xy; if (turn > .5) { ax = ax.yx; ay = ay.yx; bx = bx.yx; by = by.yx; cx = cx.yx; cy = cy.yx; }
        if (w.x > 0.) o += textureGrad(t, a, ax, ay) * w.x; if (w.y > 0.) o += textureGrad(t, b, bx, by) * w.y; if (w.z > 0.) o += textureGrad(t, c, cx, cy) * w.z; return o; }`)
      .replace('#include <map_fragment>', `skinH = 0.; if (skinOn > .5) {
      ${world ? 'skinH = mix(texture2D(skin, vSkinP.xz * skinK).g, texture2D(skin, vSkinP.zx * skinK * .17).g, .45);' : `vec3 skinW = pow(abs(normalize(vSkinN)), vec3(6.)); skinW = max(skinW / max(skinW.x, max(skinW.y, skinW.z)) - .12, 0.); skinW /= skinW.x + skinW.y + skinW.z;
      skinH = wrap3(skin, vSkinP * skinK, skinW, skinT).g;`}
      diffuseColor.rgb *= skinH * 1.32;
      ${b ? 'float ornaA = wrap3(orna, vSkinP * ornaK, skinW, 0.).a * ornaOn; diffuseColor.rgb = mix(diffuseColor.rgb, ornaC * skinH * 1.25, ornaA); skinH += ornaA * .35;' : ''} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (skinOn > .5) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
        normal = normalize(abs(det) * normal - .05 * skinB * sign(det) * (dFdx(skinH) * r1 + dFdy(skinH) * r2)); }`);
  };
  m.customProgramCacheKey = () => 'stuff' + !!world + !!b;
  return m;
}
/** Colours the corners of a shape by their place: darker back, paler belly, black muzzle… */
export function shadeBy(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => THREE.ColorRepresentation | THREE.Color) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) k.set(f(p.getX(i), p.getY(i), p.getZ(i))).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Smooth body part: ellipses [x, y, radius in plane, radius along z] joined along a path. */
export function loft(points: [number, number, number, number][], radial = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], 0)));
  const steps = points.length * 4, pos: number[] = [], idx: number[] = [], n = points.length - 1;
  const at = (k: number, t: number) => { const f = t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, s = u * u * (3 - 2 * u); return points[i][k] * (1 - s) + points[i + 1][k] * s };
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = curve.getPoint(t), d = curve.getTangent(t), a = at(2, t), b = at(3, t);
    for (let j = 0; j < radial; j++) {
      const w = j / radial * Math.PI * 2, c = Math.cos(w) * a;
      pos.push(p.x - d.y * c, p.y + d.x * c, Math.sin(w) * b);
      if (i < steps) { const A = i * radial + j, B = i * radial + (j + 1) % radial; idx.push(A, B, A + radial, B, B + radial, A + radial) }
    }
  }
  for (const [ring, flip] of [[0, true], [steps, false]] as const) {
    const p = curve.getPoint(ring / steps), c = pos.length / 3;
    pos.push(p.x, p.y, 0);
    for (let j = 0; j < radial; j++) { const A = ring * radial + j, B = ring * radial + (j + 1) % radial; idx.push(c, ...(flip ? [B, A] : [A, B])) }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function tuft() {
  return mergeGeometries([[0, .62, 0], [.32, .5, 1], [-.36, .52, 2.2], [.5, .36, 3.6], [-.55, .38, 4.9], [.2, .56, 5.6]].map(([lean, h, turn]) => new THREE.ConeGeometry(.03, h, 3).translate(0, h / 2, 0).rotateZ(lean).rotateY(turn)));
}
function sky() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 512;
  const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 512);
  // Horizon sits at the middle of the sphere.
  for (const [t, col] of [[0, '#1d8fc4'], [.24, '#4fb8de'], [.38, '#8fd8ea'], [.46, '#cdf0f2'], [.5, '#fdf8e2'], [1, '#fdf8e2']] as const) g.addColorStop(t, col);
  x.fillStyle = g; x.fillRect(0, 0, 4, 512);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.SphereGeometry(420, 24, 24), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }));
}
/** A mountain chain painted with light and shade, haze at the foot and snow on the high tops. */
function ridge(z: number, h: number, color: number, seed: number, width = 760) {
  const W = 1536, H = 192, c = document.createElement('canvas'), x = c.getContext('2d')!, n = 46, base = new THREE.Color(color), css = (k: number, to: number) => '#' + base.clone().lerp(new THREE.Color(to), k).getHexString();
  c.width = W; c.height = H;
  const top = h * 1.12, Y = (v: number) => H - (v + 12) / (top + 12) * H, at = Array.from({ length: n + 1 }, (_, i) => { const u = i * .9 + seed; return Math.max(2, h * (.45 + .3 * Math.sin(u * .7) + .2 * Math.sin(u * 1.9 + seed) + (i % 2 ? .16 : 0))) });
  x.beginPath(); x.moveTo(0, H); at.forEach((v, i) => x.lineTo(W * i / n, Y(v))); x.lineTo(W, H); x.closePath(); x.save(); x.clip();
  x.fillStyle = css(0, 0); x.fillRect(0, 0, W, H);
  let r = seed * 97 + 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  // Each top throws ribs down the slope: lit on the right, in shade on the left.
  for (let i = 0; i <= n; i++) for (let k = 0; k < 7; k++) {
    const a = W * i / n + (rnd() - .5) * 30, b = Y(at[i]) + k * 9 * rnd(), l = (20 + rnd() * 60) * (h / 40 + .5), w = 8 + rnd() * 26;
    x.globalAlpha = .28; x.fillStyle = css(.5, 0xffffff); x.beginPath(); x.moveTo(a, b); x.lineTo(a + w, b + l); x.lineTo(a + w * .2, b + l * .8); x.fill();
    x.fillStyle = css(.45, 0x0b3340); x.beginPath(); x.moveTo(a, b); x.lineTo(a - w, b + l); x.lineTo(a - w * .1, b + l * .7); x.fill();
  }
  if (h > 40) { x.globalAlpha = .92; x.fillStyle = '#f6fcff'; const line = Y(h * .72); for (let i = 0; i <= n; i++) if (Y(at[i]) < line) { const a = W * i / n, b = Y(at[i]), q = W / n; x.beginPath(); x.moveTo(a, b - 3); const d = line - b; for (const [u, v] of [[1, 1], [.55, .75], [.25, 1.25], [-.1, .7], [-.45, 1.2], [-.75, .8], [-1, 1]]) x.lineTo(a + u * q * Math.min(1, d / 26), b + v * d); x.fill() } }
  const haze = x.createLinearGradient(0, H * .35, 0, H); haze.addColorStop(0, '#e6f6f000'); haze.addColorStop(1, '#e6f6f0c8'); x.globalAlpha = 1; x.fillStyle = haze; x.fillRect(0, 0, W, H); x.restore();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, top + 12).translate(0, (top - 12) / 2, 0), new THREE.MeshBasicMaterial({ map, fog: false, alphaTest: .5 }));
  m.position.z = z;
  return m;
}
function clouds() {
  const m = new THREE.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false, side: THREE.BackSide, visible: false }), h = tile('cloud', true), use = (t: THREE.Texture) => { t.repeat.set(2, 1); m.map = t; m.visible = true; m.needsUpdate = true };
  h.on.value ? use(h.tex.value) : h.ready.push(use);
  const o = new THREE.Mesh(new THREE.CylinderGeometry(395, 400, 190, 48, 1, true).translate(0, 122, 0), m); o.renderOrder = -1;
  return o;
}
export function yurt(scale = 1) {
  const g = new THREE.Group(), felt = stuff('felt', 0xfff6e2, .9, { bump: 1.6 }), band = stuff('felt', 0xb3202c, .8, { orna: 0xffd98a, ornaSize: .74 }), wood = stuff('wood', 0xa8481f, .7), rope = stuff('hair', 0xd9b98a, .5, { turn: 1 });
  g.add(mesh(new THREE.CylinderGeometry(2.5, 2.6, 1.9, 32), felt, 0, .95));
  g.add(mesh(new THREE.CylinderGeometry(2.6, 2.66, .7, 32), band, 0, 1.55));
  g.add(mesh(new THREE.LatheGeometry([[2.66, 0], [2.5, .2], [1.75, .72], [1, 1.12], [.55, 1.32]].map(([x, y]) => new THREE.Vector2(x, y)), 32), felt, 0, 1.88));
  g.add(mesh(new THREE.TorusGeometry(2.66, .05, 6, 40).rotateX(Math.PI / 2), rope, 0, 1.2), mesh(new THREE.TorusGeometry(2.66, .05, 6, 40).rotateX(Math.PI / 2), rope, 0, 1.92), mesh(new THREE.TorusGeometry(2.6, .05, 6, 40).rotateX(Math.PI / 2), rope, 0, .35));
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, r = mesh(new THREE.BoxGeometry(.09, .03, 2.2), i % 3 ? rope : band, Math.sin(a) * 1.62, 2.58, Math.cos(a) * 1.62); r.rotation.set(.58, a, 0, 'YXZ'); g.add(r) }
  g.add(mesh(new THREE.TorusGeometry(.52, .09, 8, 24).rotateX(Math.PI / 2), wood, 0, 3.24));
  for (const a of [0, 1, 2]) { const b = mesh(new THREE.TorusGeometry(.5, .035, 6, 16, Math.PI), wood, 0, 3.22); b.rotation.y = a * Math.PI / 3; b.scale.y = .5; g.add(b) }
  g.add(mesh(new THREE.BoxGeometry(1.1, 1.62, .16), wood, 0, .82, 2.56), mesh(new THREE.BoxGeometry(.8, 1.36, .2), stuff('wood', 0xd98a3d, .8, { orna: 0x8f1f2b, ornaSize: .72 }), 0, .78, 2.57));
  g.scale.setScalar(scale);
  return g;
}

export type Stage = ReturnType<typeof createStage>;
export function createStage(canvas: HTMLCanvasElement, o: { fov?: number; lift?: boolean } = {}) {
  const mine: Pool = pool = { held: new Map(), redraw: () => {}, plain: false };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(o.fov ?? 45, 1, .1, 900);
  scene.fog = new THREE.Fog(0xd6efe4, 55, 250);
  const back = new THREE.Group(); // follows the camera, so it never runs out
  const sun = new THREE.Mesh(new THREE.CircleGeometry(20, 48), new THREE.MeshBasicMaterial({ color: 0xfff6d0, fog: false }));
  sun.position.set(70, 34, -360);
  back.add(sky(), sun, clouds(), ridge(-340, 74, 0x9fd0dd, 2), ridge(-300, 48, 0x66aebb, 7), ridge(-250, 25, 0x4c9a72, 4));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), stuff('grass', COLORS.grass, 3.4, { roughness: 1, world: true, bump: 2 }));
  ground.receiveShadow = true;
  back.add(ground);
  scene.add(back, new THREE.HemisphereLight(0xf4fbff, 0x7f9a58, 2));
  const key = new THREE.DirectionalLight(0xfff0d0, 2.7);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.bias = -.0006;
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 22, bottom: -16, near: 1, far: 90 });
  scene.add(key, key.target);

  // Grass tufts wrap around the camera along x.
  const tufts = new THREE.InstancedMesh(tuft(), mat(0xffffff, { roughness: 1 }), 1900);
  const seeds = Array.from({ length: tufts.count }, () => [Math.random() * 150, -75 + Math.random() * 100, .5 + Math.random() * .9, Math.random() * .5 - .25]);
  const tint = [0x6fa53a, 0x87b846, 0xa8cc58, 0x5b9440].map(c => new THREE.Color(c));
  seeds.forEach((_, i) => tufts.setColorAt(i, tint[i % 4]));
  tufts.frustumCulled = false;
  scene.add(tufts);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let clear: (x: number, z: number) => boolean = () => false;
  const placeGrass = (cx: number) => {
    seeds.forEach(([x, z, s, r], i) => {
      const X = cx - 75 + ((x - cx) % 150 + 150) % 150;
      const k = clear(X, z) ? 0 : s;
      m4.compose(new THREE.Vector3(X, 0, z), q.setFromEuler(e.set(r, 0, r)), new THREE.Vector3(k, k, k));
      tufts.setMatrixAt(i, m4);
    });
    tufts.instanceMatrix.needsUpdate = true;
  };

  // Weak computers get a simpler picture instead of a stuttering one.
  let detail = Math.min(devicePixelRatio, 2), slow = 0, seen = 0, level = 0;
  const lighten = (gap: number) => {
    if (gap > 400 || level > 3) return; // the tab was hidden
    seen++; if (gap > 34) slow++;
    if (seen < 24) return;
    if (slow > 12) {
      level++;
      if (level === 1) detail = Math.min(detail, 1);
      if (level === 2) { key.castShadow = false; tufts.count = 500 }
      if (level === 3) { detail = .7; mine.plain = true; for (const [k, h] of mine.held) if (!k.endsWith('true')) h.on.value = 0 }
      if (level > 3) { tufts.visible = false; detail = .5 }
      size();
    }
    seen = slow = 0;
  };
  let raf = 0, last = 0, time = 0, grassAt = NaN;
  let tick: (dt: number, t: number) => void = () => {};
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(detail);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Games keep their action above the answer buttons.
    if (o.lift) camera.setViewOffset(w, h, 0, h * (w < 700 ? .12 : .1), w, h);
    camera.updateProjectionMatrix();
  };
  const frame = (now: number) => {
    if (raf && last) lighten(now - last);
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now; time += dt;
    tick(dt, time);
    const cx = camera.position.x;
    back.position.x = cx;
    key.target.position.set(cx, 0, 0);
    key.position.set(cx + 16, 26, 14);
    if (Math.abs(cx - grassAt) > 4 || Number.isNaN(grassAt)) placeGrass(grassAt = cx);
    renderer.render(scene, camera);
  };
  const loop = (now: number) => { raf = requestAnimationFrame(loop); frame(now) };
  const ro = new ResizeObserver(() => { size(); if (!raf) frame(last) });
  ro.observe(canvas);
  size();
  return {
    renderer, scene, camera, back, ground, still,
    clearGrass(f: typeof clear) { clear = f; grassAt = NaN },
    start(f: typeof tick) { tick = f; if (!raf) raf = requestAnimationFrame(loop) },
    /** One picture instead of a running loop, for people who prefer reduced motion. */
    once(f: typeof tick) { tick = f; frame(last + 16); mine.redraw = () => { if (!raf) frame(last + 1) } },
    pause() { cancelAnimationFrame(raf); raf = 0 },
    resume() { if (!raf) raf = requestAnimationFrame(loop) },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse(o => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of m.material ? [m.material].flat() : []) { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose() }
      });
      for (const h of mine.held.values()) h.tex.value.dispose();
      mine.redraw = () => {};
      renderer.dispose();
    },
  };
}
/** Letter sign used on targets. */
export function sign(text: string, color: string, size = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = color; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill();
  x.lineWidth = 12; x.strokeStyle = '#fff'; x.stroke();
  x.fillStyle = '#fff'; x.font = '800 150px "Rubik Variable",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 138);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false }));
  s.scale.setScalar(size);
  return s;
}
