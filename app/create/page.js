import { getSession } from '../../lib/session';
import WizardHeader from '../components/WizardHeader';
import GoogleSignIn from '../components/GoogleSignIn';
import CreateWizard from './CreateWizard';

export const metadata = { title: 'Cây mới · Cây Lời Chúc' };

// Owning a tree needs an account (open it as owner on any device); friends write wishes without one.
export default async function CreatePage({ searchParams }) {
  const { style } = await searchParams;
  const me = await getSession();
  if (!me) {
    return (
      <div className="wizard">
        <WizardHeader title="Cây mới" step={0} total={4} closeHref="/" />
        <div className="wiz-body sign-in">
          <h2 className="step-title">Đăng nhập để tạo cây</h2>
          <p className="muted center-text">Cây gắn với tài khoản Google của bạn: mở trên máy nào cũng là chủ cây và đọc được thư. Bạn bè viết lời chúc thì không cần đăng nhập.</p>
          <GoogleSignIn />
        </div>
      </div>
    );
  }
  return <CreateWizard initialStyle={style} initialName={me.name?.slice(0, 30) ?? ''} />;
}
