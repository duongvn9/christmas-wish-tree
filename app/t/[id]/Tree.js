'use client';
import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import { addWish } from '../../actions';
import { ORNAMENTS } from '../../ornaments';

// Evenly spread spot inside the tree triangle (percent of the tree box) for the i-th wish (R2 low-discrepancy sequence).
function spot(i) {
  const a = (0.5 + (i + 1) * 0.7548776662) % 1;
  const b = (0.5 + (i + 1) * 0.5698402910) % 1;
  const y = 22 + Math.sqrt(a) * 62; // 22%..84% from top; sqrt puts more where the tree is wider
  const half = ((y - 8) / 80) * 40; // triangle half-width grows downward
  return { top: `${y}%`, left: `${50 + (b * 2 - 1) * half * 0.85}%` };
}

export default function Tree({ tree, wishes }) {
  const [open, setOpen] = useState(null); // wish being read
  const [writing, setWriting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [state, action, pending] = useActionState(addWish.bind(null, tree.id), null);

  useEffect(() => {
    if (state?.ok) setWriting(false);
  }, [state]);

  const share = async () => {
    await navigator.clipboard.writeText(location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="center">
      <h1>Cây của {tree.name}</h1>
      <p className="muted">{wishes.length} lời chúc</p>

      <div className="tree">
        <svg viewBox="0 0 200 260" aria-hidden>
          <polygon points="100,20 40,110 160,110" fill="#1f7a3a" />
          <polygon points="100,60 25,170 175,170" fill="#1a6b33" />
          <polygon points="100,110 10,230 190,230" fill="#155c2b" />
          <rect x="88" y="230" width="24" height="25" fill="#6b3e1f" />
          <text x="100" y="28" fontSize="28" textAnchor="middle">⭐</text>
        </svg>
        {wishes.map((w, i) => (
          <button key={w.id} className="ornament" style={spot(i)} onClick={() => setOpen(w)} aria-label={`Lời chúc từ ${w.author}`}>
            {w.ornament}
          </button>
        ))}
      </div>

      <div className="row">
        <button onClick={() => setWriting(true)}>Gửi lời chúc ✉️</button>
        <button className="ghost" onClick={share}>{copied ? 'Đã copy link!' : 'Copy link chia sẻ 🔗'}</button>
      </div>
      <Link href="/" className="muted">Tạo cây của tôi</Link>

      {open && (
        <div className="modal" onClick={() => setOpen(null)}>
          <div className="card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="big">{open.ornament}</div>
            <p className="message">{open.message}</p>
            <p className="muted">— {open.author}</p>
            <button onClick={() => setOpen(null)} autoFocus>Đóng</button>
          </div>
        </div>
      )}

      {writing && (
        <div className="modal" onClick={() => setWriting(false)}>
          <form className="card stack" role="dialog" aria-modal="true" action={action} onClick={(e) => e.stopPropagation()}>
            <h2>Treo lời chúc lên cây</h2>
            <div className="picker">
              {ORNAMENTS.map((o, i) => (
                <label key={o}>
                  <input type="radio" name="ornament" value={o} defaultChecked={i === 0} />
                  <span>{o}</span>
                </label>
              ))}
            </div>
            <input name="author" placeholder="Tên của bạn" maxLength={40} required autoFocus />
            <textarea name="message" placeholder="Lời chúc..." maxLength={500} rows={4} required />
            {state?.error && <p className="error">{state.error}</p>}
            <div className="row">
              <button type="button" className="ghost" onClick={() => setWriting(false)}>Huỷ</button>
              <button disabled={pending}>{pending ? 'Đang gửi...' : 'Treo lên cây'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
