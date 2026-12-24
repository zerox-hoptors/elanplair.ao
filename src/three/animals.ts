import * as THREE from 'three';
import { loft, mat, mesh } from './stage';

/** A galloping horse with a rider. Faces +x, stands on y = 0. `chapan` is the rider's robe. */
export function createHorse(o: { coat: number; mane: number; chapan: number; rider?: boolean }) {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const coat = mat(o.coat, { roughness: .6 }), dark = mat(o.mane, { roughness: .9 }), cloth = mat(o.chapan), gold = mat(0xffc12e), fur = mat(0x4a2a1c), skin = mat(0xd79a72), hoof = mat(0x2a1a14);
  body.add(mesh(loft([[-1.0, 1.42, .05, .05], [-.95, 1.42, .2, .16], [-.72, 1.42, .36, .29], [-.35, 1.37, .35, .31], [.1, 1.33, .36, .32], [.5, 1.38, .4, .29], [.78, 1.42, .33, .22], [.93, 1.44, .14, .1]], 18), coat));

  const neck = new THREE.Group();
  neck.position.set(.62, 1.5, 0);
  body.add(neck);
  neck.add(mesh(loft([[-.12, -.1, .32, .18], [.12, .16, .27, .15], [.36, .46, .19, .11], [.54, .74, .15, .095], [.6, .84, .1, .08]]), coat));
  const head = new THREE.Group();
  head.position.set(.55, .78, 0);
  neck.add(head);
  head.add(mesh(loft([[-.1, .06, .07, .06], [0, .02, .16, .11], [.2, -.1, .15, .1], [.42, -.27, .095, .07], [.55, -.37, .09, .07], [.61, -.42, .045, .04]]), coat));
  for (const s of [1, -1]) {
    const ear = mesh(new THREE.ConeGeometry(.045, .2, 8), coat, -.05, .23, .065 * s);
    ear.rotation.set(.2 * s, 0, .15);
    head.add(ear, mesh(new THREE.SphereGeometry(.028, 8, 8), hoof, .15, .01, .098 * s), mesh(new THREE.SphereGeometry(.018, 6, 6), hoof, .56, -.33, .055 * s));
  }
  // Bridle
  const strap = mesh(new THREE.TorusGeometry(.115, .014, 6, 18), gold, .36, -.22, 0);
  strap.rotation.set(0, Math.PI / 2, 0); strap.rotation.z = 0; strap.rotation.order = 'ZYX'; strap.rotation.z = -.7;
  strap.scale.set(.8, 1.05, 1);
  head.add(strap);
  const locks: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8, lock = mesh(new THREE.ConeGeometry(.11, .46 - t * .1, 5).translate(0, .2, 0), dark, -.2 + t * .68, .22 + t * .68, 0);
    lock.scale.z = .45;
    neck.add(lock); locks.push(lock);
  }
  const tail = new THREE.Group();
  tail.position.set(-.95, 1.55, 0);
  tail.add(mesh(loft([[0, 0, .05, .05], [-.25, .05, .1, .09], [-.6, -.12, .14, .11], [-.95, -.38, .11, .08], [-1.2, -.6, .02, .02]], 10), dark));
  body.add(tail);

  const legs = ([[.52, .15, .55, 1], [.6, -.15, .7, 1], [-.66, .16, 0, -1], [-.74, -.16, .12, -1]] as const).map(([x, z, phase, front]) => {
    const hip = new THREE.Group(), knee = new THREE.Group();
    hip.position.set(x, 1.22, z);
    knee.position.y = -.62;
    hip.add(mesh(loft(front === 1 ? [[0, .14, .16, .11], [0, -.12, .14, .095], [0, -.45, .075, .065], [0, -.64, .07, .06]] : [[.02, .16, .24, .13], [.02, -.12, .19, .11], [-.02, -.42, .085, .07], [0, -.64, .075, .06]], 10), coat), knee);
    knee.add(mesh(loft([[0, .03, .065, .055], [0, -.22, .045, .04], [0, -.42, .055, .05], [.03, -.5, .05, .045]], 8), dark), mesh(new THREE.CylinderGeometry(.055, .08, .1, 10), hoof, .04, -.55));
    body.add(hip);
    return { hip, knee, phase, front };
  });

  let rider: THREE.Group | null = null;
  if (o.rider !== false) {
    const pad = mesh(new THREE.CylinderGeometry(.375, .375, .74, 18, 1, true, -1.9, 3.8).rotateX(Math.PI / 2).rotateY(Math.PI / 2), mat(o.chapan, { side: THREE.DoubleSide }), -.05, 1.4);
    const trim = mesh(new THREE.CylinderGeometry(.385, .385, .1, 18, 1, true, -1.9, 3.8).rotateX(Math.PI / 2).rotateY(Math.PI / 2), mat(0xffc12e, { side: THREE.DoubleSide }), .28, 1.4);
    body.add(pad, trim, mesh(loft([[-.32, .1, .1, .16], [-.1, .02, .06, .18], [.18, .08, .1, .1]]), fur, -.03, 1.72));
    rider = new THREE.Group();
    rider.position.set(-.08, 1.8, 0);
    rider.add(mesh(loft([[-.03, -.06, .2, .23], [0, .14, .17, .2], [.05, .42, .19, .25], [.08, .58, .1, .13]]), cloth));
    rider.add(mesh(new THREE.TorusGeometry(.2, .03, 6, 20).rotateX(Math.PI / 2), gold, 0, .12));
    rider.add(mesh(new THREE.SphereGeometry(.135, 16, 14), skin, .12, .76));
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

/** Golden eagle flying towards -z. */
export function createEagle() {
  const root = new THREE.Group(), brown = mat(0x5a3218), light = mat(0xb9772f), dark = mat(0x2e170c), beak = mat(0xffc12e);
  const torso = new THREE.Group();
  torso.rotation.y = Math.PI / 2; // loft runs along x; turn it to -z
  torso.add(mesh(loft([[-.75, .02, .05, .08], [-.4, 0, .2, .2], [.1, -.02, .27, .25], [.5, .04, .19, .17], [.72, .1, .15, .14], [.9, .1, .05, .05]], 14), brown));
  torso.add(mesh(new THREE.SphereGeometry(.17, 14, 12), light, .74, .13), mesh(new THREE.ConeGeometry(.06, .24, 8).rotateZ(-Math.PI / 2 - .35), beak, .95, .08));
  for (const s of [1, -1]) torso.add(mesh(new THREE.SphereGeometry(.028, 8, 8), dark, .82, .18, .12 * s));
  root.add(torso);
  const plate = (pts: [number, number][], m: THREE.Material) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
    return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }).rotateX(Math.PI / 2), m);
  };
  root.add(plate([[-.12, .55], [.12, .55], [.42, 1.3], [.2, 1.36], [0, 1.4], [-.2, 1.36], [-.42, 1.3]], brown));
  const wings = [1, -1].map(s => {
    const inner = new THREE.Group(), outer = new THREE.Group();
    inner.position.set(.16 * s, .08, -.1);
    const a = plate([[0, -.38], [1.15, -.52], [1.2, .32], [.6, .5], [0, .42]], brown), a2 = plate([[0, -.42], [1.15, -.56], [1.15, -.22], [0, -.1]], light);
    a2.position.y = .04;
    const b = plate([[0, -.52], [.8, -.4], [1.55, .05], [1.25, .06], [1.35, .28], [1.02, .2], [1.08, .44], [.74, .3], [.72, .52], [.4, .34], [0, .33]], dark), b2 = plate([[0, -.56], [.75, -.44], [.95, -.28], [0, -.2]], light);
    b2.position.y = .04;
    outer.position.x = 1.15 * s;
    for (const [g, list] of [[inner, [a, a2]], [outer, [b, b2]]] as const) for (const m of list) {
      m.castShadow = true;
      if (s < 0) { m.scale.x = -1; (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide }
      g.add(m);
    }
    inner.add(outer); root.add(inner);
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
