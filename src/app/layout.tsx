import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NinesiX - 점검',
  description: 'NinesiX 점검 순서',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
