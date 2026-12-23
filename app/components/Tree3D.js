'use client';
import Three3D from './Three3D';

// Procedural fir: tiered layers of fine lit grains (points), a gold sparkle spiral, twinkling lights and a toy train.
// Envelope matches the 2D cone used for ornaments (Tree.js halfCone): apex at box top 10%, base at 87.5%,
// base half-width 45% of the box width. With the Three3D camera (1.25 world units tall, 3:4) that is:
const APEX = 1.05;
const BASE = 0.08125;
const RADIUS = 0.45 * 1.25 * 0.75;
const rEnv = (y) => (RADIUS * (APEX - y)) / (APEX - BASE);
const TIERS = 8;
const TRACK_R = 0.46;
const FLOOR = -0.065;
const CAR_GAP = 0.26; // radians between cars along the track
const CAR_SCALE = 1.35;
const TIER_H = 0.2;

export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dotTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(16, 16, 15, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function glowTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,240,200,0.8)');
  grad.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// One draw call for all sparkles; each point twinkles on its own phase (PointsMaterial + a small shader patch).
// Soft round shadow lying on the floor at height y, size wide.
export function contactShadow(THREE, size, y) {
  const sc = document.createElement('canvas');
  sc.width = sc.height = 128;
  const sg = sc.getContext('2d');
  const grad = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.35)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = grad;
  sg.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = y;
  return shadow;
}

export function sparkles(THREE, list, rand, time, size = 0.05) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((p) => p.pos), 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap((p) => new THREE.Color(p.color).toArray()), 3));
  geo.setAttribute('phase', new THREE.Float32BufferAttribute(list.map(() => rand() * Math.PI * 2), 1));
  const mat = new THREE.PointsMaterial({ size, map: glowTexture(THREE), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.time = time;
    sh.vertexShader = `uniform float time;
attribute float phase;
varying float vTw;
${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTw = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(time * 2.2 + phase), 2.0);')}`;
    sh.fragmentShader = `varying float vTw;
${sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor *= vTw;')}`;
  };
  return new THREE.Points(geo, mat);
}

// Toy train on a ring track around the trunk, added to a group that the drag does not rotate.
// Cars are built with their front along local +x. Glossy look: clearcoat paint and gold metal reflecting `env`.
function buildTrain(THREE, group, env, RoundedBoxGeometry) {
  const PI = Math.PI;
  const mats = {};
  const paint = (c) => (mats[`p${c}`] ??= new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 1.1 }));
  const metal = (c, roughness = 0.22) => (mats[`m${c}${roughness}`] ??= new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness, envMap: env, envMapIntensity: 1.4 }));
  const glow = (c) => (mats[`g${c}`] ??= new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.5 }));
  const GOLD = metal(0xe2b65e);
  const IRON = metal(0x2a2d33, 0.4);
  const RED = paint(0xb3202a);
  const GREEN = paint(0x1f5a3d);
  const WARM = glow(0xffd88a);

  const mesh = (g, geo, m, [x, y, z], rot) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    if (rot) o.rotation.set(...rot);
    g.add(o);
    return o;
  };
  const rbox = (g, w, h, d, m, p, r = 0.004) => mesh(g, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), m, p);
  const cyl = (g, rt, rb, h, m, p, rot) => mesh(g, new THREE.CylinderGeometry(rt, rb, h, 28), m, p, rot);
  const ring = (g, r, tube, m, p, rot) => mesh(g, new THREE.TorusGeometry(r, tube, 8, 40), m, p, rot);
  const dome = (g, r, m, p) => mesh(g, new THREE.SphereGeometry(r, 20, 10, 0, PI * 2, 0, PI / 2), m, p);
  const ALONG_X = [0, 0, PI / 2]; // cylinder axis → x
  const ALONG_Z = [PI / 2, 0, 0]; // cylinder axis → z
  const FACING_X = [0, PI / 2, 0]; // torus axis → x

  // Track: two polished rails on dark wooden sleepers.
  for (const r of [TRACK_R - 0.014, TRACK_R + 0.014]) mesh(group, new THREE.TorusGeometry(r, 0.0035, 8, 240), metal(0xd8c08a, 0.25), [0, FLOOR + 0.005, 0], [-PI / 2, 0, 0]);
  const ties = new THREE.InstancedMesh(new RoundedBoxGeometry(0.01, 0.004, 0.044, 2, 0.0015), new THREE.MeshStandardMaterial({ color: 0x5a3b24, roughness: 0.75 }), 120);
  const d = new THREE.Object3D();
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * PI * 2;
    d.position.set(Math.sin(a) * TRACK_R, FLOOR, Math.cos(a) * TRACK_R);
    d.rotation.y = a;
    d.updateMatrix();
    ties.setMatrixAt(i, d.matrix);
  }
  group.add(ties);

  const wheel = (g, x, r, disc) => {
    for (const z of [-0.0195, 0.0195]) {
      cyl(g, r * 0.88, r * 0.88, 0.004, disc, [x, r, z], ALONG_Z);
      ring(g, r * 0.9, 0.0016, GOLD, [x, r, z * 1.06]);
      cyl(g, r * 0.25, r * 0.25, 0.005, GOLD, [x, r, z * 1.08], ALONG_Z);
    }
  };
  const chassis = (g) => {
    rbox(g, 0.07, 0.008, 0.034, IRON, [0, 0.018, 0], 0.002);
    rbox(g, 0.072, 0.0025, 0.035, GOLD, [0, 0.0225, 0], 0.001);
    for (const x of [-0.022, 0.022]) wheel(g, x, 0.0085, RED);
  };

  // Locomotive
  const loco = new THREE.Group();
  rbox(loco, 0.084, 0.008, 0.034, IRON, [0.002, 0.018, 0], 0.002);
  wheel(loco, -0.016, 0.0115, RED);
  wheel(loco, 0.008, 0.0115, RED);
  wheel(loco, 0.032, 0.0065, RED);
  for (const z of [-0.0225, 0.0225]) rbox(loco, 0.026, 0.0022, 0.0012, GOLD, [-0.004, 0.0105, z], 0.0006); // coupling rods
  cyl(loco, 0.0155, 0.0155, 0.05, RED, [0.01, 0.037, 0], ALONG_X); // boiler
  for (const x of [-0.008, 0.01, 0.028]) ring(loco, 0.0157, 0.0012, GOLD, [x, 0.037, 0], FACING_X);
  cyl(loco, 0.0162, 0.0162, 0.009, IRON, [0.039, 0.037, 0], ALONG_X); // smokebox
  ring(loco, 0.0085, 0.0013, GOLD, [0.0438, 0.037, 0], FACING_X);
  cyl(loco, 0.0045, 0.0045, 0.006, GOLD, [0.0452, 0.052, 0], ALONG_X); // lamp housing
  cyl(loco, 0.0036, 0.0036, 0.0015, WARM, [0.0485, 0.052, 0], ALONG_X); // lamp
  cyl(loco, 0.0078, 0.0048, 0.019, IRON, [0.036, 0.061, 0]); // flared chimney
  ring(loco, 0.0076, 0.0014, GOLD, [0.036, 0.0705, 0], [PI / 2, 0, 0]);
  dome(loco, 0.0072, GOLD, [0.016, 0.051, 0]); // steam dome
  dome(loco, 0.0058, GOLD, [-0.001, 0.051, 0]); // sand dome
  mesh(loco, new THREE.ConeGeometry(0.017, 0.013, 4), GOLD, [0.0485, 0.017, 0], [PI / 4, 0, -PI / 2]); // cowcatcher
  rbox(loco, 0.03, 0.04, 0.039, GREEN, [-0.026, 0.042, 0], 0.003); // cab
  for (const z of [-0.0197, 0.0197]) rbox(loco, 0.013, 0.012, 0.001, WARM, [-0.024, 0.051, z], 0.0015);
  rbox(loco, 0.038, 0.005, 0.047, IRON, [-0.026, 0.0645, 0], 0.0022); // roof
  rbox(loco, 0.039, 0.0015, 0.048, GOLD, [-0.026, 0.0618, 0], 0.0006);

  // Gift wagon
  const gifts = new THREE.Group();
  chassis(gifts);
  rbox(gifts, 0.066, 0.02, 0.036, GREEN, [0, 0.033, 0], 0.003);
  rbox(gifts, 0.067, 0.0025, 0.037, GOLD, [0, 0.0435, 0], 0.001);
  const present = (x, s, m, ribbon) => {
    rbox(gifts, s, s, s, m, [x, 0.045 + s / 2, 0], 0.002);
    rbox(gifts, s + 0.0008, s + 0.0008, 0.004, ribbon, [x, 0.045 + s / 2, 0], 0.0008);
    rbox(gifts, 0.004, s + 0.0008, s + 0.0008, ribbon, [x, 0.045 + s / 2, 0], 0.0008);
    for (const z of [-0.004, 0.004]) mesh(gifts, new THREE.SphereGeometry(0.0035, 12, 8), ribbon, [x, 0.046 + s, z]);
  };
  present(-0.014, 0.024, RED, GOLD);
  present(0.016, 0.019, paint(0x2c5fb8), metal(0xf2f2f2, 0.3));

  // Peppermint tank wagon
  const tank = new THREE.Group();
  chassis(tank);
  const CREAM = paint(0xf4f0e8);
  cyl(tank, 0.0155, 0.0155, 0.058, CREAM, [0, 0.04, 0], ALONG_X);
  for (const x of [-0.029, 0.029]) mesh(tank, new THREE.SphereGeometry(0.0155, 24, 12), CREAM, [x, 0.04, 0]).scale.set(0.35, 1, 1);
  for (const x of [-0.018, 0, 0.018]) ring(tank, 0.0157, 0.002, RED, [x, 0.04, 0], FACING_X);
  dome(tank, 0.0055, GOLD, [0, 0.0548, 0]);

  // Caboose
  const caboose = new THREE.Group();
  chassis(caboose);
  rbox(caboose, 0.058, 0.036, 0.037, RED, [0, 0.041, 0], 0.003);
  for (const x of [-0.014, 0.014]) for (const z of [-0.0187, 0.0187]) rbox(caboose, 0.011, 0.011, 0.001, WARM, [x, 0.046, z], 0.0015);
  rbox(caboose, 0.068, 0.005, 0.045, IRON, [0, 0.0615, 0], 0.0022);
  rbox(caboose, 0.022, 0.012, 0.028, RED, [0, 0.069, 0], 0.002); // cupola
  rbox(caboose, 0.028, 0.004, 0.034, IRON, [0, 0.0765, 0], 0.0015);
  cyl(caboose, 0.0032, 0.0032, 0.003, glow(0xff4a3a), [-0.0305, 0.05, 0], ALONG_X); // tail lamp

  const cars = [loco, gifts, tank, caboose];
  cars.forEach((c, i) => {
    c.scale.setScalar(CAR_SCALE);
    c.position.set(Math.sin(-i * CAR_GAP) * TRACK_R, FLOOR, Math.cos(-i * CAR_GAP) * TRACK_R);
    c.rotation.y = -i * CAR_GAP;
    group.add(c);
  });

  // Steam puffs, left behind in world space so they trail the moving engine.
  const puffGeo = new THREE.SphereGeometry(1, 14, 10);
  const puffs = Array.from({ length: 9 }, (_, k) => {
    const p = new THREE.Mesh(puffGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, depthWrite: false }));
    p.userData = { life: k / 9, from: new THREE.Vector3() };
    p.visible = false;
    group.add(p);
    return p;
  });
  const chimneyTop = new THREE.Vector3();
  let last;

  return (t) => {
    const a = t * 0.00035;
    cars.forEach((car, i) => {
      const ai = a - i * CAR_GAP;
      car.position.set(Math.sin(ai) * TRACK_R, FLOOR, Math.cos(ai) * TRACK_R);
      car.rotation.y = ai; // local +x (the car's front) follows the track tangent
    });
    loco.updateMatrixWorld();
    const dt = last === undefined ? 0 : Math.min(0.1, (t - last) / 1000);
    last = t;
    for (const p of puffs) {
      const u = p.userData;
      u.life += dt / 1.8;
      if (u.life >= 1 || !p.visible) {
        u.life %= 1;
        u.from.copy(loco.localToWorld(chimneyTop.set(0.036, 0.072, 0)));
        p.visible = true;
      }
      p.position.copy(u.from).y += u.life * 0.07;
      p.scale.setScalar(0.004 + u.life * 0.014);
      p.material.opacity = 0.6 * (1 - u.life) ** 1.5;
    }
  };
}

export const loadTree = () => import('three/addons/geometries/RoundedBoxGeometry.js');

const builds = {};
const buildFor = (s) =>
  (builds[s.id] ??= (THREE, pivot, fixed, env, { RoundedBoxGeometry }) => {
    const rand = rng(7);
    const dark = new THREE.Color(s.dark);
    const light = new THREE.Color(s.light);
    const snow = new THREE.Color('#ffffff');

    // Tier k spans [yb, yb + TIER_H] (overlapping) and narrows from the envelope radius at its bottom.
    const tiers = Array.from({ length: TIERS }, (_, k) => {
      const yb = BASE + k * ((APEX - BASE - TIER_H * 0.7) / (TIERS - 1));
      return { yb, h: Math.min(TIER_H, APEX - yb), rb: rEnv(yb) };
    });
    const radiusAt = ({ yb, h, rb }, y) => rb * (1 - 0.85 * ((y - yb) / h) ** 0.8);

    // Foliage as fine grains: lit points, shell-heavy so each tier reads as a bright skirt over a dark gap.
    const COUNT = 90000;
    const pos = new Float32Array(COUNT * 3);
    const nrm = new Float32Array(COUNT * 3);
    const cols = new Float32Array(COUNT * 3);
    const col = new THREE.Color();
    const weights = tiers.map((t) => t.rb * t.h);
    const total = weights.reduce((a, b) => a + b);
    for (let i = 0; i < COUNT; i++) {
      let pick = rand() * total;
      const tier = tiers[weights.findIndex((w) => (pick -= w) < 0)] ?? tiers[0];
      const f = rand() ** 0.8; // 0 = tier hem, 1 = tier top
      const y0 = tier.yb + tier.h * f;
      const u = 1 - 0.65 * rand() ** 2.5; // mostly on the outer shell
      const a = rand() * Math.PI * 2;
      const r = radiusAt(tier, y0) * u;
      const y = y0 - 0.06 * u ** 3 * (1 - f); // hem droops
      pos.set([Math.sin(a) * r, y, Math.cos(a) * r], i * 3);
      nrm.set(new THREE.Vector3(Math.sin(a), 0.7, Math.cos(a)).normalize().toArray(), i * 3);
      const under = Math.min(1, Math.max(0, (f - 0.35) / 0.65)) ** 1.5; // upper part of a tier sits in the shadow of the tier above
      col.copy(dark).lerp(light, Math.min(1, u ** 3 * (0.35 + rand() * 0.65) * (1 - under))).multiplyScalar((0.3 + 0.7 * u ** 2) * (1 - 0.75 * under));
      // Optional per style: frost = share of outer, lit grains turned to snow; flecks = share of glitter grains.
      if (s.frost && u > 0.8 && under < 0.4 && rand() < s.frost) col.copy(snow).multiplyScalar(0.8 + 0.2 * rand());
      if (rand() < (s.flecks ?? 0.03)) col.lerp(snow, 0.7); // glitter flecks
      col.toArray(cols, i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    // alphaTest on a round dot keeps depth writes on, so no sorting of 90k transparent points.
    const foliage = new THREE.PointsMaterial({ size: 0.085, map: dotTexture(THREE), alphaTest: 0.5, vertexColors: true });
    foliage.onBeforeCompile = (sh) => {
      // Points are unlit; add a fixed view-space key light so the side facing the viewer stays bright as the tree turns.
      sh.vertexShader = sh.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\nvColor.rgb *= 0.45 + 0.8 * max(dot(normalize(normalMatrix * normal), normalize(vec3(0.35, 0.55, 0.75))), 0.0);',
      );
    };
    pivot.add(new THREE.Points(geo, foliage));

    // Spans y -0.068..0.162 so it shows below the drooping bottom tier; the box bottom is y -0.075.
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.23, 14), new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.9 }));
    trunk.position.y = 0.047;
    pivot.add(trunk);

    fixed.add(contactShadow(THREE, 1.3, FLOOR - 0.002)); // so the tree and track sit on the backdrop's ground

    const trainTick = buildTrain(THREE, fixed, env, RoundedBoxGeometry); // on the floor: dragging turns the tree, not the train

    // Gold sparkle spiral, 3 turns from the base to near the top.
    const spiral = Array.from({ length: 1600 }, () => {
      const t = rand();
      const y = BASE + 0.03 + t * (APEX - BASE - 0.12) + (rand() - 0.5) * 0.03;
      const a = t * Math.PI * 2 * 3 + (rand() - 0.5) * 0.12;
      const r = rEnv(y) * 1.08 + 0.02 + (rand() - 0.5) * 0.03;
      return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], color: 0xffd27a };
    });

    // Warm lights scattered on the surface, twinkling in two groups.
    const bulbs = (n, color) =>
      Array.from({ length: n }, () => {
        const y = BASE + 0.04 + rand() * (APEX - BASE - 0.1);
        const a = rand() * Math.PI * 2;
        const r = rEnv(y) * (0.9 + rand() * 0.12);
        return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], color };
      });
    const time = { value: 0 };
    pivot.add(sparkles(THREE, [...spiral, ...bulbs(70, 0xfff0c0), ...bulbs(70, 0xffc27a)], rand, time));

    return (t) => {
      time.value = t / 1000;
      trainTick(t);
    };
  });

export default function Tree3D({ style, rot, onReady }) {
  return <Three3D rot={rot} load={loadTree} build={buildFor(style)} onReady={onReady} />;
}
