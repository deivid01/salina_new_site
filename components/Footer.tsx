import Link from 'next/link';
import { STORE_HOURS } from '../lib/stores';
import { FaFacebookF, FaInstagram, FaWhatsapp } from 'react-icons/fa';
import { LINKS } from '../lib/links';

const socialLinks = [
  { name: 'Instagram', href: '#', icon: FaInstagram },
  { name: 'Facebook', href: '#', icon: FaFacebookF },
  { name: 'WhatsApp', href: LINKS.whatsappOfertas, icon: FaWhatsapp },
];

const quickLinks = [
  { label: 'Ofertas', href: '/ofertas' },
  { label: 'Jornal', href: '/jornal' },
  { label: 'Lojas', href: '/lojas' },
  { label: 'Trabalhe', href: '/trabalhe-conosco' },
  { label: 'Privacidade', href: '/privacidade' },
];

export default function Footer() {
  return (
    <footer className="mt-16 bg-gradient-to-b from-gray-900 via-gray-900 to-[#0b1328] text-white">
      <div className="container grid gap-10 py-12 md:grid-cols-3">
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-lg">
              <img
                src="/imgs/logo%20ideal.png"
                alt="Logo Salina"
                className="h-8 w-8 object-contain"
              />
            </div>
            <div>
              <div className="text-lg font-semibold">Salina Supermercados</div>
              <p className="text-sm text-gray-300">Qualidade, proximidade e ofertas toda semana.</p>
            </div>
          </div>

          <div className="space-y-1 text-sm">
            <div className="font-semibold text-white">Central de Atendimento</div>
            <a
              href="tel:+551633527474"
              className="block text-gray-300 transition-colors hover:text-blue-300"
            >
              (16) 3352-7474
            </a>
            <p className="text-gray-300">Atende todas as unidades</p>
            <Link
              href="/sac"
              className="inline-flex font-medium text-blue-300 transition-colors hover:text-white"
            >
              Fale com o SAC
            </Link>
          </div>

          <div className="flex gap-4">
            {socialLinks.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.name}
                  href={item.href}
                  target={item.href.startsWith('http') ? '_blank' : undefined}
                  rel={item.href.startsWith('http') ? 'noreferrer' : undefined}
                  aria-label={item.name}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-700 text-white transition-colors hover:bg-blue-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="font-semibold text-white">Atendimento</div>
          <div className="space-y-2 text-sm text-gray-300">
            <div>
              <p className="font-semibold text-white">Ibitinga · América e Perimetral</p>
              <p>{STORE_HOURS.ibitinga}</p>
              <p>{STORE_HOURS.domingo}</p>
            </div>
            <div className="pt-3">
              <p className="font-semibold text-white">Borborema e Boraceia</p>
              <p>{STORE_HOURS.outras}</p>
              <p>{STORE_HOURS.domingo}</p>
            </div>
          </div>
          <Link
            href="/sac"
            className="inline-flex font-medium text-blue-300 transition-colors hover:text-white"
          >
            Enviar mensagem ao SAC
          </Link>
        </div>

        <div className="space-y-3">
          <div className="font-semibold text-white">Links rápidos</div>
          <ul className="space-y-2 text-sm text-gray-300">
            {quickLinks.map((item) => (
              <li key={item.label}>
                <Link className="transition-colors hover:text-blue-300" href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-gray-300">
        <p>© 2026 Salina Supermercados. Todos os direitos reservados.</p>
        <p className="mt-2">
          <a
            href="https://github.com/deivid01"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-sm text-gray-300 transition-colors hover:text-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900"
          >
            Feito por Deivid Peres
          </a>
        </p>
      </div>
    </footer>
  );
}
