'use client';
import { useCallback, useEffect, useRef } from 'react';
import Three3D from './Three3D';
import { rng, sparkles } from './Tree3D';

// "Snowman - Low Poly" by Bharad (CC BY 4.0), see public/models/snowman/CREDITS.txt.
// Normalized to height 1 with feet at y=0: head top ≈14% from the box top, feet ≈94%. Tree.js's SNOWMAN profile relies on this.
const FACE_OFFSET = -Math.PI / 2; // radians to turn the model so its face points at the camera when rot = 0

// Softer than the low-poly original: smooth-shaded round parts, powdery snow with a cool sheen,
// a knit-looking scarf, a snow drift at the feet and twinkling frost glints.
async function build(THREE, pivot, fixed, env, setCharm) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { mergeVertices } = await import('three/addons/utils/BufferGeometryUtils.js');
  const { MeshSurfaceSampler } = await import('three/addons/math/MeshSurfaceSampler.js');
  const model = (await new GLTFLoader().loadAsync('/models/snowman/scene.gltf')).scene;
  const b = new THREE.Box3().setFromObject(model);
  const size = b.getSize(new THREE.Vector3());
  const c = b.getCenter(new THREE.Vector3());
  const s = 1 / size.y;
  model.scale.setScalar(s);
  model.position.set(-c.x * s, -b.min.y * s, -c.z * s);
  model.rotation.y = FACE_OFFSET;
  model.updateMatrixWorld(true);

  const snow = new THREE.MeshPhysicalMaterial({ color: 0xc3cfe2, roughness: 0.95, sheen: 0.6, sheenColor: 0xaecbff, sheenRoughness: 0.4, envMap: env, envMapIntensity: 0.3 });
  const knit = new THREE.MeshPhysicalMaterial({ color: 0xc21b26, roughness: 1, sheen: 1, sheenColor: 0xff8a8a, sheenRoughness: 0.8 });
  const coal = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.45, envMap: env, envMapIntensity: 0.6 });
  const swap = { White: snow, material: knit, Black: coal };
  const body = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    // Spheres and the scarf ring get smooth normals; cylinders keep their flat caps.
    if (/Icosphere|Torus/.test(o.name)) {
      const g = o.geometry;
      g.deleteAttribute('normal');
      o.geometry = mergeVertices(g);
      o.geometry.computeVertexNormals();
      g.dispose();
    }
    const m = swap[o.material.name];
    if (m) {
      o.material.dispose();
      o.material = m;
    }
    if (m === snow) body.push(o);
  });
  pivot.add(model);

  // Snow drift the snowman stands in.
  const drift = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), snow);
  drift.scale.set(0.3, 0.07, 0.26);
  drift.position.y = -0.012;
  pivot.add(drift);

  // Frost glints scattered over the snow, just off the surface so they are not hidden by it.
  const rand = rng(7);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const glints = body.flatMap((mesh) => {
    const sampler = new MeshSurfaceSampler(mesh).setRandomGenerator(rand).build();
    return Array.from({ length: 140 }, () => {
      sampler.sample(p, n);
      p.applyMatrix4(mesh.matrixWorld).addScaledVector(n.transformDirection(mesh.matrixWorld), 0.006);
      return { pos: p.toArray(), color: rand() < 0.7 ? 0xffffff : 0xbfe0ff };
    });
  });
  for (let i = 0; i < 120; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand());
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    glints.push({ pos: [x * 0.3, -0.012 + 0.07 * Math.sqrt(Math.max(0, 1 - r * r)) + 0.004, z * 0.26], color: 0xffffff });
  }
  const time = { value: 0 };
  pivot.add(sparkles(THREE, glints, rand, time, 0.032));
  const swing = addCharms(THREE, pivot, model, setCharm);
  return (t) => {
    time.value = t / 1000;
    swing(t, pivot.rotation.y);
  };
}

// Charms: up to two ornaments, stored "svg:a,svg:b" (viewer's left arm, right arm at rot 0), each hanging on a
// thread from a stick arm. Sprites, so they always face the camera while the snowman turns.
const CHARM_SIZE = 0.17;
const ARMS = [/^Cylinder\.?002/, /^Cylinder\.?003/]; // GLTFLoader strips the dot: Cylinder.002 → Cylinder002

// Swing: each charm is a damped pendulum. Turning the snowman accelerates its hook sideways (and outward while it
// spins); the charm lags behind, swings and settles. Angular speed is smoothed because drag updates arrive in bursts.
// Drives are scaled down from real physics and capped (not the angle, which would make charms stick), so a gentle
// drag swings ~10°, a normal one ~25° and even a hard flick stays under ~40°, settling in about 2 s.
const SWING_K = 45; // g/L: sets the swing period (~0.9 s)
const SWING_DAMP = 3.5; // per second
const SWING_DRIVE = 0.5; // share of the sideways push from speeding up / slowing down
const FLING = 0.3; // share of the outward push while spinning
const DRIVE_CAP = 0.5 * SWING_K;
const cap = (x) => Math.max(-DRIVE_CAP, Math.min(DRIVE_CAP, x));

function addCharms(THREE, pivot, model, setCharm) {
  const charms = ARMS.map((re) => {
    let arm;
    model.traverse((o) => { if (o.isMesh && re.test(o.name)) arm = o; });
    return arm ? charmOn(THREE, pivot, arm) : null;
  }).filter(Boolean);
  setCharm.current = (v) => {
    const picks = String(v ?? '').split(',');
    charms.forEach((c, i) => c.set(picks[i]));
  };
  let last, angle, w = 0;
  return (t, a) => {
    const dt = last === undefined ? 0 : Math.min(1 / 30, (t - last) / 1000); // long gaps (hidden tab) must not kick
    last = t;
    if (!dt) return void (angle = a);
    const wRaw = (a - angle) / dt;
    angle = a;
    const wPrev = w;
    w += (wRaw - w) * Math.min(1, dt * 12);
    const alpha = (w - wPrev) / dt;
    charms.forEach((c) => c.step(dt, w, alpha, pivot.rotation.y));
  };
}

function charmOn(THREE, pivot, arm) {
  // Shoulder = arm vertex closest to the vertical axis, hand = farthest; hang the charm 60% of the way out.
  const pos = arm.geometry.attributes.position;
  const v = new THREE.Vector3();
  let near, far;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(arm.matrixWorld);
    const r = Math.hypot(v.x, v.z);
    if (!near || r < near.r) near = { r, p: v.clone() };
    if (!far || r > far.r) far = { r, p: v.clone() };
  }
  const hook = near.p.lerp(far.p, 0.6);
  const L = 0.035 + CHARM_SIZE / 2; // hook to charm centre
  const center = hook.clone().add(new THREE.Vector3(0, -L, 0));
  const thread = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([hook, center.clone().add(new THREE.Vector3(0, CHARM_SIZE * 0.4, 0))]),
    new THREE.LineBasicMaterial({ color: 0xe8c66a }),
  );
  // Swing frame in pivot space: R points out from the axis, T is the way the hook moves when rot grows.
  const r = Math.hypot(hook.x, hook.z);
  const R = new THREE.Vector3(hook.x / r, 0, hook.z / r);
  const T = new THREE.Vector3(hook.z / r, 0, -hook.x / r);
  const sw = { t: 0, tv: 0, o: 0, ov: 0 }; // sideways / outward swing angles and their speeds
  const dir = new THREE.Vector3();
  const threadEnd = thread.geometry.attributes.position;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
  sprite.scale.setScalar(CHARM_SIZE);
  sprite.position.copy(center);
  thread.visible = sprite.visible = false;
  pivot.add(thread, sprite);

  const step = (dt, w, alpha, rot) => {
    if (!sprite.visible) return;
    // The hook's acceleration is alpha·r along T and w²·r towards the axis; the charm feels the opposite.
    const side = cap((SWING_DRIVE * alpha * r) / L);
    const out = cap((FLING * w * w * r) / L);
    for (let k = 0; k < 2; k++) {
      const h = dt / 2;
      sw.tv += (-SWING_K * Math.sin(sw.t) - side * Math.cos(sw.t) - SWING_DAMP * sw.tv) * h;
      sw.ov += (-SWING_K * Math.sin(sw.o) + out * Math.cos(sw.o) - SWING_DAMP * sw.ov) * h;
      sw.t += sw.tv * h;
      sw.o += sw.ov * h;
    }
    const st = Math.sin(sw.t);
    const so = Math.sin(sw.o);
    dir.copy(T).multiplyScalar(st).addScaledVector(R, so).setY(-Math.sqrt(Math.max(0, 1 - st * st - so * so)));
    sprite.position.copy(hook).addScaledVector(dir, L);
    threadEnd.setXYZ(1, ...sprite.position.clone().addScaledVector(dir, -CHARM_SIZE * 0.4).toArray());
    threadEnd.needsUpdate = true;
    // Tilt the camera-facing sprite so its top points back up the thread (screen x = world x after the pivot turn).
    const sx = dir.x * Math.cos(rot) + dir.z * Math.sin(rot);
    sprite.material.rotation = Math.atan2(sx, -dir.y);
  };

  let shown;
  const set = (e) => {
    if (e === shown) return;
    shown = e;
    thread.visible = sprite.visible = false;
    if (!e?.startsWith('svg:')) return; // old snowman trees stored a topper emoji: no charm
    const img = new Image();
    img.onload = () => {
      if (shown !== e) return; // a newer pick arrived while loading
      // Rasterize the SVG into a square canvas, keeping its aspect ratio.
      const N = 256;
      const k = N / Math.max(img.naturalWidth || N, img.naturalHeight || N);
      const w = (img.naturalWidth || N) * k;
      const h = (img.naturalHeight || N) * k;
      const cv = document.createElement('canvas');
      cv.width = cv.height = N;
      cv.getContext('2d').drawImage(img, (N - w) / 2, (N - h) / 2, w, h);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      sprite.material.map?.dispose();
      sprite.material.map = tex;
      sprite.material.needsUpdate = true;
      thread.visible = sprite.visible = true;
    };
    img.src = `/ornaments/${e.slice(4)}.svg`;
  };
  return { set, step };
}

export default function Snowman3D({ rot, onReady, charm }) {
  // The scene is built once; charm changes (wizard picker) only swap the sprites' textures.
  const setCharm = useRef(null);
  const charmRef = useRef(charm);
  charmRef.current = charm;
  const make = useCallback(async (...args) => {
    const tick = await build(...args, setCharm);
    setCharm.current?.(charmRef.current);
    return tick;
  }, []);
  useEffect(() => setCharm.current?.(charm), [charm]);
  return <Three3D rot={rot} build={make} onReady={onReady} />;
}
