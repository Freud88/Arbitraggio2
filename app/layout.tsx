import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CardScope — Arbitraggio Prezzi Carte',
  description: 'Confronta i prezzi delle carte su tutti i marketplace in tempo reale',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
