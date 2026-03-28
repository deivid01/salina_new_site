import Link from "next/link";
import { LINKS } from "../../lib/links";
import { readFile } from "fs/promises";
import path from "path";

type CampanhaItem = {
  id: string;
  titulo: string;
  imagem: string;
  hidden: boolean;
};

type CampanhaData = {
  titulo: string;
  subtitulo: string;
  descricao: string;
  ativa: boolean;
  campanhas: CampanhaItem[];
};

export const metadata = {
  title: "Campanha | Salina Supermercados",
  description: "Confira nossa campanha especial e aproveite ofertas exclusivas",
};

async function getCampanhaData(): Promise<CampanhaData> {
  try {
    const raw = await readFile(
      path.join(process.cwd(), "data", "campanha.json"),
      "utf-8"
    );
    const parsed = JSON.parse(raw);

    const campanhas = Array.isArray(parsed?.campanhas)
      ? parsed.campanhas
      : [
          parsed?.imagem1
            ? {
                id: "campanha-1",
                titulo: "Campanha 1",
                imagem: parsed.imagem1,
                hidden: false,
              }
            : null,
          parsed?.imagem2
            ? {
                id: "campanha-2",
                titulo: "Campanha 2",
                imagem: parsed.imagem2,
                hidden: false,
              }
            : null,
        ].filter(Boolean);

    return {
      titulo: parsed?.titulo || "Confira Nossa Campanha",
      subtitulo: parsed?.subtitulo || "Campanha Especial",
      descricao:
        parsed?.descricao ||
        "Participe da nossa campanha especial e aproveite ofertas exclusivas para você e sua família.",
      ativa: typeof parsed?.ativa === "boolean" ? parsed.ativa : true,
      campanhas,
    };
  } catch {
    return {
      titulo: "Confira Nossa Campanha",
      subtitulo: "Campanha Especial",
      descricao:
        "Participe da nossa campanha especial e aproveite ofertas exclusivas para você e sua família.",
      ativa: true,
      campanhas: [
        {
          id: "campanha-1",
          titulo: "Campanha 1",
          imagem: "/imgs/banner-slide3.jpg",
          hidden: false,
        },
        {
          id: "campanha-2",
          titulo: "Campanha 2",
          imagem: "/imgs/banner-slide2.jpg",
          hidden: false,
        },
      ],
    };
  }
}

export default async function CampanhaPage() {
  const campanha = await getCampanhaData();
  const campanhasVisiveis = campanha.campanhas.filter((item) => !item.hidden);

  if (!campanha.ativa) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
        <div className="text-5xl">🗓️</div>
        <h1 className="text-2xl font-bold text-slate-800">Em breve!</h1>
        <p className="text-slate-500 max-w-md">
          Nossa próxima campanha está a caminho. Fique atento às novidades!
        </p>
        <Link href="/" className="btn btn-primary mt-2">
          Voltar ao início
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-10">
      <section className="card relative overflow-hidden">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-accent/20 blur-3xl" aria-hidden />
        <div className="relative space-y-6 px-6 py-8 md:px-10">
          <span className="pill">{campanha.subtitulo}</span>
          <h1 className="text-3xl font-bold text-slate-900 md:text-4xl">
            {campanha.titulo}
          </h1>
          <p className="max-w-2xl text-base text-slate-600">
            {campanha.descricao}
          </p>
        </div>
      </section>

      {campanhasVisiveis.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2">
          {campanhasVisiveis.map((item) => (
            <div key={item.id} className="card overflow-hidden">
              <img
                src={item.imagem}
                alt={item.titulo}
                className="w-full h-auto"
              />
              <div className="px-4 py-3 text-sm font-semibold text-slate-700 border-t border-slate-100">
                {item.titulo}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-10 text-center">
          <h3 className="text-lg font-semibold text-slate-800">Nenhuma campanha visível no momento</h3>
          <p className="text-sm text-slate-500 mt-2">
            Em breve teremos novas campanhas para você.
          </p>
        </div>
      )}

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
