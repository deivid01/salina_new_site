import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getCampanhaData } from '../../lib/server/campaign';
import { logError } from '../../lib/server/errors';
import { LINKS } from '../../lib/links';

export const dynamic = 'force-dynamic';

const benefits = [
  {
    title: 'Ofertas exclusivas',
    description: 'Produtos selecionados com descontos especiais durante toda a campanha.',
    icon: '🎁',
    href: '/ofertas',
    cta: 'Ver ofertas',
  },
  {
    title: 'Receba no WhatsApp',
    description: 'Acompanhe novidades, alertas e oportunidades direto no celular.',
    icon: '💬',
    href: LINKS.whatsappOfertas,
    cta: 'Participar via WhatsApp',
    external: true,
  },
  {
    title: 'Clube Salina',
    description: 'Vantagens especiais para associados do Clube Salina.',
    icon: '⭐',
    href: LINKS.clubeSalina,
    cta: 'Conhecer benefícios',
    external: true,
  },
];

export const metadata = {
  title: 'Campanha | Salina Supermercados',
  description: 'Confira nossa campanha especial e aproveite ofertas exclusivas',
};

export default async function CampanhaPage() {
  const campanha = await getCampanhaData().catch((error) => {
    logError('campaign.page', error);
    return null;
  });
  if (!campanha)
    return (
      <p role="alert" className="py-10 text-center text-gray-600">
        Não foi possível carregar as campanhas. Tente novamente mais tarde.
      </p>
    );
  const campanhasVisiveis = campanha.campanhas.filter((item) => !item.hidden);

  if (!campanha.ativa) notFound();

  return (
    <div className="space-y-12 pb-10">
      <section className="animate-fade-in-up overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-50 via-white to-gray-50 opacity-0 shadow-sm">
        <div className="grid items-center gap-8 px-6 py-10 md:grid-cols-[1.1fr_0.9fr] md:px-10">
          <div className="space-y-5">
            <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
              {campanha.subtitulo}
            </span>
            <div className="space-y-4">
              <h1 className="text-4xl font-bold leading-tight text-gray-900 md:text-5xl">
                {campanha.titulo}
              </h1>
              <p className="max-w-2xl text-lg text-gray-600">{campanha.descricao}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href={LINKS.delivery}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary px-6 py-3"
              >
                Comprar online
              </a>
              <Link href="/jornal" className="btn btn-ghost px-6 py-3">
                Ver jornal
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-3 shadow-xl">
            <Image
              src={campanhasVisiveis[0]?.imagem || '/imgs/banner-slide2.jpg'}
              alt={campanhasVisiveis[0]?.titulo || 'Campanha Salina Supermercados'}
              width={900}
              height={420}
              priority
              className="h-auto w-full rounded-xl object-cover"
            />
          </div>
        </div>
      </section>

      {campanhasVisiveis.length > 0 ? (
        <section
          className="animate-fade-in-up space-y-5 opacity-0"
          style={{ animationDelay: '100ms' }}
        >
          <div>
            <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">Campanhas em destaque</h2>
            <p className="mt-1 text-gray-600">
              Veja as ações ativas e aproveite as condições especiais.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {campanhasVisiveis.map((item) => (
              <article
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg"
              >
                <Image
                  src={item.imagem}
                  alt={item.titulo}
                  width={900}
                  height={420}
                  className="h-auto w-full object-cover"
                />
                <div className="border-t border-gray-100 px-5 py-4">
                  <h3 className="font-semibold text-gray-900">{item.titulo}</h3>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <div className="animate-fade-in-up rounded-2xl border border-gray-100 bg-white p-10 text-center opacity-0 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900">
            Nenhuma campanha visível no momento
          </h3>
          <p className="mt-2 text-sm text-gray-600">Em breve teremos novas campanhas para você.</p>
        </div>
      )}

      <section
        className="animate-fade-in-up grid gap-4 opacity-0 md:grid-cols-3"
        style={{ animationDelay: '200ms' }}
      >
        {benefits.map((benefit) => {
          const Comp = benefit.external ? 'a' : Link;
          return (
            <Comp
              key={benefit.title}
              href={benefit.href}
              {...(benefit.external ? { target: '_blank', rel: 'noreferrer' } : {})}
              className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg"
            >
              <div
                className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl transition-colors group-hover:bg-blue-100"
                aria-hidden="true"
              >
                {benefit.icon}
              </div>
              <h2 className="text-lg font-bold text-gray-900">{benefit.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{benefit.description}</p>
              <span className="mt-4 inline-flex font-medium text-blue-600 transition-colors group-hover:text-blue-800">
                {benefit.cta} →
              </span>
            </Comp>
          );
        })}
      </section>
    </div>
  );
}
