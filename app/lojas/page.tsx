import { STORES } from '../../lib/stores';

export default function LojasPage() {
  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Nossas Lojas</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {STORES.map((l) => (
          <div key={l.label} className="rounded border p-4">
            <div className="text-lg font-semibold">{l.label}</div>
            <p className="text-sm">{l.address}</p>
            {l.phone && <p className="text-sm">Fone {l.phone}</p>}
            {l.whatsapp && <p className="text-sm">WhatsApp {l.whatsapp}</p>}
            {l.openingHours && <p className="mt-2 text-xs text-gray-600">{l.openingHours}</p>}
            <a
              href={l.map}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block rounded bg-secondary px-3 py-1 text-white"
            >
              Como chegar
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
