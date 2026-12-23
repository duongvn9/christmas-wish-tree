import Link from 'next/link';
import { TREE_STYLES } from './catalog';
import Scene from './components/Scene';
import TreeArt from './components/TreeArt';
import Icon from './components/Icon';
import Arrow from './components/Arrow';
import PageFade from './components/PageFade';
import { getSession } from '../lib/session';

const SAMPLE = [['svg:reindeer', 52, 30], ['svg:ornament-red', 60, 26], ['svg:gingerbread-man', 48, 66], ['svg:jingle-bell', 68, 70]];

export default async function Home() {
  const me = await getSession();
  return (
    <PageFade>
      <div className="home">
        <header className="home-head">
          <Link href="/" className="brand"><Icon e="🎄" className="brand-icon" /> <span>Cây Lời Chúc</span></Link>
          <Link href={me ? '/me' : '/create?next=/me'} className="head-link">
            {me?.picture && <img src={me.picture} alt="" className="me-avatar sm" referrerPolicy="no-referrer" />}
            {me ? 'Cây của tôi' : 'Đăng nhập'}
          </Link>
        </header>
        <section className="hero">
          <span className="badge">✦ Cây lời chúc · Mở thư ngày 25/12</span>
          <h1>Tạo cây thông Giáng Sinh ảo miễn phí</h1>
          <p className="lead">Trang trí cây thông của bạn, chia sẻ link và nhận lời chúc từ bạn bè dưới dạng món trang trí. Mở thư vào đêm Giáng Sinh.</p>
          <div className="hero-preview">
            <Scene scene="pines">
              <TreeArt style="forest" topper="⭐" rot={0} three className="preview-tree">
                {SAMPLE.map(([e, top, left]) => (
                  <span key={e} className="orn static" style={{ top: `${top}%`, left: `${left}%` }}><Icon e={e} className="e" /></span>
                ))}
              </TreeArt>
            </Scene>
          </div>
          <nav className="style-pills" aria-label="Chọn kiểu cây">
            {TREE_STYLES.map((s) => (
              <Link key={s.id} href={`/create?style=${s.id}`} prefetch={false}>
                <i style={{ background: s.light }} />
                {s.name}
              </Link>
            ))}
          </nav>
          <Link href="/create" className="btn btn-red">Tạo cây của tôi <Arrow /></Link>
        </section>
        <section className="how">
          <h2>Cách hoạt động</h2>
          <ol>
            <li><b>1</b> Tạo cây: đặt tên, chọn kiểu cây, đỉnh cây và phông nền.</li>
            <li><b>2</b> Gửi link cho bạn bè qua Messenger, Zalo, Instagram…</li>
            <li><b>3</b> Bạn bè viết lời chúc và treo một món trang trí lên cây.</li>
            <li><b>4</b> Đêm 25/12, mở cây và đọc tất cả lời chúc riêng tư.</li>
          </ol>
        </section>
        <footer className="credits">
          Mô hình người tuyết 3D: <a href="https://sketchfab.com/3d-models/snowman-low-poly-1390c6cae6b34933a06a88502e284236">“Snowman - Low Poly”</a> của Bharad,{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Icon: Microsoft Fluent Emoji (MIT), <a href="https://github.com/kangchainx/github-christmas-kit">GitHub Christmas Kit</a> (MIT).
        </footer>
      </div>
    </PageFade>
  );
}
