import Link from "next/link";
import { FiShoppingBag, FiCoffee, FiSun, FiDroplet, FiBox, FiHeart, FiFeather, FiStar } from "react-icons/fi";
import { LINKS } from "../lib/links";

const destaques = [
  {
    title: "Jornal semanal",
    desc: "Ofertas atualizadas toda semana em formato digital.",
    href: "/jornal",
    cta: "Ver jornal",
  },
  {
    title: "Delivery",
    desc: "Faça suas compras online e receba em casa.",
    href: LINKS.delivery,
    external: true,
    cta: "Compre online",
  },
  {
    title: "WhatsApp Ofertas",
    desc: "Receba as melhores ofertas direto no celular.",
    href: LINKS.whatsappOfertas,
    external: true,
    cta: "Quero receber",
  },
];

const setores = [
  { nome: "Restaurante", desc: "Pratos prontos e saborosos.", icon: FiStar },
  { nome: "Padaria", desc: "Pães quentinhos o dia todo.", icon: FiCoffee },
  { nome: "Adega", desc: "Vinhos e bebidas selecionadas.", icon: FiDroplet },
  { nome: "Peixaria", desc: "Pescados frescos.", icon: FiFeather },
  { nome: "Lanchonete", desc: "Lanches rápidos e frescos.", icon: FiBox },
  { nome: "Rotisserie", desc: "Pratos prontos e conveniência.", icon: FiHeart },
  { nome: "Açougue", desc: "Cortes selecionados e frescos.", icon: FiShoppingBag },
];

const acessos = [
  { label: "Trabalhe Conosco", href: "/trabalhe-conosco" },
  { label: "SAC", href: "/sac" },
  { label: "Ofertas", href: "/ofertas" },
  { label: "Lojas", href: "/lojas" },
];

export default function HomePage() {
  return (
    <div className="space-y-14 pb-10">
      <section className="card relative overflow-hidden">
        <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-secondary/20 blur-3xl" aria-hidden />
        <div className="absolute right-6 top-6 h-24 w-24 rounded-full bg-accent/10 blur-2xl" aria-hidden />
        <div className="relative grid items-center gap-8 px-6 py-8 md:grid-cols-2 md:px-10">
          <div className="space-y-4">
            <h1 className="text-3xl font-bold text-slate-900 md:text-4xl">
              Ofertas frescas, experiência rápida e intuitiva.
            </h1>
            <p className="text-base text-slate-600">
              Explore o jornal semanal, receba ofertas no WhatsApp e faça compras online com um clique.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/ofertas" className="btn btn-primary">
                Ver ofertas
              </Link>
              <a href={LINKS.delivery} target="_blank" rel="noreferrer" className="btn btn-ghost">
                Compre online
              </a>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {destaques.map((card) => {
              const Comp = card.external ? "a" : Link;
              return (
                <Comp
                  key={card.title}
                  href={card.href}
                  {...(card.external ? { target: "_blank", rel: "noreferrer" } : {})}
                  className="card p-4 hover:shadow-xl transition"
                >
                  <div className="pill mb-2 w-fit bg-secondary/10 text-secondary">{card.cta}</div>
                  <div className="text-lg font-semibold text-slate-900">{card.title}</div>
                  <p className="text-sm text-slate-600">{card.desc}</p>
                </Comp>
              );
            })}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="pill bg-primary/10 text-primary">Ofertas da semana</p>
            <h2 className="text-2xl font-bold text-slate-900">Confira nossas ofertas</h2>
            <p className="text-slate-600">Jornal digital, delivery e canal de ofertas direto no celular.</p>
          </div>
          <Link href="/ofertas" className="btn btn-primary">Ir para ofertas</Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/jornal" className="card p-5 hover:shadow-xl transition">
            <div className="pill bg-accent/10 text-accent">PDF</div>
            <h3 className="mt-2 text-lg font-semibold">Jornal semanal</h3>
            <p className="text-sm text-slate-600">Visualize em flipbook, navegue e dê zoom com conforto.</p>
          </Link>

          <a href={LINKS.whatsappOfertas} target="_blank" rel="noreferrer" className="card p-5 hover:shadow-xl transition">
            <div className="pill bg-green-100 text-green-700">WhatsApp</div>
            <h3 className="mt-2 text-lg font-semibold">Receba ofertas</h3>
            <p className="text-sm text-slate-600">Cadastre-se para receber alertas direto no WhatsApp.</p>
          </a>

          <a href={LINKS.delivery} target="_blank" rel="noreferrer" className="card p-5 hover:shadow-xl transition">
            <div className="pill bg-secondary/10 text-secondary">Delivery</div>
            <h3 className="mt-2 text-lg font-semibold">Compre online</h3>
            <p className="text-sm text-slate-600">Escolha produtos, finalize e receba em casa.</p>
          </a>
        </div>
      </section>

      <section className="card p-6 space-y-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Nossos setores</h2>
          <span className="text-sm text-slate-500">Qualidade e variedade para o dia a dia.</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {setores.map((setor) => {
            const Icon = setor.icon;
            return (
              <div key={setor.nome} className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                <div className="absolute right-4 top-4 h-10 w-10 rounded-full bg-secondary/10 blur-2xl" aria-hidden />
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-base font-semibold text-slate-900">{setor.nome}</div>
                    <p className="text-xs text-slate-600">{setor.desc}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card p-6 space-y-3">
          <div className="pill bg-primary/10 text-primary">Trabalhe Conosco</div>
          <h3 className="text-xl font-semibold text-slate-900">Cresça com a gente</h3>
          <p className="text-slate-600">Envie seu currículo, conte sobre você e acompanhe oportunidades.</p>
          <Link href="/trabalhe-conosco" className="btn btn-primary w-fit">Quero me candidatar</Link>
        </div>

        <div className="card p-6 grid grid-cols-2 gap-3">
          {acessos.map((a) => (
            <Link key={a.label} href={a.href} className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm font-medium text-slate-800 hover:border-primary/40 hover:text-primary">
              {a.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="card p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="pill bg-secondary/10 text-secondary">Lojas próximas</p>
          <h3 className="text-xl font-semibold text-slate-900">Encontre a loja mais perto</h3>
          <p className="text-slate-600">Quatro unidades para atender você: América, Perimetral, Boraceia e Borborema.</p>
        </div>
        <Link href="/lojas" className="btn btn-primary">Ver endereços</Link>
      </section>
    </div>
  );
}
