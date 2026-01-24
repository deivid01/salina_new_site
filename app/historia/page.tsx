const timeline = [
  {
    ano: "1984",
    texto:
      "Fundação da rede Irmãos Salina em Boracéia-SP pelos irmãos José Feliciano Salina e Francisco Salina.",
  },
  {
    ano: "Anos 80-90",
    texto:
      "Abertura de filiais em Itapuí, Arealva, Duartina e centro de distribuição em Boracéia; mais de 300 colaboradores e 24 PDVs.",
  },
  {
    ano: "1995",
    texto: "Dissolução societária; José F. Salina segue com a loja de Boracéia.",
  },
  {
    ano: "2002",
    texto:
      "Nova geração assume: Paulo José Salina e César Salina inauguram a filial de Ibitinga (15/11), nascendo o Salina Supermercados com 5 PDVs e 23 colaboradores.",
  },
  {
    ano: "2008",
    texto:
      "Modernização e ampliação: estacionamento coberto, mercearia ampla, rotisserie, padaria, frios, açougue, hortifruti e autosserviço em carnes e frios embalados.",
  },
  {
    ano: "Hoje",
    texto: "Rede com mais de 450 colaboradores e mais de 50 PDVs, mantendo foco em qualidade e experiência do cliente.",
  },
];

export default function HistoriaPage() {
  return (
    <div className="space-y-6 pb-10">
      <section className="card p-6 space-y-3">
        <p className="pill bg-primary/10 text-primary">Nossa história</p>
        <h1 className="text-3xl font-bold text-slate-900">Salina Supermercados</h1>
        <p className="text-slate-600">Tradição familiar, expansão e inovação para servir melhor.</p>
      </section>

      <div className="card p-6">
        <div className="relative border-l border-slate-200">
          {timeline.map((item, idx) => (
            <div key={item.ano} className="relative mb-8 ml-6">
              <div className="absolute -left-[22px] top-1 h-4 w-4 rounded-full bg-primary" aria-hidden />
              <div className="text-sm font-semibold text-primary">{item.ano}</div>
              <div className="text-base text-slate-800">{item.texto}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
