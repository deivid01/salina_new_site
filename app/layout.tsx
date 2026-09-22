import './globals.css';
import { themeScript } from '../lib/theme';
import ConditionalLayout from '../components/ConditionalLayout';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Salina Supermercados',
  description: 'Site institucional do Salina Supermercados',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-br" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900" suppressHydrationWarning>
        <ConditionalLayout>{children}</ConditionalLayout>
      </body>
    </html>
  );
}
