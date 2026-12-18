import Link from 'next/link';
import BrandWord from '@/components/BrandWord';

export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <img src="/images/kagzi/mark.png" width={size} height={size} alt="" style={{ borderRadius: 5 }} />
  );
}

export default function AuthShell({
  title,
  lede,
  children,
  footer,
}: {
  title: string;
  lede?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <>
      <div className="env" aria-hidden="true">
        <div className="env-glow" />
        <div className="env-grain" />
      </div>
      <main className="center-page" id="main">
        <div style={{ width: '100%', maxWidth: 440 }}>
          <Link href="/" className="brand" style={{ marginBottom: 28, display: 'inline-flex' }}>
            <BrandWord />
          </Link>

          <div className="card">
            <h1 style={{ fontSize: '1.55rem', letterSpacing: '-.03em' }}>{title}</h1>
            {lede ? (
              <p className="muted" style={{ marginTop: 10, marginBottom: 24, fontSize: '.95rem' }}>
                {lede}
              </p>
            ) : (
              <div style={{ height: 20 }} />
            )}
            {children}
          </div>

          {footer ? (
            <p className="muted small" style={{ marginTop: 20, textAlign: 'center' }}>
              {footer}
            </p>
          ) : null}
        </div>
      </main>
    </>
  );
}
