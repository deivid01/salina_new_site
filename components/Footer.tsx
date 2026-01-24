import Link from "next/link";

const social = [
  { label: "Instagram", href: "#" },
  { label: "Facebook", href: "#" },
  { label: "YouTube", href: "#" },
];

export default function Footer() {
  return (
    <footer className="mt-16 bg-gradient-to-b from-slate-900 via-slate-900 to-[#0b1328] text-slate-100">
      <div className="container grid gap-10 py-12 md:grid-cols-4">
        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white shadow-lg">
              <img src="/imgs/logo%20ideal.png" alt="Logo Salina" className="h-8 w-8 object-contain" />
            </div>
            <div>
              <div className="text-lg font-semibold">Salina Supermercados</div>
              <p className="text-sm text-slate-300">Qualidade, proximidade e ofertas toda semana.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="font-semibold text-white">Telefones</div>
              <ul className="space-y-1 text-slate-300">
                <li>América: (16) 3352-7474</li>
                <li>Perimetral: (16) 3352-7474</li>
                <li>Boraceia: (16) 3352-7474</li>
                <li>Borborema: (16) 3352-7474</li>
              </ul>
            </div>
            <div>
              <div className="font-semibold text-white">Atendimento</div>
              <p className="text-slate-300">Seg à Sáb: 07:30 às 21h</p>
              <p className="text-slate-300">Dom: 07:30 às 14h</p>
              <Link href="/sac" className="mt-2 inline-flex text-secondary">Fale com o SAC</Link>
            </div>
          </div>
        </div>

        <div>
          <div className="font-semibold text-white">Links rápidos</div>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            <li><Link href="/ofertas">Ofertas</Link></li>
            <li><Link href="/jornal">Jornal semanal</Link></li>
            <li><Link href="/lojas">Nossas lojas</Link></li>
            <li><Link href="/trabalhe-conosco">Trabalhe Conosco</Link></li>
            <li><Link href="/privacidade">Privacidade</Link></li>
          </ul>
        </div>

        <div>
          <div className="font-semibold text-white">Redes sociais</div>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            {social.map((s) => (
              <li key={s.label}>
                <Link href={s.href}>{s.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} Salina Supermercados. Todos os direitos reservados. Feito por <a className="text-secondary" href="https://github.com/deivid01" target="_blank" rel="noreferrer">Deivid Peres</a>.
      </div>
    </footer>
  );
}
