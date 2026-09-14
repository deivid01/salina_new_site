import Image from 'next/image';
import Link from 'next/link';

const timeline = [
  {
    ano: '1984',
    texto:
      'Fundação da rede Irmãos Salina em Boraceia-SP pelos irmãos José Feliciano Salina e Francisco Salina.',
  },
  {
    ano: 'Anos 80 e 90',
    texto:
      'Abertura de filiais, centro de distribuição em Boraceia e crescimento para mais de 300 colaboradores.',
  },
  {
    ano: '1995',
    texto: 'Dissolução societária; José F. Salina segue com a loja de Boraceia.',
  },
  {
    ano: '2002',
    texto:
      'A nova geração assume e inaugura a filial de Ibitinga, marcando o nascimento do Salina Supermercados.',
  },
  {
    ano: '2008',
    texto:
      'Modernização e ampliação com estacionamento coberto, mercearia ampla, rotisserie, padaria, frios, açougue e hortifruti.',
  },
  {
    ano: 'Hoje',
    texto:
      'Rede com mais de 450 colaboradores e mais de 50 PDVs, mantendo foco em qualidade, proximidade e experiência.',
  },
];

const values = [
  {
    title: 'Proximidade',
    description: 'Atendimento próximo, humano e conectado à rotina das cidades.',
    icon: '🤝',
  },
  {
    title: 'Qualidade',
    description: 'Produtos selecionados e setores preparados para o dia a dia.',
    icon: '⭐',
  },
  {
    title: 'Evolução',
    description: 'Tradição familiar com tecnologia, conveniência e melhoria contínua.',
    icon: '📈',
  },
];

export default function HistoriaPage() {
  return (
    <div className="space-y-12 pb-10">
      <section className="animate-fade-in-up overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-50 via-white to-gray-50 opacity-0 shadow-sm">
        <div className="grid items-center gap-8 px-6 py-10 md:grid-cols-[1fr_0.9fr] md:px-10">
          <div className="space-y-5">
            <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
              Nossa história
            </span>
            <div className="space-y-4">
              <h1 className="text-4xl font-bold leading-tight text-gray-900 md:text-5xl">
                Salina Supermercados
              </h1>
              <p className="max-w-2xl text-lg text-gray-600">
                Tradição familiar, expansão e inovação para servir melhor cada cliente.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/lojas" className="btn btn-primary px-6 py-3">
                Conheça nossas lojas
              </Link>
              <Link href="/campanha" className="btn btn-ghost px-6 py-3">
                Ver campanhas
              </Link>
            </div>
          </div>

          <Image
            src="/imgs/banner-slide2.jpg"
            alt="Carrinho de compras representando a história do Salina Supermercados"
            width={900}
            height={420}
            priority
            className="h-auto max-h-[360px] w-full rounded-2xl object-cover shadow-xl"
          />
        </div>
      </section>

      <section
        className="animate-fade-in-up grid gap-4 opacity-0 md:grid-cols-3"
        style={{ animationDelay: '100ms' }}
      >
        {values.map((value) => (
          <div
            key={value.title}
            className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg"
          >
            <div
              className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl transition-colors group-hover:bg-blue-100"
              aria-hidden="true"
            >
              {value.icon}
            </div>
            <h2 className="text-lg font-semibold text-gray-900">{value.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">{value.description}</p>
          </div>
        ))}
      </section>

      <section
        className="animate-fade-in-up rounded-2xl bg-white p-6 opacity-0 shadow-sm md:p-8"
        style={{ animationDelay: '200ms' }}
      >
        <div className="mb-8 max-w-2xl">
          <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">Linha do tempo</h2>
          <p className="mt-2 text-gray-600">
            Uma trajetória construída por família, equipe e clientes ao longo de décadas.
          </p>
        </div>

        <div className="relative border-l border-blue-100">
          {timeline.map((item) => (
            <article key={item.ano} className="relative mb-8 ml-6 last:mb-0">
              <div
                className="absolute -left-[31px] top-1 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 ring-8 ring-blue-50"
                aria-hidden="true"
              />
              <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
                <div className="text-sm font-semibold text-blue-700">{item.ano}</div>
                <p className="mt-2 leading-relaxed text-gray-700">{item.texto}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
