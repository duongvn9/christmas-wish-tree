'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Scene from '../../components/Scene';
import TreeArt from '../../components/TreeArt';
import Icon from '../../components/Icon';
import Pencil from '../../components/Pencil';
import LinkIcon from '../../components/LinkIcon';
import Arrow from '../../components/Arrow';

const PER_PAGE = 12;
// Shapes in % of the art box. halfAt(top) = half-width (% of box width) of the silhouette at that height (% of box height).
// Cone (see TreeArt): apex top 10%, base top 87.5%, base half-width 45%.
const halfCone = (top) => Math.max(0, ((top - 10) / 77.5) * 45);
// Snowman (see Snowman3D framing): head, middle and bottom balls as [center top %, radius in % of box height], box is 3:4.
const BALLS = [[34, 10], [54, 12], [77, 19.5]];
const halfSnowman = (top) => Math.max(...BALLS.map(([cy, r]) => Math.sqrt(Math.max(0, r * r - (top - cy) ** 2)) / 0.75));

const slots = (rows, halfAt, spread) =>
  rows.flatMap(([top, n]) => {
    const half = halfAt(top) * spread;
    return Array.from({ length: n }, (_, k) => ({ top, left: n === 1 ? 50 : 50 - half + (2 * half * k) / (n - 1), z: 1 }));
  });

const SHAPES = {
  // 2D slots: 12 per page in rows of 1, 3, 4, 4. top3d maps f∈[0,1) to a height on the surface.
  tree: { halfAt: halfCone, slots: slots([[30, 1], [47, 3], [63, 4], [78, 4]], halfCone, 0.72), top3d: (f) => 10 + (0.2 + f * 0.72) * 77.5 },
  snowman: {
    halfAt: halfSnowman,
    slots: slots([[52, 2], [63, 3], [75, 4], [87, 3]], halfSnowman, 0.95), // 2D keeps the face clear
    top3d: (f) => (f < 0.15 ? 30 + (f / 0.15) * 8 : 48 + ((f - 0.15) / 0.85) * 42), // 15% on the head, rest on the body
  },
};

// 3D: ornament i on the surface, height/angle from the 2D R2 sequence so they spread evenly; z is depth (-1 back .. 1 front).
function onSurface(shape, i, rot) {
  const top = shape.top3d((0.5 + (i + 1) * 0.7548776662) % 1);
  const a = ((0.5 + (i + 1) * 0.569840291) % 1) * 2 * Math.PI + rot;
  return { top, left: 50 + Math.sin(a) * shape.halfAt(top) * 0.95, z: Math.cos(a) };
}

export default function Tree({ tree, wishes, isOwner, signedIn, initialView, sent }) {
  const [view, setView] = useState(initialView);
  const [page, setPage] = useState(0);
  const [rot, setRot] = useState(0);
  const [open, setOpen] = useState(null);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState(sent ? 'Đã treo lời chúc lên cây! 🎄' : '');
  const drag = useRef({ active: false, moved: false, x: 0 });
  const pages = Math.max(1, Math.ceil(wishes.length / PER_PAGE));
  const shown = view === '2d' ? wishes.slice(page * PER_PAGE, (page + 1) * PER_PAGE) : wishes;
  const wishHref = `/t/${tree.id}/wish`;
  const isSnowman = tree.style === "snowman";
  const shape = SHAPES[isSnowman ? "snowman" : "tree"];

  useEffect(() => {
    if (sent) history.replaceState(null, '', location.pathname + location.search.replace(/[?&]sent=1/, ''));
  }, [sent]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && (setOpen(null), setMenu(false));
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  // Slow auto-turn in 3D, paused while dragging.
  useEffect(() => {
    if (view !== '3d' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf;
    let last = performance.now();
    const tick = (t) => {
      if (!drag.current.active) setRot((r) => r + (t - last) * 0.00025);
      last = t;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  const onPointerDown = (e) => {
    drag.current.moved = false; // a 3D drag must not swallow later 2D clicks
    if (view !== '3d') return;
    drag.current = { active: true, moved: false, x: e.clientX, total: 0 };
    const move = (ev) => {
      const dx = ev.clientX - drag.current.x;
      drag.current.x = ev.clientX;
      drag.current.total += Math.abs(dx);
      if (drag.current.total > 6) drag.current.moved = true;
      setRot((r) => r + dx * 0.012);
    };
    const up = () => {
      drag.current.active = false;
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  };

  const switchView = (v) => {
    setView(v);
    setPage(0);
    history.replaceState(null, '', v === '2d' ? '?view=2d' : location.pathname);
  };

  const copy = async (text, msg) => {
    setMenu(false);
    try {
      await navigator.clipboard.writeText(text);
      setToast(msg);
    } catch {
      prompt('Copy link này:', text);
    }
  };
  const shareLink = () => copy(`${location.origin}/t/${tree.id}`, 'Đã copy link! Gửi cho bạn bè nhé 💌');

  return (
    <div className="tree-page">
      <Scene scene={tree.scene}>
        <header className="topbar">
          <div className="topbar-l">
            <Link href="/" className="icon-btn bare" aria-label="Trang chủ"><Arrow dir="left" /></Link>
            <div className="owner-pill">
              <span className="avatar" aria-hidden><Icon e="🎄" /></span>
              <span className="nm">{tree.name}</span>
              <span className="count" aria-label={`${wishes.length} lời chúc`}>💌 {wishes.length}</span>
            </div>
          </div>
          <div className="menu-wrap">
            <button className="icon-btn" aria-label="Tuỳ chọn" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <circle cx="12" cy="12" r="9.6667" />
                <path d="M12 17V12.3333C12 11.9652 11.7014 11.6666 11.3333 11.6666H10.3333" />
                <circle cx="12" cy="7.6666" r="1.3333" fill="currentColor" stroke="none" />
              </svg>
            </button>
            {menu && (
              <div className="menu">
                <button onClick={shareLink} className="menu-edit"><LinkIcon /> Copy link chia sẻ</button>
                {isOwner && <Link href={`/t/${tree.id}/edit`} className="menu-edit"><Pencil /> Chỉnh sửa cây</Link>}
                {signedIn &&<Link href="/me">🎄 Cây của tôi</Link>}
                <Link href="/create">✨ Tạo cây mới</Link>
              </div>
            )}
          </div>
        </header>

        <div className="view-toggle" role="group" aria-label="Chế độ xem">
          <button aria-pressed={view === '2d'} onClick={() => switchView('2d')}>2D</button>
          <button aria-pressed={view === '3d'} onClick={() => switchView('3d')}>3D</button>
        </div>

        <div className={`stage v${view}`} onPointerDown={onPointerDown}>
          <TreeArt style={tree.style} topper={tree.topper} rot={view === "3d" ? rot : 0} three={view === "3d"}>
            {shown.map((w, i) => {
              const p = view === "2d" ? shape.slots[i] : onSurface(shape, i, rot);
              return (
                <button
                  key={w.id}
                  className={`orn${view === '3d' && p.z < 0.5 ? ' side' : ''}`}
                  // Behind the trunk (z<-0.15) goes under the tree SVG (z-index 2); front ones stack by depth.
                  style={{ top: `${p.top.toFixed(2)}%`, left: `${p.left.toFixed(2)}%`, zIndex: p.z < -0.15 ? 1 : 3 + Math.round(p.z * 10), '--k': view === '3d' ? (0.7 + 0.3 * ((p.z + 1) / 2)).toFixed(3) : 1 }}
                  tabIndex={p.z < -0.15 ? -1 : 0}
                  onClick={() => !drag.current.moved && setOpen(w)}
                  aria-label={`Lời chúc từ ${w.author}`}
                >
                  {/* The shadow sits behind the animated SVG as a ready-made image, only shown in 3D (.v3d in globals.css). */}
                  <Icon e={w.ornament} className="e" style={{ '--shadow': `url(/ornaments/shadows/${w.ornament.slice(4)}.webp)` }} />
                  <span className="lbl">{w.author}</span>
                </button>
              );
            })}
          </TreeArt>
        </div>

        {view === '2d' && pages > 1 && (
          <>
            <button className="icon-btn pager prev" aria-label="Trang trước" disabled={page === 0} onClick={() => setPage(page - 1)}><Arrow dir="left" /></button>
            <button className="icon-btn pager next" aria-label="Trang sau" disabled={page === pages - 1} onClick={() => setPage(page + 1)}><Arrow /></button>
          </>
        )}

        <div className="bottom">
          <span className="hint">
            {wishes.length === 0
              ? isOwner ? 'Cây còn trống: gửi link cho bạn bè nhé!' : 'Hãy là người đầu tiên treo lời chúc!'
              : view === '3d' ? 'Kéo để xoay' : `Trang ${page + 1}/${pages}`}
          </span>
          <div className="actions">
            {isOwner ? (
              <button className="btn btn-red" onClick={shareLink}>Mời bạn bè <LinkIcon /></button>
            ) : (
              <>
                <Link href={wishHref} className="btn btn-red">Gửi lời chúc <Arrow /></Link>
                <Link href="/create" className="btn btn-dark">🎄 Tạo cây</Link>
              </>
            )}
          </div>
        </div>
      </Scene>

      {toast && <div className="toast" role="status">{toast}</div>}

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label={`Lời chúc từ ${open.author}`} onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn bare close" onClick={() => setOpen(null)} aria-label="Đóng" autoFocus>✕</button>
            <Icon e={open.ornament} className="big" />
            <p className="from">Từ {open.author}</p>
            {open.message ? (
              <div className="letter">{open.message}</div>
            ) : (
              <>
                <div className="lock" aria-hidden>🔒</div>
                <h2>{isOwner ? 'Thư sẽ mở vào ngày 25/12' : `Chỉ ${tree.name} đọc được`}</h2>
                <p className="sub">{isOwner ? 'Quay lại vào đêm Giáng Sinh để đọc nhé.' : 'Người viết để thư này ở chế độ riêng tư.'}</p>
              </>
            )}
            {!isOwner && <Link href={wishHref} className="btn btn-red btn-block">Gửi lời chúc của bạn</Link>}
          </div>
        </div>
      )}
    </div>
  );
}
