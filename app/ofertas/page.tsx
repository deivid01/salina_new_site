import Link from 'next/link';
import { LINKS } from '../../lib/links';
import CurrentWeeklyJournal from '../../components/CurrentWeeklyJournal';

export const dynamic = 'force-dynamic';

export default function OfertasPage() {
  return (
    <div className="space-y-10 pb-10">
      <section className="animate-fade-in-up overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-50 via-white to-gray-50 px-6 py-10 opacity-0 shadow-sm md:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-4">
            <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
              Ofertas da semana
            </span>
            <div>
              <h1 className="text-4xl font-bold leading-tight text-gray-900 md:text-5xl">
                Ofertas Salina
              </h1>
              <p className="mt-3 text-lg text-gray-600">
                Confira os produtos e as condições no jornal desta semana.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={LINKS.whatsappOfertas}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary px-6 py-3 text-center"
            >
              Receber no WhatsApp
            </a>
            <Link href="/jornal" className="btn btn-ghost px-6 py-3 text-center">
              Abrir jornal
            </Link>
          </div>
        </div>
      </section>

      <CurrentWeeklyJournal />

      <section
        className="animate-fade-in-up grid gap-4 opacity-0 md:grid-cols-3"
        style={{ animationDelay: '200ms' }}
      >
        {[
          ['Jornal semanal', 'Consulte o jornal atualizado em poucos cliques.', '📄'],
          ['WhatsApp', 'Receba avisos de ofertas direto no celular.', '💬'],
          ['Delivery', 'Compre online e receba em casa com praticidade.', '🚚'],
        ].map(([title, description, icon]) => (
          <div
            key={title}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg"
          >
            <div
              className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl"
              aria-hidden="true"
            >
              {icon}
            </div>
            <h3 className="font-semibold text-gray-900">{title}</h3>
            <p className="mt-2 text-sm text-gray-600">{description}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
