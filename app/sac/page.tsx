"use client";
import { useState } from "react";

export default function SACPage() {
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const res = await fetch("/api/sac", { method: "POST", body: formData });
    setLoading(false);
    if (res.ok) alert("Mensagem enviada!"); else alert("Falha ao enviar.");
    e.currentTarget.reset();
  }

  return (
    <div className="space-y-6 pb-8">
      <section className="card p-6 space-y-3">
        <p className="pill bg-secondary/10 text-secondary">Atendimento</p>
        <h1 className="text-3xl font-bold text-slate-900">SAC</h1>
        <p className="text-slate-600">Envie sua mensagem e nossa equipe retorna o mais rápido possível.</p>
      </section>

      <div className="grid gap-6 md:grid-cols-3">
        <form onSubmit={onSubmit} className="card p-6 space-y-3 md:col-span-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input name="nome" className="input" placeholder="Nome" required />
            <input name="email" type="email" className="input" placeholder="E-mail" required />
            <input name="telefone" className="input" placeholder="Telefone" />
            <input name="assunto" className="input" placeholder="Assunto" />
            <textarea name="mensagem" className="input sm:col-span-2" rows={4} placeholder="Mensagem" required />
          </div>
          <button className="btn btn-primary w-full sm:w-auto" type="submit" disabled={loading}>{loading ? "Enviando..." : "Enviar"}</button>
        </form>

        <div className="card p-6 space-y-3">
          <div className="font-semibold text-slate-900">Horário de atendimento</div>
          <p className="text-sm text-slate-600">Segunda à Sábado: 07:30 às 21h | Domingo: 07:30 às 14h.</p>

          <div className="font-semibold text-slate-900">Telefones por loja</div>
          <ul className="text-sm space-y-1 text-slate-700">
            <li>América: (16) 3352-7474</li>
            <li>Perimetral: (16) 3352-7474</li>
            <li>Boraceia: (16) 3352-7474</li>
            <li>Borborema: (16) 3352-7474</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
