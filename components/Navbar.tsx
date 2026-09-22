'use client';

import Link from 'next/link';
import ThemeToggle from './ThemeToggle';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { LINKS } from '../lib/links';

type NavLink = { label: string; href: string; external?: boolean };
const PRIMARY_ITEMS: NavLink[] = [
  { label: 'Ofertas', href: '/ofertas' },
  { label: 'Campanha', href: '/campanha' },
  { label: 'O Salina', href: '/historia' },
  { label: 'Clube Salina', href: LINKS.clubeSalina, external: true },
];
const ACCESS_ITEMS: NavLink[] = [
  { label: 'Convênios - CestaWeb', href: LINKS.convenioCestaWeb, external: true },
  { label: 'Fornecedor - Cotação', href: LINKS.fornecedoresCotacao, external: true },
  { label: 'Colaboradores - Webmail', href: LINKS.colaboradoresWebmail, external: true },
];
const MORE_ITEMS: NavLink[] = [
  { label: 'Trabalhe Conosco', href: '/trabalhe-conosco' },
  { label: 'SAC', href: '/sac' },
  { label: 'Privacidade', href: '/privacidade' },
];
const linkClass =
  "relative px-1 py-2 text-sm font-medium text-gray-700 transition-colors duration-150 after:absolute after:bottom-1 after:left-0 after:h-[2px] after:w-0 after:bg-blue-600 after:transition-all after:content-[''] hover:text-blue-600 hover:after:w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2";

function SmartLink({
  item,
  className,
  onClick,
}: {
  item: NavLink;
  className?: string;
  onClick?: () => void;
}) {
  return item.external ? (
    <a
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={onClick}
    >
      {item.label}
    </a>
  ) : (
    <Link href={item.href} className={className} onClick={onClick}>
      {item.label}
    </Link>
  );
}

function NavigationMenus() {
  const [campaignVisible, setCampaignVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [dropdown, setDropdown] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const focusFirst = useRef(false);
  const closeMenus = () => {
    setOpen(false);
    setDropdown(null);
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/campanha/status', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return { visible: false };
        return response.json();
      })
      .then((data) => setCampaignVisible(data.visible === true))
      .catch(() => {
        if (!controller.signal.aborted) setCampaignVisible(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) closeMenus();
    };
    const breakpoint = window.matchMedia('(min-width: 1280px)');
    document.addEventListener('pointerdown', outside);
    breakpoint.addEventListener('change', closeMenus);
    return () => {
      document.removeEventListener('pointerdown', outside);
      breakpoint.removeEventListener('change', closeMenus);
    };
  }, []);

  useEffect(() => {
    if (focusFirst.current && dropdown) {
      headerRef.current?.querySelector<HTMLElement>(`#nav-${dropdown} a`)?.focus();
      focusFirst.current = false;
    }
  }, [dropdown]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          if (dropdown) {
            headerRef.current
              ?.querySelector<HTMLElement>(`[aria-controls="nav-${dropdown}"]`)
              ?.focus();
            setDropdown(null);
          } else {
            setOpen(false);
            mobileButton.current?.focus();
          }
        }
      }}
    >
      <div className="container flex items-center justify-between gap-2 py-3">
        <Link
          href="/"
          className="flex items-center gap-3 text-lg font-semibold text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          onClick={closeMenus}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-gray-200 bg-white shadow-sm">
            <img
              src="/imgs/logo%20ideal.png"
              alt="Logo Salina"
              className="h-7 w-7 object-contain"
            />
          </span>
          <span className="text-sm sm:text-lg">Salina Supermercados</span>
        </Link>
        <div className="ml-auto flex items-center gap-2 xl:order-last xl:ml-2">
          <ThemeToggle />
          <button
            ref={mobileButton}
            type="button"
            className="flex h-10 w-10 shrink-0 flex-col xl:hidden items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white text-gray-900 transition-colors hover:border-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            onClick={() => {
              setOpen((state) => !state);
              setDropdown(null);
            }}
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            aria-controls="main-navigation"
          >
            <span className="block h-0.5 w-5 bg-gray-900" aria-hidden="true" />
            <span className="block h-0.5 w-5 bg-gray-900" aria-hidden="true" />
            <span className="block h-0.5 w-5 bg-gray-900" aria-hidden="true" />
          </button>
        </div>
        <nav
          id="main-navigation"
          aria-label="Navegação principal"
          className={`absolute left-0 right-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-gray-100 bg-white/95 shadow-lg backdrop-blur xl:static xl:block xl:overflow-visible xl:border-0 xl:bg-transparent xl:shadow-none ${open ? 'block' : 'hidden'}`}
        >
          <div className="container flex flex-col gap-2 py-4 xl:flex-row xl:items-center xl:gap-5 xl:py-0">
            {PRIMARY_ITEMS.filter((item) => item.href !== '/campanha' || campaignVisible).map(
              (item) => (
                <SmartLink
                  key={item.label}
                  item={item}
                  className={linkClass}
                  onClick={closeMenus}
                />
              ),
            )}
            {[
              { id: 'access', label: 'Acessos', items: ACCESS_ITEMS },
              { id: 'more', label: 'Mais', items: MORE_ITEMS },
            ].map((menu) => (
              <div
                key={menu.id}
                className="relative"
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node))
                    setDropdown((state) => (state === menu.id ? null : state));
                }}
              >
                <button
                  type="button"
                  className={`${linkClass} text-left`}
                  onClick={() => setDropdown((state) => (state === menu.id ? null : menu.id))}
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowDown') {
                      event.preventDefault();
                      if (dropdown === menu.id)
                        headerRef.current?.querySelector<HTMLElement>(`#nav-${menu.id} a`)?.focus();
                      else {
                        focusFirst.current = true;
                        setDropdown(menu.id);
                      }
                    }
                  }}
                  aria-expanded={dropdown === menu.id}
                  aria-controls={`nav-${menu.id}`}
                >
                  {menu.label}
                </button>
                {dropdown === menu.id && (
                  <div
                    id={`nav-${menu.id}`}
                    className="pt-2 xl:absolute xl:right-0 xl:top-full xl:w-72"
                  >
                    <div className="flex flex-col rounded-2xl border border-gray-100 bg-white p-3 shadow-xl">
                      {menu.items.map((item) => (
                        <SmartLink
                          key={item.label}
                          item={item}
                          onClick={closeMenus}
                          className="rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <a
              href={LINKS.delivery}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary mt-2 px-5 py-2 text-sm xl:ml-auto xl:mt-0"
            >
              Compre online
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  return <NavigationMenus key={pathname} />;
}
