import Link from 'next/link';
import { unsubscribe } from '../actions';
import { unsubscribeUid } from '../../lib/session';

export const metadata = { title: 'Tắt thông báo · Cây Lời Chúc' };

export default async function Unsubscribe({ searchParams }) {
  const { t, done } = await searchParams;
  const valid = !done && (await unsubscribeUid(t));
  return (
    <div className="me-page">
      <h1 className="step-title">{done ? 'Đã tắt email thông báo' : valid ? 'Tắt email thông báo?' : 'Link không hợp lệ'}</h1>
      <p className="muted center-text">
        {done || !valid ? 'Bạn có thể bật hoặc tắt lại trong trang Cây của tôi.' : 'Bạn sẽ không nhận email khi có lời chúc mới nữa.'}
      </p>
      {valid && (
        <form action={unsubscribe}>
          <input type="hidden" name="t" value={t} />
          <button className="btn btn-red btn-block">Tắt thông báo</button>
        </form>
      )}
      <Link href="/me" className="btn btn-dark btn-block">Cây của tôi</Link>
    </div>
  );
}
