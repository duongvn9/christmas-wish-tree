'use client';
import Three3D from './Three3D';
import { rng, sparkles } from './Tree3D';

// "Snowman - Low Poly" by Bharad (CC BY 4.0), see public/models/snowman/CREDITS.txt.
// Normalized to height 1 with feet at y=0: head top ≈14% from the box top, feet ≈94%. Tree.js's SNOWMAN profile relies on this.
const FACE_OFFSET = -Math.PI / 2; // radians to turn the model so its face points at the camera when rot = 0

// Softer than the low-poly original: smooth-shaded round parts, powdery snow with a cool sheen,
// a knit-looking scarf, a snow drift at the feet and twinkling frost glints.
async function build(THREE, pivot, fixed, env) {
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
  return (t) => {
    time.value = t / 1000;
  };
}

export default function Snowman3D({ rot, onReady }) {
  return <Three3D rot={rot} build={build} onReady={onReady} />;
}
