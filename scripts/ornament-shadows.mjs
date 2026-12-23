// Paints public/ornaments/shadows/<name>.webp for every ornament SVG. Run it again after adding or changing one:
//   npx -y -p playwright node scripts/ornament-shadows.mjs   (first time: npx playwright install chromium)
// The ornaments are animated, so each shadow is the average over 12 s of the CSS shadow used elsewhere (.orn .e in globals.css).
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SIZE = 38; // CSS px, about what an ornament measures in the 3D view
const PAD = SIZE * 0.4; // must match the padding of .stage.v3d .orn .e
const BOX = SIZE + 2 * PAD;
const SAMPLES = 40;
// npx -p puts the package on PATH only, so look it up from there.
const bin = (process.env.PATH ?? '').split(path.delimiter).filter((d) => d.endsWith(path.join('node_modules', '.bin'))).map((d) => path.join(d, '..', 'x.js'));
const playwright = [import.meta.url, ...bin].map((from) => { try { return createRequire(from)('playwright'); } catch { return null; } }).find(Boolean);
if (!playwright) throw new Error('Playwright not found, see the command at the top of this file');

const dir = new URL('../public/ornaments/', import.meta.url);
const names = readdirSync(dir).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4));
const svgs = names.map((n) => readFileSync(new URL(`${n}.svg`, dir), 'utf8'));

const browser = await playwright.chromium.launch();
const page = await browser.newPage({ viewport: { width: Math.ceil(BOX * 8), height: Math.ceil(BOX * Math.ceil(names.length / 8)) }, deviceScaleFactor: 3 });
// Each SVG sits far left of its cell and throws its shadow back into it, so only the shadow is seen.
await page.setContent('<style>body{margin:0;overflow:hidden}</style>');
await page.evaluate(({ svgs, SIZE, PAD, BOX }) => {
  window.cells = svgs.map((svg, i) => {
    const el = document.body.appendChild(document.createElement('div'));
    el.style.cssText = `position:absolute;left:${(i % 8) * BOX + PAD - 2000}px;top:${Math.floor(i / 8) * BOX + PAD}px;width:${SIZE}px;height:${SIZE}px;filter:drop-shadow(2000px 3px 4px rgba(0,0,0,.4))`;
    const root = el.attachShadow({ mode: 'open' }); // the files reuse gradient ids
    root.innerHTML = svg;
    const s = root.querySelector('svg');
    s.style.cssText = 'display:block;width:100%;height:100%;overflow:hidden';
    s.pauseAnimations();
    return s;
  });
}, { svgs, SIZE, PAD, BOX });

const shots = [];
for (let i = 0; i < SAMPLES; i++) {
  await page.evaluate((t) => window.cells.forEach((s) => s.setCurrentTime(t)), 5 + (i * 12) / SAMPLES);
  shots.push((await page.screenshot({ omitBackground: true })).toString('base64'));
}
const files = await page.evaluate(async ({ shots, count, BOX }) => {
  let sum;
  let w;
  for (const s of shots) {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
    const c = new OffscreenCanvas((w = img.width), img.height).getContext('2d');
    c.drawImage(img, 0, 0);
    const d = c.getImageData(0, 0, w, img.height).data;
    sum ??= new Float32Array(d.length / 4);
    for (let i = 0; i < sum.length; i++) sum[i] += d[i * 4 + 3] / shots.length;
  }
  const out = [];
  const n = Math.round(BOX * 3);
  for (let i = 0; i < count; i++) {
    const cv = new OffscreenCanvas(n, n);
    const c = cv.getContext('2d');
    const px = c.createImageData(n, n);
    const x0 = Math.round((i % 8) * BOX * 3);
    const y0 = Math.round(Math.floor(i / 8) * BOX * 3);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px.data[(y * n + x) * 4 + 3] = Math.round(sum[(y0 + y) * w + x0 + x] ?? 0);
    c.putImageData(px, 0, 0);
    const b = new Uint8Array(await (await cv.convertToBlob({ type: 'image/webp', quality: 0.9 })).arrayBuffer());
    out.push(btoa(String.fromCharCode(...b)));
  }
  return out;
}, { shots, count: names.length, BOX });
await browser.close();

mkdirSync(new URL('shadows/', dir), { recursive: true });
names.forEach((n, i) => writeFileSync(new URL(`shadows/${n}.webp`, dir), Buffer.from(files[i], 'base64')));
console.log(`${names.length} shadows written`);
