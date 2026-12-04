'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { googleIdToken } from '../../lib/firebase';
import { signIn } from '../actions';

const G = (
  <svg viewBox="0 0 48 48" aria-hidden className="g-logo">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

// Signs in with Google, then refreshes (or goes to `next`) so server components see the new session.
export default function GoogleSignIn({ next, label = 'Đăng nhập với Google', className = 'btn btn-light btn-block' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const go = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await signIn(await googleIdToken());
      if (res?.error) throw new Error(res.error);
      if (next) router.push(next);
      router.refresh();
    } catch (e) {
      // Closing the popup is not an error worth showing.
      if (e?.code !== 'auth/popup-closed-by-user' && e?.code !== 'auth/cancelled-popup-request') {
        setError(e?.code === 'auth/popup-blocked'
          ? 'Trình duyệt đã chặn cửa sổ đăng nhập. Hãy cho phép popup, hoặc mở trang bằng Chrome/Safari.'
          : e?.message?.startsWith('Đăng nhập') ? e.message : 'Đăng nhập không thành công, thử lại nhé.');
      }
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className={className} onClick={go} disabled={busy}>
        {G} {busy ? 'Đang đăng nhập…' : label}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </>
  );
}
