import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import strings from '../constant/en-us.json';
import './globals.css';

export const metadata: Metadata = { title: strings.appTitle };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
