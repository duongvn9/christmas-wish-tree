'use client';
import { useEffect, useRef } from 'react';

// Shared three.js stage for the 3D tree styles. In the 3:4 art box the camera frames world y -0.075..1.175,
// so world y maps to box top% = (1.175 - y) / 1.25 * 100. Tree.js's ornament profiles rely on this.
// The canvas overflows the box by SPILL below and on each side (see .three3d in globals.css) so the train's track fits.
const SPILL = 0.1;
// load() fetches what the model needs (addons, files), at the same time as three itself; its result is build's 5th argument.
// build(THREE, pivot, fixed, env, loaded) adds the model to pivot (turns with rot) or fixed (does not), and may return tick(t).
// onReady fires once the first frame is on screen (TreeArt keeps ornaments hidden until then).
const loadStage = () => Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')]);

// Fetch the 3D code (and model) ahead of time, once the browser is idle, so the first 3D view shows up sooner.
export function preloadStage(load) {
  const run = () => Promise.all([loadStage(), load()]).catch(() => {}); // only a head start: Three3D loads and handles errors itself
  if (!window.requestIdleCallback) { // Safari
    const id = setTimeout(run, 200);
    return () => clearTimeout(id);
  }
  const id = requestIdleCallback(run, { timeout: 2000 });
  return () => cancelIdleCallback(id);
}

export default function Three3D({ rot, load, build, onReady }) {
  const box = useRef(null);
  const rotRef = useRef(rot);
  rotRef.current = rot;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    let renderer;
    let pivot;
    let fixed;
    let env;
    let ro;
    let io;
    let disposed = false;
    // renderer.dispose() frees none of these; without this every 2D/3D switch leaks GPU memory.
    const free = () =>
      [pivot, fixed].forEach((g) => g?.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material ?? []].flat()) {
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
          m.dispose();
        }
      }));
    (async () => {
      const [[THREE, { RoomEnvironment }], loaded] = await Promise.all([loadStage(), load()]);
      if (disposed) return;
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      // Reflection map for glossy parts (the train); materials opt in via envMap, so the tree and snowman look unchanged.
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      env = pmrem.fromScene(room, 0.04).texture;
      room.dispose();
      pmrem.dispose();

      pivot = new THREE.Group();
      fixed = new THREE.Group();
      const tick = await build(THREE, pivot, fixed, env, loaded);
      if (disposed) return free(); // unmounted while building; cleanup already disposed the renderer and env
      const el = box.current;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x5a7090, 2.4));
      const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
      sun.position.set(2, 4, 5);
      scene.add(sun);
      scene.add(pivot, fixed);

      // Narrow fov from far away: little perspective, so the near side of the tree's hem stays in frame
      // and the flat ornament overlay lines up with the surface.
      const FOV = 12;
      // Same scale as an unspilled 1.25-tall view at FOV, just a taller frame whose center sits lower.
      const dist = 0.625 / Math.tan((FOV / 2) * (Math.PI / 180));
      const height = 1.25 * (1 + SPILL);
      const cy = 1.175 - height / 2;
      const camera = new THREE.PerspectiveCamera((2 * Math.atan(height / 2 / dist) * 180) / Math.PI, 3 / 4, 0.1, 100);
      camera.position.set(0, cy, dist);
      camera.lookAt(0, cy, 0);

      const resize = () => {
        renderer.setSize(el.clientWidth, el.clientHeight);
        camera.aspect = el.clientWidth / el.clientHeight;
        camera.updateProjectionMatrix();
      };
      resize();
      ro = new ResizeObserver(resize);
      ro.observe(el);

      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const start = performance.now();
      const frame = (t) => {
        // Follow the page's rotation when given (tree page), otherwise spin slowly on its own (previews).
        pivot.rotation.y = rotRef.current ?? (still ? 0 : (t - start) * 0.0004);
        if (!still) tick?.(t);
        renderer.render(scene, camera);
      };
      renderer.setAnimationLoop(frame);
      // No drawing while scrolled out of view. Motion is a function of the clock, so it resumes as if it never stopped.
      io = new IntersectionObserver((entries) => renderer.setAnimationLoop(entries.at(-1).isIntersecting ? frame : null), { rootMargin: '100px' });
      io.observe(el);
      requestAnimationFrame(() => !disposed && readyRef.current?.());
    })().catch(() => !disposed && readyRef.current?.()); // no WebGL etc.: still show the ornaments
    return () => {
      disposed = true;
      renderer?.setAnimationLoop(null);
      ro?.disconnect();
      io?.disconnect();
      free();
      env?.dispose();
      renderer?.dispose();
      renderer?.domElement.remove();
    };
  }, [load, build]);

  return <div ref={box} className="three3d" aria-hidden />;
}
