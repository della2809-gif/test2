import './wellset.css';

export const metadata = { title: 'WELLSET · 웰셋' };

export default function Layout({ children }) {
  return <html lang="ko"><body><main className="shell">{children}</main></body></html>;
}
