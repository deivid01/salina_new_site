import Image from 'next/image';
import Link from 'next/link';
import { LINKS } from '../lib/links';

const offers = [
  {
    title: 'Jornal semanal',
    badge: 'PDF',
    badgeClass: 'bg-red-50 text-red-600',
    icon: '📄',
    iconClass: 'bg-red-50',
    description: 'Visualize em flipbook, navegue e dê zoom com conforto.',
    cta: 'Abrir jornal digital →',
    href: '/jornal',
  },
  {
    title: 'Receba ofertas',
    badge: 'WhatsApp',
    badgeClass: 'bg-green-50 text-green-600',
    icon: '💬',
    iconClass: 'bg-green-50',
    description: 'Cadastre-se para receber alertas direto no WhatsApp.',
    cta: 'Cadastrar no WhatsApp →',
    href: LINKS.whatsappOfertas,
    external: true,
  },
  {
    title: 'Compre online',
    badge: 'Delivery',
    badgeClass: 'bg-blue-50 text-blue-600',
    icon: '🚚',
    iconClass: 'bg-blue-50',
    description: 'Escolha produtos, finalize e receba em casa.',
    cta: 'Fazer pedido →',
    href: LINKS.delivery,
    external: true,
  },
];

const setores = [
  { nome: 'Restaurante', desc: 'Pratos prontos e saborosos.', icon: '🍽️' },
  { nome: 'Padaria', desc: 'Pães quentinhos o dia todo.', icon: '🥖' },
  { nome: 'Adega', desc: 'Vinhos e bebidas selecionadas.', icon: '🍷' },
  { nome: 'Peixaria', desc: 'Pescados frescos.', icon: '🐟' },
  { nome: 'Lanchonete', desc: 'Lanches rápidos e frescos.', icon: '🍔' },
  { nome: 'Rotisserie', desc: 'Pratos prontos e conveniência.', icon: '🍗' },
  { nome: 'Açougue', desc: 'Cortes selecionados e frescos.', icon: '🥩' },
  { nome: 'Hortifruti', desc: 'Frutas, legumes e verduras fresquinhos.', icon: '🥬' },
];

const benefits = [
  { icon: '❤️', text: 'Vale-alimentação' },
  { icon: '📈', text: 'Plano de carreira' },
  { icon: '🏥', text: 'Saúde e bem-estar' },
];

const lojas = [
  {
    name: 'América',
    image: '/imgs/banner-slide1.webp',
    address: 'Av. José Antônio Marrone, 464 - Jardim América, Ibitinga/SP',
    hours: 'Seg-Sáb: 07:30 às 21h',
    map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      'Avenida José Antônio Marrone, 464 - Jardim América, Ibitinga/SP',
    )}`,
  },
  {
    name: 'Perimetral',
    image: '/imgs/banner-slide2.jpg',
    address: 'Av. Wilson Pinheiro, 327 - Terras de São Joaquim II, Ibitinga/SP',
    hours: 'Seg-Sáb: 07:30 às 21h',
    map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      'Avenida Wilson Pinheiro, 327 - Terras de São Joaquim II, Ibitinga/SP',
    )}`,
  },
  {
    name: 'Boraceia',
    image: '/imgs/banner-slide3.jpg',
    address: 'Rua José Nunes do Amaral, 463 - Centro, Boraceia/SP',
    hours: 'Seg-Sáb: 07:30 às 21h',
    map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      'Rua José Nunes do Amaral, 463 - Centro, Boraceia/SP',
    )}`,
  },
  {
    name: 'Borborema',
    image: '/imgs/delivery.png',
    address: 'Av. Nicolau Pizzolante, 614 - Centro, Borborema/SP',
    hours: 'Dom: 07:30 às 14h',
    map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      'Avenida Nicolau Pizzolante, 614 - Centro, Borborema/SP',
    )}`,
  },
];

export default function HomePage() {
  return (
    <div className="space-y-16 pb-12">
      <section
        className="animate-fade-in-up overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-50 via-white to-gray-50 opacity-0"
        style={{ animationDelay: '0ms' }}
      >
        <div className="grid items-center gap-10 px-6 py-10 md:grid-cols-2 md:px-10 lg:px-12">
          <div className="space-y-6">
            <div className="inline-flex rounded-full border border-blue-100 bg-white px-3 py-1 text-sm font-medium text-blue-800 shadow-sm">
              Salina Supermercados
            </div>
            <div className="space-y-4">
              <h1 className="text-4xl font-bold leading-tight text-gray-900 md:text-5xl">
                Ofertas frescas, experiência rápida e intuitiva.
              </h1>
              <p className="max-w-lg text-lg text-gray-600">
                Explore o jornal semanal, receba ofertas no WhatsApp e faça compras online com um
                clique.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/ofertas" className="btn btn-primary px-6 py-3">
                Ver ofertas da semana
              </Link>
              <a
                href={LINKS.delivery}
                target="_blank"
                rel="noreferrer"
                className="btn border-2 border-gray-300 bg-white px-6 py-3 text-gray-700 hover:border-blue-600 hover:text-blue-600"
              >
                Compre online
              </a>
            </div>
          </div>

          <div className="relative">
            <Image
              src="/imgs/banner-slide1.webp"
              alt="Produtos frescos e delivery do Salina Supermercados"
              width={900}
              height={420}
              priority
              className="h-auto max-h-[400px] w-full rounded-2xl object-cover shadow-xl"
            />
          </div>
        </div>
      </section>

      <section
        className="animate-fade-in-up space-y-6 opacity-0"
        id="confira-nossas-ofertas"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <p className="inline-flex items-center rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
              Ofertas da semana
            </p>
            <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">Confira nossas ofertas</h2>
            <p className="text-gray-600">
              Jornal digital, delivery e canal de ofertas direto no celular.
            </p>
          </div>
          <Link href="/ofertas" className="btn btn-primary w-fit px-5 py-2">
            Ver todas as ofertas
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {offers.map((card) => {
            const Comp = card.external ? 'a' : Link;

            return (
              <Comp
                key={card.title}
                href={card.href}
                {...(card.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg"
              >
                <div
                  className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${card.iconClass}`}
                  aria-hidden="true"
                >
                  {card.icon}
                </div>
                <span
                  className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ${card.badgeClass}`}
                >
                  {card.badge}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-gray-900">{card.title}</h3>
                <p className="mt-2 text-sm text-gray-600">{card.description}</p>
                <span className="mt-4 inline-block font-medium text-blue-600 transition-colors group-hover:text-blue-800">
                  {card.cta}
                </span>
              </Comp>
            );
          })}
        </div>
      </section>

      <section
        className="animate-fade-in-up rounded-2xl bg-white p-6 opacity-0 shadow-sm"
        id="nossos-setores"
        style={{ animationDelay: '200ms' }}
      >
        <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">Nossos setores</h2>
            <p className="text-gray-600">Qualidade e variedade para o dia a dia.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {setores.map((setor) => (
            <div
              key={setor.nome}
              className="group cursor-pointer rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:border-blue-200 hover:shadow-md"
            >
              <div
                className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl transition-colors group-hover:bg-blue-100"
                aria-hidden="true"
              >
                {setor.icon}
              </div>
              <div className="text-base font-semibold text-gray-900">{setor.nome}</div>
              <p className="mt-1 text-sm text-gray-600">{setor.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        className="animate-fade-in-up grid gap-6 rounded-2xl bg-white p-6 opacity-0 shadow-sm md:grid-cols-2 md:p-8"
        id="cresca-com-a-gente"
        style={{ animationDelay: '300ms' }}
      >
        <div className="space-y-4">
          <div className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
            Trabalhe Conosco
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900 md:text-3xl">Cresça com a gente</h3>
            <p className="mt-2 max-w-lg text-gray-600">
              Envie seu currículo, conte sobre você e acompanhe oportunidades.
            </p>
          </div>
          <Link href="/trabalhe-conosco" className="btn btn-primary w-fit px-6 py-3">
            Quero me candidatar
          </Link>
        </div>

        <div className="grid gap-3">
          {benefits.map((benefit) => (
            <div
              key={benefit.text}
              className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-gray-50 p-4"
            >
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl shadow-sm"
                aria-hidden="true"
              >
                {benefit.icon}
              </span>
              <span className="font-medium text-gray-800">{benefit.text}</span>
            </div>
          ))}
        </div>
      </section>

      <section
        className="animate-fade-in-up space-y-8 opacity-0"
        id="encontre-a-loja"
        style={{ animationDelay: '400ms' }}
      >
        <div className="max-w-2xl space-y-2">
          <p className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
            Lojas próximas
          </p>
          <h3 className="text-2xl font-bold text-gray-900 md:text-3xl">
            Encontre a loja mais perto
          </h3>
          <p className="text-gray-600">
            Quatro unidades para atender você: América, Perimetral, Boraceia e Borborema.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
          {lojas.map((loja) => (
            <article
              key={loja.name}
              className="group overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg"
            >
              <Image
                src={loja.image}
                alt={`Imagem ilustrativa da loja ${loja.name}`}
                width={420}
                height={300}
                className="h-32 w-full object-cover"
              />
              <div className="space-y-3 p-4">
                <div>
                  <h4 className="font-semibold text-gray-900">{loja.name}</h4>
                  <p className="mt-1 text-sm text-gray-600">{loja.address}</p>
                </div>
                <p className="text-sm font-medium text-gray-700">{loja.hours}</p>
                <a
                  href={loja.map}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex font-medium text-blue-600 transition-colors hover:text-blue-800"
                >
                  Ver no mapa →
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
