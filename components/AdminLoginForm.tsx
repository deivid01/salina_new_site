'use client';

import { useState } from 'react';
import ThemeToggle from './ThemeToggle';
import { useRouter } from 'next/navigation';

export default function AdminLoginForm({ users }: { users: string[] }) {
  const colors = ['bg-[#284C97]', 'bg-[#1DAAE7]', 'bg-[#E02D30]'];
  const USERS = users.map((name, index) => ({
    name,
    initials: name.slice(0, 2).toUpperCase(),
    color: colors[index % colors.length],
  }));
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedUser) {
      setError('Selecione um usuário para continuar.');
      return;
    }
    if (!password) {
      setError('Digite a senha para continuar.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/adm/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: selectedUser, password }),
      });

      if (res.ok) {
        router.push('/adm/dashboard');
      } else {
        const data = await res.json();
        setError(data.error || 'Erro ao fazer login');
      }
    } catch {
      setError('Erro de conexão. Tente novamente.');
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a2f5e] via-[#284C97] to-[#1DAAE7] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-4 flex justify-end">
          <ThemeToggle />
        </div>
        {/* Card principal */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#284C97] to-[#1DAAE7] px-8 py-7 text-center">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 mb-3">
              <svg
                className="h-9 w-9 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
                />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-white">Painel Administrativo</h1>
            <p className="text-sm text-white/70 mt-1">Salina Supermercados</p>
          </div>

          <form onSubmit={handleLogin} className="px-8 py-7 space-y-6">
            {/* Seleção de usuário */}
            <div>
              <p className="text-sm font-semibold text-slate-700 mb-4">Selecione seu usuário</p>
              <div className="grid grid-cols-3 gap-3">
                {USERS.map((user) => (
                  <button
                    key={user.name}
                    type="button"
                    onClick={() => {
                      setSelectedUser(user.name);
                      setError('');
                    }}
                    className={`group flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-all duration-150 ${
                      selectedUser === user.name
                        ? 'border-[#284C97] bg-[#284C97]/5 shadow-md'
                        : 'border-slate-100 bg-slate-50 hover:border-[#284C97]/30 hover:bg-[#284C97]/5'
                    }`}
                  >
                    <div
                      className={`h-12 w-12 rounded-full ${user.color} flex items-center justify-center text-sm font-bold text-white shadow-sm transition-transform group-hover:scale-105 ${
                        selectedUser === user.name ? 'scale-110 shadow-md' : ''
                      }`}
                    >
                      {user.initials}
                    </div>
                    <span
                      className={`text-xs font-semibold transition-colors ${
                        selectedUser === user.name ? 'text-[#284C97]' : 'text-slate-600'
                      }`}
                    >
                      {user.name}
                    </span>
                    {selectedUser === user.name && (
                      <div className="h-1.5 w-1.5 rounded-full bg-[#284C97]" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Campo de senha */}
            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-2">
                Senha
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm text-slate-900 placeholder-slate-400 transition focus:border-[#284C97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#284C97]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-slate-700"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? (
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Mensagem de erro */}
            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                <svg
                  className="h-4 w-4 flex-shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                  />
                </svg>
                {error}
              </div>
            )}

            {/* Botão de login */}
            <button
              type="submit"
              disabled={loading || !selectedUser || !password}
              className="w-full rounded-xl bg-gradient-to-r from-[#284C97] to-[#1DAAE7] py-3.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Entrando...
                </span>
              ) : (
                'Entrar'
              )}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-white/50">
          Salina Supermercados © {new Date().getFullYear()} — Acesso restrito
        </p>
      </div>
    </div>
  );
}
