'use client';

import Image from 'next/image';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { CAREER_STORES, careerStoreSchema } from '../../lib/careerStores';

const schema = z.object({
  nome: z.string().min(3),
  nascimento: z.string(),
  email: z.string().email(),
  telefone: z.string().min(8),
  cep: z.string().min(8),
  loja: careerStoreSchema,
  setor: z.string().min(2),
  escolaridade: z.string(),
  primeiroEmprego: z.boolean().optional(),
  pcd: z.boolean().optional(),
  sobre: z.string().min(10),
  termos: z.boolean(),
  autorizacaoDados: z.boolean(),
});

const benefits = [
  { icon: '❤️', title: 'Ambiente acolhedor', description: 'Times próximos e rotina colaborativa.' },
  { icon: '📈', title: 'Plano de carreira', description: 'Oportunidades para crescer com a rede.' },
  { icon: '🏥', title: 'Bem-estar', description: 'Valorizamos segurança, inclusão e respeito.' },
];

export default function TrabalheConoscoPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(values: z.infer<typeof schema>, e?: React.BaseSyntheticEvent) {
    const form = e?.target as HTMLFormElement;
    const formData = new FormData(form);

    try {
      const res = await fetch('/api/trabalhe-conosco', { method: 'POST', body: formData });
      if (res.ok) {
        alert('Formulário enviado com sucesso!');
        reset();
      } else {
        const result = await res.json().catch(() => null);
        alert(result?.error || 'Não foi possível enviar agora. Tente novamente mais tarde.');
      }
    } catch {
      alert('Não foi possível conectar ao site. Verifique sua conexão e tente novamente.');
    }
  }

  return (
    <div className="space-y-10 pb-10">
      <section className="animate-fade-in-up overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-50 via-white to-gray-50 opacity-0 shadow-sm">
        <div className="grid items-center gap-8 px-6 py-10 md:grid-cols-[1fr_0.9fr] md:px-10">
          <div className="space-y-5">
            <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
              Carreiras
            </span>
            <div className="space-y-4">
              <h1 className="text-4xl font-bold leading-tight text-gray-900 md:text-5xl">
                Trabalhe Conosco
              </h1>
              <p className="max-w-2xl text-lg text-gray-600">
                Faça parte do Salina: envie seu currículo, conte sua história e escolha a loja de
                interesse.
              </p>
            </div>
          </div>

          <div className="grid gap-3">
            {benefits.map((benefit) => (
              <div
                key={benefit.title}
                className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start gap-4">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl"
                    aria-hidden="true"
                  >
                    {benefit.icon}
                  </span>
                  <div>
                    <h2 className="font-semibold text-gray-900">{benefit.title}</h2>
                    <p className="mt-1 text-sm text-gray-600">{benefit.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className="animate-fade-in-up grid items-start gap-6 opacity-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]"
        style={{ animationDelay: '100ms' }}
      >
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm md:p-8"
          encType="multipart/form-data"
        >
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Dados da candidatura</h2>
            <p className="mt-2 text-gray-600">
              Preencha os campos abaixo para enviar suas informações ao RH.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input className="input" placeholder="Nome completo" {...register('nome')} />
            <input
              className="input"
              type="date"
              placeholder="Data de nascimento"
              {...register('nascimento')}
            />
            <input className="input" type="email" placeholder="E-mail" {...register('email')} />
            <input className="input" placeholder="Telefone" {...register('telefone')} />
            <input className="input" placeholder="CEP" {...register('cep')} />
            <div className="min-w-0 space-y-2 sm:col-span-2">
              <label className="label block" htmlFor="loja">
                Selecione para qual unidade deseja enviar seu currículo
              </label>
              <select
                id="loja"
                className="input"
                defaultValue=""
                required
                aria-invalid={Boolean(errors.loja)}
                aria-describedby={errors.loja ? 'loja-error' : undefined}
                {...register('loja')}
              >
                <option value="">Selecione uma unidade</option>
                {CAREER_STORES.map((loja) => (
                  <option key={loja.id} value={loja.id}>
                    {loja.label}
                  </option>
                ))}
              </select>
              {errors.loja && (
                <p id="loja-error" className="text-sm text-red-600" role="alert">
                  {errors.loja.message}
                </p>
              )}
            </div>
            <input className="input" placeholder="Setor desejado" {...register('setor')} />
            <input
              className="input"
              placeholder="Grau de escolaridade"
              {...register('escolaridade')}
            />

            <label className="flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3 text-sm font-medium text-gray-700">
              <input type="checkbox" {...register('primeiroEmprego')} /> Primeiro emprego?
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3 text-sm font-medium text-gray-700">
              <input type="checkbox" {...register('pcd')} /> PCD?
            </label>

            <textarea
              className="input sm:col-span-2"
              rows={5}
              placeholder="Conte-nos sobre você"
              {...register('sobre')}
            />

            <div className="space-y-2 sm:col-span-2">
              <label className="label">Upload de currículo</label>
              <input
                className="input"
                type="file"
                name="curriculo"
                accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 sm:col-span-2">
              <input type="checkbox" {...register('termos')} /> Aceite dos termos
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 sm:col-span-2">
              <input type="checkbox" {...register('autorizacaoDados')} /> Autorização de uso de
              dados
            </label>

            <button className="btn btn-primary py-3 sm:col-span-2" type="submit">
              Enviar candidatura
            </button>

            {Object.keys(errors).length > 0 && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 sm:col-span-2">
                Verifique os campos destacados.
              </div>
            )}
          </div>
        </form>

        <aside className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex flex-col items-center gap-5">
              <Image
                src="/imgs/QrcodeRH.webp"
                alt="QR Code do canal de RH do Salina Supermercados"
                width={1131}
                height={1600}
                sizes="(max-width: 359px) calc(100vw - 74px), 272px"
                className="h-auto w-full max-w-[17rem] rounded-xl object-contain"
              />
              <div className="w-full">
                <h2 className="text-xl font-semibold text-gray-900">Canal do RH</h2>
                <p className="mt-2 text-base leading-relaxed text-gray-600">
                  Use o QR Code para acessar o canal do RH.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex flex-col items-center gap-5">
              <Image
                src="/imgs/pcd.png"
                alt="Ícone de inclusão PCD"
                width={500}
                height={500}
                sizes="(max-width: 359px) calc(100vw - 74px), 272px"
                className="h-auto w-full max-w-[17rem] rounded-xl object-contain"
              />
              <div className="w-full">
                <h2 className="text-xl font-semibold text-gray-900">Inclusão PCD</h2>
                <p className="mt-2 text-base leading-relaxed text-gray-600">
                  Valorizamos a diversidade e incentivamos candidaturas de PCD.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
