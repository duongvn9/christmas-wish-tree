import './globals.css';

export const metadata = {
  title: 'Cây Thông Lời Chúc',
  description: 'Tạo cây thông Giáng Sinh và nhận lời chúc từ bạn bè',
};

const flakes = Array.from({ length: 30 }, (_, i) => i);

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body>
        <div className="snow" aria-hidden>
          {flakes.map((i) => (
            <span
              key={i}
              style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.7) % 10}s`, animationDuration: `${8 + (i % 7)}s` }}
            >
              ❄
            </span>
          ))}
        </div>
        <main>{children}</main>
      </body>
    </html>
  );
}
