const lojas = [
  {
    nome: "Loja América",
    endereco: "Avenida José Antônio Marrone, 464 – Jardim América, Ibitinga/SP",
    telefone: "(16) 3352-7474",
    whatsapp: "(16) 3352-7474",
    maps:
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent("Avenida José Antônio Marrone, 464 – Jardim América, Ibitinga/SP"),
    horario: "Segunda à Sábado: 07:30 às 21h | Domingo: 07:30 às 14h",
  },
  {
    nome: "Loja Perimetral",
    endereco: "Avenida Wilson Pinheiro, 327 – Terras de São Joaquim II, Ibitinga/SP",
    telefone: "(16) 3352-7474",
    whatsapp: "(16) 3352-7474",
    maps:
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent("Avenida Wilson Pinheiro, 327 – Terras de São Joaquim II, Ibitinga/SP"),
    horario: "Segunda à Sábado: 07:30 às 21h | Domingo: 07:30 às 14h",
  },
  {
    nome: "Loja Boraceia",
    endereco: "Rua José Nunes do Amaral, 463 – Centro, Boracéia/SP",
    telefone: "(16) 3352-7474",
    maps:
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent("Rua José Nunes do Amaral, 463 – Centro, Boracéia/SP"),
    horario: "Segunda à Sábado: 07:30 às 21h | Domingo: 07:30 às 14h",
  },
  {
    nome: "Loja Borborema",
    endereco: "Avenida Nicolau Pizzolante, 614 – Centro, Borborema/SP",
    telefone: "(16) 3352-7474",
    maps:
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent("Avenida Nicolau Pizzolante, 614 – Centro, Borborema/SP"),
    horario: "Segunda à Sábado: 07:30 às 21h | Domingo: 07:30 às 14h",
  },
];

export default function LojasPage() {
  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Nossas Lojas</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {lojas.map((l) => (
          <div key={l.nome} className="rounded border p-4">
            <div className="text-lg font-semibold">{l.nome}</div>
            <p className="text-sm">{l.endereco}</p>
            {l.telefone && <p className="text-sm">Fone {l.telefone}</p>}
            {l.whatsapp && <p className="text-sm">WhatsApp {l.whatsapp}</p>}
            {l.horario && <p className="mt-2 text-xs text-gray-600">{l.horario}</p>}
            <a
              href={l.maps}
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
