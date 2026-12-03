import { createTree } from './actions';

export default function Home() {
  return (
    <div className="card center">
      <h1>🎄 Cây Thông Lời Chúc</h1>
      <p>Tạo cây thông của bạn, gửi link cho bạn bè để họ treo lời chúc lên cây.</p>
      <form action={createTree} className="stack">
        <input name="name" placeholder="Tên của bạn" maxLength={40} required />
        <button>Tạo cây của tôi</button>
      </form>
    </div>
  );
}
