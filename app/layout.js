import './site.css';

export const metadata = { title: '28데이즈랩' };

export default function Layout({ children }) {
  return <html lang="ko"><body><main className="shell">{children}</main></body></html>;
}
