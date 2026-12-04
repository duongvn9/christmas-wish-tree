import { Plus_Jakarta_Sans, Patrick_Hand } from 'next/font/google';
import './globals.css';
import Music from './components/Music';

const sans = Plus_Jakarta_Sans({ subsets: ['latin', 'vietnamese'], variable: '--font-sans' });
const hand = Patrick_Hand({ weight: '400', subsets: ['latin', 'vietnamese'], variable: '--font-hand' });

export const metadata = {
  title: 'Cây Lời Chúc: Cây thông Giáng Sinh ảo miễn phí',
  description: 'Tạo cây thông Giáng Sinh, chia sẻ link và nhận lời chúc từ bạn bè dưới dạng món trang trí. Mở thư vào 25/12.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi" className={`${sans.variable} ${hand.variable}`}>
      <body>{children}<Music /></body>
    </html>
  );
}
