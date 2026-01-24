"use client";
import Link from "next/link";
import { useState, useRef } from "react";
import { LINKS } from "../lib/links";

type Item = {
  label: string;
  href?: string;
  external?: boolean;
  children?: { label: string; href: string; external?: boolean }[];
};

const NAV_ITEMS: Item[] = [
  { label: "Ofertas", href: "/ofertas" },
  { label: "Campanha", href: "/campanha" },
  {
    label: "O Salina",
    children: [
      { label: "História", href: "/historia" },
      { label: "Lojas", href: "/lojas" },
    ],
  },
  {
    label: "Acessos",
    children: [
      { label: "Convênios - Cesta Web", href: LINKS.convenioCestaWeb, external: true },
      { label: "Fornecedores - Cotação", href: LINKS.fornecedoresCotacao, external: true },
      { label: "Colaboradores - Webmail", href: LINKS.colaboradoresWebmail, external: true },
    ],
  },
  { label: "Clube Salina", href: LINKS.clubeSalina, external: true },
  { label: "Privacidade", href: "/privacidade" },
  { label: "Trabalhe Conosco", href: "/trabalhe-conosco" },
  { label: "SAC", href: "/sac" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [dropdown, setDropdown] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const toggle = () => setOpen((s) => !s);

  const handleMouseEnter = (label: string) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setDropdown(label);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setDropdown(null);
    }, 200);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="container flex items-center justify-between py-3">
        <Link href="/" className="flex items-center gap-3 font-semibold text-lg text-slate-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-primary shadow">
            <img src="/imgs/logo%20ideal.png" alt="Logo Salina" className="h-7 w-7 object-contain" />
          </div>
          <span>Salina Supermercados</span>
        </Link>

        <div className="flex items-center gap-3 md:hidden">
          <a
            href={LINKS.delivery}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary px-3 py-2 text-sm"
          >
            Compre online
          </a>
          <button
            className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-slate-900"
            onClick={toggle}
            aria-label="Abrir menu"
          >
            <span className="block h-0.5 w-5 bg-slate-900" />
            <span className="block h-0.5 w-5 bg-slate-900" />
            <span className="block h-0.5 w-5 bg-slate-900" />
          </button>
        </div>

        <nav
          className={`absolute left-0 right-0 top-full bg-white/95 backdrop-blur md:static md:block md:bg-transparent ${
            open ? "block" : "hidden"
          }`}
        >
          <div className="container flex flex-col gap-2 py-4 md:flex-row md:items-center md:gap-4 md:py-0">
            {NAV_ITEMS.map((item) => {
              const hasChildren = !!item.children?.length;
              if (!hasChildren) {
                const Comp = item.external ? "a" : Link;
                return (
                  <Comp
                    key={item.label}
                    href={item.href || "#"}
                    {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
                    className="rounded-full px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    {item.label}
                  </Comp>
                );
              }

              return (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => handleMouseEnter(item.label)}
                  onMouseLeave={handleMouseLeave}
                >
                  <button
                    onClick={() => setDropdown(dropdown === item.label ? null : item.label)}
                    className="rounded-full px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    {item.label}
                  </button>
                  {dropdown === item.label && (
                    <div className="md:absolute md:left-0 md:top-full md:pt-1 md:w-64">
                      <div className="card py-3">
                        <ul className="flex flex-col gap-1">
                          {item.children?.map((child) => {
                            const Comp = child.external ? "a" : Link;
                            return (
                              <Comp
                                key={child.label}
                                href={child.href}
                                {...(child.external ? { target: "_blank", rel: "noreferrer" } : {})}
                                className="px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-50 rounded-lg"
                              >
                                {child.label}
                              </Comp>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="hidden md:flex md:items-center md:gap-2 md:ml-auto">
              <Link href="/ofertas" className="btn btn-ghost text-sm">
                Ver ofertas
              </Link>
              <a href={LINKS.delivery} target="_blank" rel="noreferrer" className="btn btn-primary text-sm">
                Compre online
              </a>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
