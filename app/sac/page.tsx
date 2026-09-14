'use client';

import { useState } from 'react';

const contacts = [
  { label: 'Central de Atendimento', value: '(16) 3352-7474', icon: '☎️' },
  { label: 'Horário geral', value: 'Segunda a sábado: 07:30 às 21h', icon: '🕒' },
  { label: 'Domingo', value: '07:30 às 14h', icon: '📍' },
];

const stores = ['América', 'Perimetral', 'Boraceia', 'Borborema'];

export default function SACPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const form = e.currentTarget;
    try {
      const res = await fetch('/api/sac', { method: 'POST', body: new FormData(form) });
      if (res.ok) {
        setMessage({ type: 'ok', text: 'Mensagem enviada com sucesso!' });
        form.reset();
      } else {
        setMessage({ type: 'error', text: 'Falha ao enviar. Tente novamente.' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Erro de conexão. Seus dados foram mantidos.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-10 pb-10">
      <section className="animate-fade-in-up overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-50 via-white to-gray-50 px-6 py-10 opacity-0 shadow-sm md:px-10">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
            Atendimento
          </span>
          <div className="space-y-4">
            <h1 className="text-4xl font-bold leading-tight text-gray-900 md:text-5xl">SAC</h1>
            <p className="text-lg text-gray-600">
              Envie sua mensagem e nossa equipe retorna o mais rápido possível.
            </p>
          </div>
        </div>
      </section>

      <section
        className="animate-fade-in-up grid gap-4 opacity-0 md:grid-cols-3"
        style={{ animationDelay: '100ms' }}
      >
        {contacts.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg"
          >
            <div
              className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl"
              aria-hidden="true"
            >
              {item.icon}
            </div>
            <h2 className="font-semibold text-gray-900">{item.label}</h2>
            <p className="mt-2 text-sm text-gray-600">{item.value}</p>
          </div>
        ))}
      </section>

      <section
        className="animate-fade-in-up grid gap-6 opacity-0 lg:grid-cols-[1fr_340px]"
        style={{ animationDelay: '200ms' }}
      >
        <form
          onSubmit={onSubmit}
          className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm md:p-8"
        >
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Fale com a gente</h2>
            <p className="mt-2 text-gray-600">
              Preencha os dados abaixo para registrar sua mensagem.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input name="nome" className="input" placeholder="Nome" required />
            <input name="email" type="email" className="input" placeholder="E-mail" required />
            <input name="telefone" className="input" placeholder="Telefone" />
            <input name="assunto" className="input" placeholder="Assunto" />
            <textarea
              name="mensagem"
              className="input sm:col-span-2"
              rows={5}
              placeholder="Mensagem"
              required
            />
          </div>

          {message && (
            <div
              className={`mt-4 rounded-xl px-4 py-3 text-sm ${
                message.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
              }`}
            >
              {message.text}
            </div>
          )}

          <button
            className="btn btn-primary mt-5 w-full px-6 py-3 sm:w-auto"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Enviando...' : 'Enviar mensagem'}
          </button>
        </form>

        <aside className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-gray-900">Telefones por loja</h2>
          <p className="mt-2 text-sm text-gray-600">Central única para todas as unidades.</p>

          <ul className="mt-5 space-y-3">
            {stores.map((store) => (
              <li key={store} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <div className="text-sm font-semibold text-gray-900">{store}</div>
                <a
                  href="tel:+551633527474"
                  className="mt-1 inline-flex text-sm font-medium text-blue-600 hover:text-blue-800"
                >
                  (16) 3352-7474
                </a>
              </li>
            ))}
          </ul>
        </aside>
      </section>
    </div>
  );
}
