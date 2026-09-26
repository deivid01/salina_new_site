'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdminNewspaper from './AdminNewspaper';
import AdminPromotions from './AdminPromotions';
import AdminCampaigns from './AdminCampaigns';
import ThemeToggle from './ThemeToggle';
import type { AppEnvironment } from '../lib/server/environment';

const environmentLabels = {
  production: 'PRODUÇÃO',
  homologation: 'HOMOLOGAÇÃO',
  development: 'DESENVOLVIMENTO',
  unknown: 'AMBIENTE NÃO CONFIGURADO',
};

function getCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift() || '';
  return '';
}

export default function AdminDashboard({ environment }: { environment: AppEnvironment }) {
  const router = useRouter();
  const [username, setUsername] = useState('');

  useEffect(() => {
    const user = getCookie('adm_user');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user) setUsername(decodeURIComponent(user));
  }, []);

  const handleLogout = async () => {
    await fetch('/api/adm/logout', { method: 'POST' });
    router.push('/adm');
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#284C97] to-[#1DAAE7] shadow-lg">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
              <svg
                className="h-5 w-5 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
                />
              </svg>
            </div>
            <div>
              <span className="block text-sm font-bold text-white leading-tight">
                Painel Administrativo
              </span>
              <span className="block text-xs text-white/70">Salina Supermercados</span>
              <span
                aria-label={`Ambiente: ${environmentLabels[environment]}`}
                className={`mt-2 inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wide ${
                  environment === 'production'
                    ? 'border-white/40 bg-white/15 text-white'
                    : 'border-amber-300 bg-amber-100 text-amber-950'
                }`}
              >
                {environmentLabels[environment]}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            {username && (
              <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5">
                <div className="h-6 w-6 rounded-full bg-white/30 flex items-center justify-center text-xs font-bold text-white">
                  {username[0]}
                </div>
                <span className="text-sm font-medium text-white">{username}</span>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/25"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
                />
              </svg>
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8 space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Olá, {username || 'Administrador'} 👋
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Gerencie banners, ofertas em destaque, jornal e campanhas do site.
          </p>
        </div>

        <AdminNewspaper />

        <AdminPromotions kind="banner" />
        <AdminPromotions kind="offer" />

        <AdminCampaigns />
      </main>
    </div>
  );
}
