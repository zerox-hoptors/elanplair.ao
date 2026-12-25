import * as THREE from 'three';
import { loft, mat, mesh, shadeBy, stuff, tile } from './stage';

/** A galloping horse with a rider. Faces +x, stands on y = 0. `chapan` is the rider's robe. */
export function createHorse(o: { coat: number; mane: number; chapan: number; rider?: boolean }) {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const base = new THREE.Color(o.coat), night = new THREE.Color(o.mane), light = base.clone().lerp(new THREE.Color(0xfff0d8), .42), mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, Math.min(1, Math.max(0, k)));
  const coat = stuff('hide', 0xffffff, .85, { roughness: .52, vertexColors: true, turn: 1, bump: .7 }), dark = stuff('hair', new THREE.Color(o.mane).multiplyScalar(1.25), .42, { roughness: .75, bump: .5 }), tailHair = stuff('hair', new THREE.Color(o.mane).multiplyScalar(1.25), .42, { roughness: .75, turn: 1, bump: .5 });
  const cloth = stuff('cloth', o.chapan, .34, { orna: 0xffd564, ornaSize: .3, bump: .6 }), gold = mat(0xffc12e, { metalness: .55, roughness: .3 }), fur = stuff('hair', 0x7a4a30, .3, { bump: .7 }), skin = mat(0xd79a72), hoof = stuff('bone', 0x3a261c, .3, { roughness: .5 }), belt = stuff('leather', 0x6b3518, .3);
  // Darker along the back, paler under the belly, dark legs, a pale muzzle.
  const tone = (from: number, to: number) => (_: number, y: number) => { const k = (y - from) / (to - from); return k < .45 ? mix(light, base, k / .45) : mix(base, mix(base, night, .55), (k - .55) / .45) };
  const sock = (_: number, y: number) => mix(night, base, (y + .62) / .4), white = o.coat === 0x8a4522 || o.coat === 0x6e6a70;
  const shin = white ? (_: number, y: number) => y < -.3 ? new THREE.Color(0xf4ece0) : night : () => night, legs2 = stuff('hide', 0xffffff, .5, { roughness: .6, vertexColors: true });
  body.add(mesh(shadeBy(loft([[-1.0, 1.42, .05, .05], [-.95, 1.42, .2, .16], [-.72, 1.42, .36, .29], [-.35, 1.37, .35, .31], [.1, 1.33, .36, .32], [.5, 1.38, .4, .29], [.78, 1.42, .33, .22], [.93, 1.44, .14, .1]], 24), tone(.98, 1.8)), coat));

  const neck = new THREE.Group();
  neck.position.set(.62, 1.5, 0);
  body.add(neck);
  neck.add(mesh(shadeBy(loft([[-.12, -.1, .32, .18], [.12, .16, .27, .15], [.36, .46, .19, .11], [.54, .74, .15, .095], [.6, .84, .1, .08]], 18), (x, y) => mix(mix(base, light, .35), mix(base, night, .4), (y - x) * 1.6 + .25)), coat));
  const head = new THREE.Group();
  head.position.set(.55, .78, 0);
  neck.add(head);
  head.add(mesh(shadeBy(loft([[-.1, .06, .07, .06], [0, .02, .16, .11], [.2, -.1, .15, .1], [.42, -.27, .095, .07], [.55, -.37, .09, .07], [.61, -.42, .045, .04]], 20), (x, y, z) => x > .47 ? mix(base, new THREE.Color(0x2a1a18), (x - .44) * 7) : white && Math.abs(z) < .045 && y > -.1 - x * .55 ? 0xfff6e8 : mix(base, night, .15)), coat));
  // Forelock between the ears
  for (const z of [-.03, 0, .035]) { const f = mesh(new THREE.ConeGeometry(.045, .3, 6).translate(0, -.15, 0), dark, .02, .2, z); f.rotation.set(z * 5, 0, .75); head.add(f) }
  for (const s of [1, -1]) {
    const ear = mesh(shadeBy(new THREE.ConeGeometry(.045, .2, 10), (_, y) => mix(base, night, y * 6 + .3)), coat, -.05, .23, .065 * s);
    ear.rotation.set(.2 * s, 0, .15);
    head.add(ear, mesh(new THREE.SphereGeometry(.032, 12, 10), mat(0x120a08, { roughness: .08 }), .15, .01, .096 * s), mesh(new THREE.SphereGeometry(.009, 6, 6), mat(0xffffff, { emissive: 0x888888 }), .165, .024, .122 * s, false), mesh(new THREE.SphereGeometry(.018, 6, 6), hoof, .56, -.33, .055 * s));
  }
  // Bridle
  const strap = mesh(new THREE.TorusGeometry(.115, .014, 6, 18), gold, .36, -.22, 0);
  strap.rotation.set(0, Math.PI / 2, 0); strap.rotation.z = 0; strap.rotation.order = 'ZYX'; strap.rotation.z = -.7;
  strap.scale.set(.8, 1.05, 1);
  head.add(strap);
  for (const q of [1, -1]) { const rein = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.36, -.3, .1 * q], [.12, -.42, .16 * q], [-.35, -.55, .2 * q], [-.72, -.35, .12 * q]].map(v => new THREE.Vector3(...v))), 14, .012, 5), belt); head.add(rein) }
  const brow = mesh(new THREE.TorusGeometry(.135, .013, 6, 20), belt, .05, .0, 0); brow.rotation.set(0, Math.PI / 2, 0); brow.rotation.order = 'ZYX'; brow.rotation.z = -.55; brow.scale.set(.86, 1.12, 1); head.add(brow);
  const locks: THREE.Mesh[] = [];
  for (let i = 0; i < 15; i++) {
    const t = i / 14, lock = mesh(new THREE.ConeGeometry(.085, .5 - t * .12, 6).translate(0, .2, 0), dark, -.2 + t * .68, .22 + t * .68, (i % 3 - 1) * .035);
    lock.scale.z = .5; lock.rotation.x = (i % 3 - 1) * .22;
    neck.add(lock); locks.push(lock);
  }
  const tail = new THREE.Group();
  tail.position.set(-.95, 1.55, 0);
  tail.add(mesh(loft([[0, 0, .05, .05], [-.25, .05, .1, .09], [-.6, -.12, .14, .11], [-.95, -.38, .11, .08], [-1.2, -.6, .02, .02]], 12), tailHair));
  for (const z of [-.05, .06]) { const w = mesh(loft([[-.1, 0, .04, .04], [-.5, -.1, .07, .05], [-.95, -.46, .06, .04], [-1.32, -.86, .01, .01]], 8), tailHair, 0, 0, z); w.rotation.y = z * 2.4; tail.add(w) }
  body.add(tail);

  const legs = ([[.52, .15, .55, 1], [.6, -.15, .7, 1], [-.66, .16, 0, -1], [-.74, -.16, .12, -1]] as const).map(([x, z, phase, front]) => {
    const hip = new THREE.Group(), knee = new THREE.Group();
    hip.position.set(x, 1.22, z);
    knee.position.y = -.62;
    hip.add(mesh(shadeBy(loft(front === 1 ? [[0, .14, .16, .11], [0, -.12, .14, .095], [0, -.45, .075, .065], [0, -.64, .07, .06]] : [[.02, .16, .24, .13], [.02, -.12, .19, .11], [-.02, -.42, .085, .07], [0, -.64, .075, .06]], 12), sock), coat), knee);
    knee.add(mesh(shadeBy(loft([[0, .03, .065, .055], [0, -.22, .045, .04], [0, -.42, .055, .05], [.03, -.5, .05, .045]], 10), shin), legs2), mesh(new THREE.CylinderGeometry(.055, .08, .1, 10), hoof, .04, -.55));
    body.add(hip);
    return { hip, knee, phase, front };
  });

  let rider: THREE.Group | null = null;
  if (o.rider !== false) {
    const pad = mesh(new THREE.CylinderGeometry(.375, .375, .74, 18, 1, true, -1.9, 3.8).rotateX(Math.PI / 2).rotateY(Math.PI / 2), stuff('felt', o.chapan, .5, { side: THREE.DoubleSide, orna: 0xffe3a0, ornaSize: .4 }), -.05, 1.4);
    const trim = mesh(new THREE.CylinderGeometry(.385, .385, .1, 18, 1, true, -1.9, 3.8).rotateX(Math.PI / 2).rotateY(Math.PI / 2), mat(0xffc12e, { side: THREE.DoubleSide, metalness: .4, roughness: .4 }), .28, 1.4);
    const trim2 = trim.clone(); trim2.position.x = -.4; body.add(trim2);
    body.add(pad, trim, mesh(loft([[-.32, .1, .1, .16], [-.1, .02, .06, .18], [.18, .08, .1, .1]]), belt, -.03, 1.72));
    rider = new THREE.Group();
    rider.position.set(-.08, 1.8, 0);
    rider.add(mesh(loft([[-.03, -.06, .2, .23], [0, .14, .17, .2], [.05, .42, .19, .25], [.08, .58, .1, .13]]), cloth));
    rider.add(mesh(new THREE.TorusGeometry(.2, .03, 6, 20).rotateX(Math.PI / 2), gold, 0, .12));
    rider.add(mesh(new THREE.SphereGeometry(.135, 20, 16), skin, .12, .76), mesh(new THREE.ConeGeometry(.022, .05, 8).rotateZ(-Math.PI / 2), skin, .265, .755));
    for (const s of [1, -1]) rider.add(mesh(new THREE.SphereGeometry(.016, 8, 8), hoof, .24, .785, .048 * s, false));
    rider.add(mesh(new THREE.TorusGeometry(.12, .062, 8, 18).rotateX(Math.PI / 2), fur, .11, .86), mesh(new THREE.ConeGeometry(.13, .28, 14), cloth, .1, 1.0), mesh(new THREE.SphereGeometry(.03, 8, 8), gold, .1, 1.15));
    rider.add(mesh(loft([[0, 0, .07, .16], [-.06, -.2, .05, .12]]), fur, .0, .8));
    for (const s of [1, -1]) {
      const arm = mesh(loft([[0, 0, .08, .08], [.16, -.16, .07, .07], [.42, -.2, .05, .05]], 8), cloth, .04, .48, .22 * s);
      arm.rotation.y = .28 * s;
      const leg = mesh(loft([[0, 0, .12, .11], [.24, -.18, .1, .1], [.12, -.52, .07, .07]], 8), cloth, -.02, -.02, .22 * s);
      leg.rotation.x = -.35 * s;
      rider.add(arm, leg, mesh(loft([[-.06, .1, .06, .06], [0, 0, .06, .06], [.16, -.02, .05, .05]], 8), fur, .1, -.52, .4 * s));
    }
    body.add(rider);
  }
  return {
    root, rider, head,
    /** phase in radians; power 0 = standing, 1 = full gallop */
    pose(phase: number, power: number) {
      for (const l of legs) {
        const a = phase + l.phase * Math.PI * 2;
        l.hip.rotation.z = (Math.sin(a) * .85 + (l.front === 1 ? .12 : -.05)) * power;
        l.knee.rotation.z = -(Math.max(0, Math.sin(a + (l.front === 1 ? 1.5 : 1.2))) * 1.35 + .05) * power;
      }
      body.position.y = (Math.sin(phase + .4) * .09 + .04) * power;
      body.rotation.z = Math.sin(phase + 1.8) * .06 * power;
      neck.rotation.z = (-.18 + Math.sin(phase + 3.4) * .1) * power + Math.sin(phase * .1) * .03 * (1 - power);
      tail.rotation.set(Math.sin(phase * .5) * .15, 0, .75 * (1 - power) + Math.sin(phase + 1) * .16 * power);
      locks.forEach((l, i) => { l.rotation.z = .55 + .65 * power + Math.sin(phase * 1.4 - i * .5) * .16 * power });
      if (rider) { rider.rotation.z = -.32 * power + Math.sin(phase + 2.6) * .05 * power; rider.position.y = 1.8 + Math.max(0, Math.sin(phase + 3)) * .05 * power }
    },
  };
}
export type Horse = ReturnType<typeof createHorse>;

type Quill = { x: number; z: number; y?: number; len: number; wide: number; turn: number; lift?: number; color: THREE.ColorRepresentation };
/** Feathers joined into one shape. Each lies flat, its tip points to `turn` (0 is backwards, +z) and bends a little. */
function quills(list: Quill[]) {
  const pos: number[] = [], uv: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [], c = new THREE.Color(), N = 5;
  for (const f of list) {
    const s = Math.sin(f.turn), k = Math.cos(f.turn), at = pos.length / 3; c.set(f.color);
    for (let i = 0; i <= N; i++) for (const e of [-1, 0, 1]) {
      const t = i / N, l = t * f.len, w = e * f.wide / 2;
      pos.push(f.x + s * l + k * w, (f.y ?? 0) + (e ? 0 : .012) + (f.lift ?? .06) * t * t * f.len, f.z + k * l - s * w); uv.push((e + 1) / 2, 1 - t); c.toArray(col, col.length); nor.push(e * .35 * k, .94, -e * .35 * s);
      if (i < N && e < 1) { const a = at + i * 3 + e + 1; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
/** Golden eagle flying towards -z. Every feather of the wings and the tail is a separate one. */
export function createEagle() {
  const root = new THREE.Group(), plume = stuff('plume', 0xffffff, .62, { vertexColors: true, turn: 1, bump: 1.6 }), beak = mat(0x3b3a40, { roughness: .25 }), yellow = stuff('scales', 0xffc21f, .2, { roughness: .5 }), eye = mat(0xffa400, { roughness: .1 }), black = mat(0x0c0705, { roughness: .1 });
  const feather = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, alphaTest: .45, vertexColors: true, roughness: .75, visible: false }), pic = tile('quill', true), use = (t: THREE.Texture) => { feather.map = t; feather.visible = true; feather.needsUpdate = true };
  pic.on.value ? use(pic.tex.value) : pic.ready.push(use);
  const brown = new THREE.Color(0x7a4825), gold = new THREE.Color(0xe0a04a), deep = new THREE.Color(0x4a2a18), mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, Math.min(1, Math.max(0, k)));
  const torso = new THREE.Group();
  torso.rotation.y = Math.PI / 2; // loft runs along x; turn it to -z
  torso.add(mesh(shadeBy(loft([[-.75, .02, .05, .08], [-.4, 0, .2, .2], [.1, -.02, .27, .25], [.5, .04, .19, .17], [.72, .1, .165, .15], [.87, .12, .12, .11], [.95, .1, .05, .05]], 22), (x, y) => x > .3 ? mix(brown, gold, (x - .3) * 3 + y) : mix(deep, brown, (x + .7) * 1.4)), plume));
  // Hooked beak with its yellow base
  torso.add(mesh(loft([[.88, .11, .075, .07], [1, .1, .06, .045], [1.1, .05, .042, .03], [1.13, -.03, .008, .008]], 12), beak), mesh(loft([[.86, .1, .08, .078], [.96, .1, .068, .055]], 12), yellow));
  for (const s of [1, -1]) { torso.add(mesh(new THREE.SphereGeometry(.034, 12, 10), eye, .84, .16, .1 * s), mesh(new THREE.SphereGeometry(.018, 8, 8), black, .858, .163, .127 * s)); const b = mesh(new THREE.SphereGeometry(.05, 8, 6), plume, .83, .2, .098 * s); b.scale.set(1.3, .32, .6); torso.add(b) }
  // Folded legs with talons
  for (const s of [1, -1]) { torso.add(mesh(loft([[.02, -.16, .12, .1], [-.2, -.24, .09, .08], [-.36, -.24, .035, .035]], 10), plume, 0, 0, .13 * s)); for (let i = 0; i < 3; i++) { const t = mesh(loft([[-.34, -.24, .028, .028], [-.5, -.26, .022, .022]], 7), yellow, 0, 0, .13 * s); t.rotation.y = (i - 1) * .06; const w = mesh(new THREE.ConeGeometry(.018, .09, 6).rotateZ(Math.PI / 2 + .5), black, -.53, -.28, .13 * s + (i - 1) * .035); torso.add(t, w) } }
  root.add(torso);
  const lay = (list: Quill[]) => { const m = new THREE.Mesh(quills(list), feather); m.castShadow = true; return m };
  root.add(lay([...Array.from({ length: 11 }, (_, i) => { const a = (i - 5) / 5; return { x: a * .1, z: .5, y: -.02 + Math.abs(a) * -.03 + (i % 2) * .012, len: 1.02 - Math.abs(a) * .12, wide: .34, turn: a * .42, color: i % 2 ? 0x8a5630 : 0x6b4024 } }), ...Array.from({ length: 7 }, (_, i) => ({ x: (i - 3) * .05, z: .36, y: .04, len: .5, wide: .24, turn: (i - 3) * .12, color: 0x9a6232 }))]));
  const wings = [1, -1].map(s => {
    const inner = new THREE.Group(), outer = new THREE.Group();
    inner.position.set(.14 * s, .08, -.1); outer.position.x = 1.15 * s;
    const row = (n: number, from: number, to: number, f: (u: number, i: number) => Partial<Quill>): Quill[] => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return { x: from + (to - from) * u, z: -.3, len: .8, wide: .26, turn: 0, color: 0x6b4024, ...f(u, i) } });
    const arm = lay([
      ...row(12, .02, 1.2, (u, i) => ({ z: -.12 - u * .06, y: (i % 2) * .008, len: .72 + u * .1, wide: .27, turn: .02 + u * .1, color: i % 2 ? 0x8a5a34 : 0x744625 })),
      ...row(12, 0, 1.2, (u, i) => ({ z: -.24 - u * .08, y: .03 + (i % 2) * .006, len: .44, wide: .2, turn: .05, lift: .02, color: mix(brown, gold, .3 + (i % 3) * .1) })),
      ...row(14, 0, 1.2, (u, i) => ({ z: -.38 - u * .09, y: .05 + (i % 2) * .006, len: .3, wide: .17, turn: .05, lift: 0, color: mix(brown, gold, .62 + (i % 3) * .1) })),
    ]), hand = lay([
      ...row(10, 0, .62, (u, i) => ({ z: -.24 - u * .06, y: (i % 2) * .008, len: .84 + Math.sin(u * 2.5) * .5, wide: .25, turn: .12 + u * 1.32, lift: .1, color: mix(new THREE.Color(0x7a4a2a), new THREE.Color(0x5a3520), u) })),
      ...row(9, 0, .62, (u, i) => ({ z: -.32 - u * .02, y: .03 + (i % 2) * .006, len: .44, wide: .19, turn: .1 + u * 1.15, lift: .02, color: mix(brown, deep, u * .5) })),
      ...row(9, 0, .6, (u, i) => ({ z: -.44 + u * .08, y: .05 + (i % 2) * .006, len: .28, wide: .15, turn: .1 + u, lift: 0, color: mix(brown, gold, .55 - u * .3) })),
    ]);
    // The bone in front, thick near the body.
    const bone = (pts: [number, number, number, number][]) => mesh(shadeBy(loft(pts, 12).rotateX(-Math.PI / 2), (x, y) => mix(brown, gold, .45 + y * 2 - x * .15)), plume);
    arm.add(bone([[-.05, .28, .12, .12], [.35, .38, .11, .085], [.8, .46, .09, .065], [1.2, .44, .07, .05]])); hand.add(bone([[-.02, .44, .07, .05], [.3, .42, .055, .04], [.66, .3, .02, .02]]));
    for (const m of [arm, hand]) m.scale.x = s;
    inner.add(arm, outer); outer.add(hand); root.add(inner);
    return { inner, outer, s };
  });
  return {
    root,
    pose(t: number) {
      const f = Math.sin(t * 4.2) * (.35 + .3 * Math.max(0, Math.sin(t * .7)));
      for (const w of wings) { w.inner.rotation.z = w.s * (f * .75 + .1); w.outer.rotation.z = w.s * (Math.sin(t * 4.2 - .7) * .4) }
    },
  };
}
