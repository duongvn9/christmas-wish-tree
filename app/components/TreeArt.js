'use client';
import { useEffect, useState } from 'react';
import { TREE_STYLES } from '../catalog';
import Topper from './Topper';
import Icon from './Icon';
import Snowman3D, { loadSnowman } from './Snowman3D';
import Tree3D, { loadTree } from './Tree3D';
import { preloadStage } from './Three3D';

// Head start on the 3D view for pages that show it a step later. Returns a cancel function, for useEffect.
export const preload3D = (style) => preloadStage(style === 'snowman' ? loadSnowman : loadTree);

// 2D trees are painted images (public/trees/tree-<style>.webp, 3:4) fitted to the cone Tree.js's ornament math
// relies on: apex at 10% from the top, base at 87.5% with half-width 45% (hem tips reach 90%).
// three: render the three.js fir (tree page 3D view) instead.
// Topper and ornaments stay hidden (.loading) until the tree itself is on screen, so they never float on an empty stage.
// 2D snowman (tree-snowman.webp): where each arm's charm hangs, [left %, top %], viewer's left arm first like Snowman3D.
const CHARM_SPOTS = [[17.5, 44], [82.5, 43.5]];

export default function TreeArt({ style, topper = '⭐', rot, three = false, children, className = '' }) {
  const s = style === 'snowman' ? null : (TREE_STYLES.find((t) => t.id === style) ?? TREE_STYLES[0]);
  const img = three ? null : `/trees/tree-${s?.id ?? 'snowman'}.webp`;
  const [readyFor, setReadyFor] = useState(null);
  const key = `${style}|${three}`;
  const ready = readyFor === key;
  const onReady = () => setReadyFor(key);

  useEffect(() => {
    if (!img) return;
    let live = true;
    // The SVG <image> below shares the browser cache, so once this decodes the tree is visible.
    const im = new Image();
    im.src = img;
    im.decode().catch(() => {}).then(() => live && setReadyFor(key));
    return () => { live = false; };
  }, [img, key]);

  const cls = `tree-art ${ready ? '' : 'loading'} ${className}`;
  const flat = (
    <svg viewBox="0 0 300 400" aria-hidden>
      <ellipse cx="150" cy="386" rx="110" ry="10" fill="rgba(0,0,0,.3)" />
      <image href={img} width="300" height="400" />
    </svg>
  );
  if (!s) {
    const charms = topper.split(',');
    return (
      <div className={cls}>
        {three ? <Snowman3D rot={rot} onReady={onReady} charm={topper} /> : flat}
        {!three && CHARM_SPOTS.map(([left, top], i) => charms[i]?.startsWith('svg:') && (
          <span key={i} className="charm" style={{ left: `${left}%`, top: `${top}%` }}><Icon e={charms[i]} /></span>
        ))}
        {children}
      </div>
    );
  }
  return (
    <div className={cls}>
      {three ? <Tree3D style={s} rot={rot} onReady={onReady} /> : flat}
      <Topper e={topper} className="topper" />
      {children}
    </div>
  );
}
