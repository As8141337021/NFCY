import type { Metadata, Viewport } from 'next';
import { Space_Grotesk, Manrope, JetBrains_Mono } from 'next/font/google';
import { env } from '@/lib/env';
import { ToastProvider } from '@/components/Toast';
import './globals.css';
import './app.css';

const display = Space_Grotesk({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
  display: 'swap',
});
const body = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
  display: 'swap',
});
const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: {
    default: 'Kagzi. Your digital identity. One tap away.',
    template: '%s · Kagzi',
  },
  description:
    'One NFC card that opens your whole profile. Contact, business, socials, products and location, shared in one tap and changed from your phone. Cards from ₹499.',
  openGraph: {
    type: 'website',
    siteName: 'Kagzi',
    url: env.appUrl,
  },
  twitter: { card: 'summary_large_image' },
  icons: { icon: "/images/kagzi/mark.png" },
};

export const viewport: Viewport = {
  themeColor: '#090B10',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="lit">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
