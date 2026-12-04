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
  addCharms(THREE, pivot, model, setCharm);
  return (t) => {
    time.value = t / 1000;
  };
}

// Charms: up to two ornaments, stored "svg:a,svg:b" (viewer's left arm, right arm at rot 0), each hanging on a
// thread from a stick arm. Sprites, so they always face the camera while the snowman turns.
const CHARM_SIZE = 0.17;
const ARMS = [/^Cylinder\.?002/, /^Cylinder\.?003/]; // GLTFLoader strips the dot: Cylinder.002 → Cylinder002

function addCharms(THREE, pivot, model, setCharm) {
  const setters = ARMS.map((re) => {
    let arm;
    model.traverse((o) => { if (o.isMesh && re.test(o.name)) arm = o; });
    return arm ? charmOn(THREE, pivot, arm) : () => {};
  });
  setCharm.current = (v) => {
    const picks = String(v ?? '').split(',');
    setters.forEach((set, i) => set(picks[i]));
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
  const center = hook.clone().add(new THREE.Vector3(0, -0.035 - CHARM_SIZE / 2, 0));
  const thread = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([hook, center.clone().add(new THREE.Vector3(0, CHARM_SIZE * 0.4, 0))]),
    new THREE.LineBasicMaterial({ color: 0xe8c66a }),
  );
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
  sprite.scale.setScalar(CHARM_SIZE);
  sprite.position.copy(center);
  thread.visible = sprite.visible = false;
  pivot.add(thread, sprite);

  let shown;
  return (e) => {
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
