import Link from "next/link";
import { LINKS } from "../../lib/links";

export const metadata = {
  title: "Campanha | Salina Supermercados",
  description: "Confira nossa campanha especial e aproveite ofertas exclusivas",
};

export default function CampanhaPage() {
  return (
    <div className="space-y-10 pb-10">
      <section className="card relative overflow-hidden">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-accent/20 blur-3xl" aria-hidden />
        <div className="relative space-y-6 px-6 py-8 md:px-10">
          <span className="pill">Campanha Especial</span>
          <h1 className="text-3xl font-bold text-slate-900 md:text-4xl">
            Confira Nossa Campanha
          </h1>
          <p className="max-w-2xl text-base text-slate-600">
            Participe da nossa campanha especial e aproveite ofertas exclusivas para você e sua família. 
            Mais economia, qualidade e benefícios para tornar suas compras ainda melhores.
          </p>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card overflow-hidden">
          <img 
            src="/imgs/banner-slide3.jpg" 
            alt="Campanha Salina Supermercados" 
            className="w-full h-auto"
          />
        </div>
        <div className="card overflow-hidden">
          <img 
            src="/imgs/banner-slide2.jpg" 
            alt="Campanha Salina Supermercados" 
            className="w-full h-auto"
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card space-y-5 p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
            </svg>
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">Ofertas Exclusivas</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Durante a campanha, você encontra produtos selecionados com descontos especiais 
              e promoções que só o Salina Supermercados pode oferecer.
            </p>
          </div>
          <Link href="/ofertas" className="btn btn-primary inline-block">
            Ver Ofertas
          </Link>
        </div>

        <div className="card space-y-5 p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary/10 text-secondary">
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">Receba no WhatsApp</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Fique por dentro de todas as novidades da campanha! Receba ofertas e 
              promoções exclusivas direto no seu WhatsApp.
            </p>
          </div>
          <a 
            href={LINKS.whatsappOfertas} 
            target="_blank" 
            rel="noreferrer" 
            className="btn btn-primary inline-block"
          >
            Participar via WhatsApp
          </a>
        </div>

        <div className="card space-y-5 p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">Clube Salina</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Associados do Clube Salina têm vantagens exclusivas durante a campanha. 
              Faça parte e aproveite benefícios especiais.
            </p>
          </div>
          <a 
            href={LINKS.clubeSalina} 
            target="_blank" 
            rel="noreferrer" 
            className="btn btn-ghost inline-block"
          >
            Saiba Mais
          </a>
        </div>

        <div className="card space-y-5 p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">Nossas Lojas</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Visite qualquer uma das nossas unidades e aproveite a campanha. 
              Confira endereços e horários de funcionamento.
            </p>
          </div>
          <Link href="/lojas" className="btn btn-ghost inline-block">
            Ver Lojas
          </Link>
        </div>
      </div>

      <div className="card bg-gradient-to-br from-primary/5 to-secondary/5">
        <div className="space-y-4 px-6 py-8 text-center md:px-10">
          <h2 className="text-2xl font-bold text-slate-900">
            Não perca esta oportunidade!
          </h2>
          <p className="mx-auto max-w-2xl text-slate-600">
            Aproveite todas as vantagens da nossa campanha. Visite nossas lojas, 
            confira o jornal semanal de ofertas ou faça suas compras online com delivery.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a 
              href={LINKS.delivery} 
              target="_blank" 
              rel="noreferrer" 
              className="btn btn-primary"
            >
              Comprar Online
            </a>
            <Link href="/jornal" className="btn btn-ghost">
              Ver Jornal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
