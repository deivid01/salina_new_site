"use client";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const schema = z.object({
  nome: z.string().min(3),
  nascimento: z.string(),
  email: z.string().email(),
  telefone: z.string().min(8),
  cep: z.string().min(8),
  loja: z.enum(["Loja América", "Loja Perimetral", "Loja Boraceia", "Loja Borborema"]),
  setor: z.string().min(2),
  escolaridade: z.string(),
  primeiroEmprego: z.boolean().optional(),
  pcd: z.boolean().optional(),
  sobre: z.string().min(10),
  termos: z.boolean(),
  autorizacaoDados: z.boolean(),
});

export default function TrabalheConoscoPage() {
  const { register, handleSubmit, formState: { errors }, reset } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(values: z.infer<typeof schema>, e?: React.BaseSyntheticEvent) {
    const form = e?.target as HTMLFormElement;
    const formData = new FormData(form);

    const res = await fetch("/api/trabalhe-conosco", { method: "POST", body: formData });
    if (res.ok) {
      alert("Formulário enviado com sucesso!");
      reset();
    } else {
      alert("Falha ao enviar. Tente novamente.");
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <section className="card p-6 space-y-3">
        <p className="pill bg-primary/10 text-primary">Carreiras</p>
        <h1 className="text-3xl font-bold text-slate-900">Trabalhe Conosco</h1>
        <p className="text-slate-600">Faça parte do Salina: envie seu currículo, conte sua história e escolha a loja de interesse.</p>
      </section>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="card grid grid-cols-1 gap-4 p-6 sm:grid-cols-2"
        encType="multipart/form-data"
      >
        <input className="input" placeholder="Nome completo" {...register("nome")} />
        <input className="input" type="date" placeholder="Data de nascimento" {...register("nascimento")} />
        <input className="input" type="email" placeholder="E-mail" {...register("email")} />
        <input className="input" placeholder="Telefone" {...register("telefone")} />
        <input className="input" placeholder="CEP" {...register("cep")} />
        <select className="input" {...register("loja")}>
          {["Loja América","Loja Perimetral","Loja Boraceia","Loja Borborema"].map(l => <option key={l} value={l}>{l}</option>)}
        </select>
        <input className="input" placeholder="Setor desejado" {...register("setor")} />
        <input className="input" placeholder="Grau de escolaridade" {...register("escolaridade")} />
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" {...register("primeiroEmprego")} /> Primeiro emprego?</label>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" {...register("pcd")} /> PCD?</label>
        <textarea className="input sm:col-span-2" rows={4} placeholder="Conte-nos sobre você" {...register("sobre")} />
        <div className="sm:col-span-2 space-y-2">
          <label className="label">Upload de currículo</label>
          <input className="input" type="file" name="curriculo" accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
        </div>
        <label className="flex items-center gap-2 sm:col-span-2 text-sm font-medium text-slate-700"><input type="checkbox" {...register("termos")} /> Aceite dos termos</label>
        <label className="flex items-center gap-2 sm:col-span-2 text-sm font-medium text-slate-700"><input type="checkbox" {...register("autorizacaoDados")} /> Autorização de uso de dados</label>
        <button className="btn btn-primary sm:col-span-2" type="submit">Enviar</button>
        {Object.keys(errors).length > 0 && (
          <div className="sm:col-span-2 text-sm text-red-600">Verifique os campos destacados.</div>
        )}
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="card flex items-center gap-4 p-4">
          <img src="/imgs/QrcodeRH.webp" alt="QR Code RH" className="h-20 w-20 object-contain" />
          <div>
            <div className="text-lg font-semibold">Envie seu currículo</div>
            <p className="text-sm text-slate-600">Use o QR Code para acessar o canal do RH.</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-4">
          <img src="/imgs/pcd.png" alt="PCD" className="h-20 w-20 object-contain" />
          <div>
            <div className="text-lg font-semibold">Inclusão PCD</div>
            <p className="text-sm text-slate-600">Valorizamos a diversidade e incentivamos candidaturas de PCD.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
