// Shared 3D world: renderer, evening sky, steppe, mountains and yurts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const COLORS = { madder: 0x7d1430, saffron: 0xffc12e, grass: 0xc9973a, far: 0x9c4a52 };
export const mat = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const r = new THREE.Mesh(g, m);
  r.position.set(x, y, z);
  r.castShadow = shadow;
  return r;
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
  for (const [t, col] of [[0, '#4c0b22'], [.22, '#7d1430'], [.36, '#b8323a'], [.43, '#e9704a'], [.475, '#fbb35c'], [.5, '#ffe0a0'], [1, '#ffe0a0']] as const) g.addColorStop(t, col);
  x.fillStyle = g; x.fillRect(0, 0, 4, 512);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.SphereGeometry(420, 24, 24), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }));
}
function ridge(z: number, h: number, color: number, seed: number, width = 760) {
  const s = new THREE.Shape(), n = 46;
  s.moveTo(-width / 2, -12);
  for (let i = 0; i <= n; i++) {
    const u = i * .9 + seed, y = h * (.45 + .3 * Math.sin(u * .7) + .2 * Math.sin(u * 1.9 + seed) + (i % 2 ? .16 : 0));
    s.lineTo(-width / 2 + width * i / n, Math.max(2, y));
  }
  s.lineTo(width / 2, -12);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color, fog: false }));
  m.position.z = z;
  return m;
}
export function yurt(scale = 1) {
  const g = new THREE.Group(), felt = mat(0xf6ead6), band = mat(0xb3202c), wood = mat(0x8a3a1d);
  g.add(mesh(new THREE.CylinderGeometry(2.5, 2.6, 1.9, 24), felt, 0, .95));
  g.add(mesh(new THREE.CylinderGeometry(2.63, 2.66, .34, 24), band, 0, 1.55));
  g.add(mesh(new THREE.CylinderGeometry(.55, 2.62, 1.35, 24), felt, 0, 2.55));
  g.add(mesh(new THREE.TorusGeometry(.5, .09, 6, 20).rotateX(Math.PI / 2), wood, 0, 3.24));
  g.add(mesh(new THREE.BoxGeometry(1, 1.55, .14), wood, 0, .8, 2.56));
  g.scale.setScalar(scale);
  return g;
}

export type Stage = ReturnType<typeof createStage>;
export function createStage(canvas: HTMLCanvasElement, o: { fov?: number; lift?: boolean } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(o.fov ?? 45, 1, .1, 900);
  scene.fog = new THREE.Fog(0xf6b877, 45, 230);
  const back = new THREE.Group(); // follows the camera, so it never runs out
  const sun = new THREE.Mesh(new THREE.CircleGeometry(20, 48), new THREE.MeshBasicMaterial({ color: 0xfff1c4, fog: false }));
  sun.position.set(70, 34, -360);
  back.add(sky(), sun, ridge(-340, 74, 0xd9705a, 2), ridge(-300, 48, 0xb04a4d, 7), ridge(-250, 25, 0x8a2f41, 4));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), mat(COLORS.grass, { roughness: 1 }));
  ground.receiveShadow = true;
  back.add(ground);
  scene.add(back, new THREE.HemisphereLight(0xffe2c4, 0x8a4a30, 1.9));
  const key = new THREE.DirectionalLight(0xffd9a0, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.bias = -.0006;
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 22, bottom: -16, near: 1, far: 90 });
  scene.add(key, key.target);

  // Grass tufts wrap around the camera along x.
  const tufts = new THREE.InstancedMesh(tuft(), mat(0xffffff, { roughness: 1 }), 1900);
  const seeds = Array.from({ length: tufts.count }, () => [Math.random() * 150, -75 + Math.random() * 100, .5 + Math.random() * .9, Math.random() * .5 - .25]);
  const tint = [0xe0b04c, 0xb98330, 0xd79a3a, 0xa86a2a].map(c => new THREE.Color(c));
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
      if (level === 3) detail = .7;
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
    once(f: typeof tick) { tick = f; frame(last + 16) },
    pause() { cancelAnimationFrame(raf); raf = 0 },
    resume() { if (!raf) raf = requestAnimationFrame(loop) },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse(o => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of m.material ? [m.material].flat() : []) { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose() }
      });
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
  x.fillStyle = '#fff'; x.font = '800 150px "Geologica Variable",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 138);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false }));
  s.scale.setScalar(size);
  return s;
}
