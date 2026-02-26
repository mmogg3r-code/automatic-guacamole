import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Ethereum Casino Platform Blueprint',
  description: 'Production-grade centralized Ethereum casino architecture',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
