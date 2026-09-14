import Link from 'next/link';

const sections = [
  {
    title: 'Quem somos',
    content: 'O endereço do nosso site é: https://salina.com.br.',
  },
  {
    title: 'Quais dados pessoais coletamos e por quê',
    content:
      'Coletamos dados enviados em formulários, informações técnicas necessárias para segurança e dados de navegação quando aplicável.',
  },
  {
    title: 'Mídia',
    content:
      'Evite enviar imagens com dados de localização incorporados. Visitantes podem extrair esses dados das imagens.',
  },
  {
    title: 'Cookies',
    content:
      'Podemos usar cookies para melhorar a experiência, manter sessões, lembrar preferências e proteger o site contra uso indevido.',
  },
  {
    title: 'Mídia incorporada de outros sites',
    content:
      'Conteúdos incorporados podem coletar dados, usar cookies e rastreamento adicional conforme a política do site de origem.',
  },
  {
    title: 'Análises e compartilhamento de dados',
    content:
      'Dados enviados podem ser verificados por serviços automáticos de segurança, prevenção a abuso e detecção de spam.',
  },
  {
    title: 'Por quanto tempo mantemos seus dados',
    content:
      'Mantemos dados apenas pelo tempo necessário para atendimento, obrigações legais, segurança e melhoria dos serviços.',
  },
  {
    title: 'Seus direitos',
    content:
      'Você pode solicitar acesso, correção, exportação ou remoção de dados pessoais, respeitando obrigações legais e de segurança.',
  },
  {
    title: 'Para onde enviamos seus dados',
    content:
      'Dados podem ser processados por ferramentas internas ou serviços necessários para atendimento e proteção do site.',
  },
  {
    title: 'Informações adicionais e segurança',
    content:
      'Adotamos medidas técnicas e administrativas para proteger dados pessoais contra acesso indevido e incidentes.',
  },
  {
    title: 'Consentimento e direitos do titular (LGPD)',
    content:
      'Para solicitações relacionadas à LGPD, fale com o SAC e informe o direito que deseja exercer.',
  },
];

const highlights = [
  { label: 'Transparência', value: 'Dados tratados com finalidade clara.' },
  { label: 'Controle', value: 'Você pode solicitar acesso e correção.' },
  { label: 'Segurança', value: 'Proteção contra uso indevido e acessos não autorizados.' },
];

export default function PrivacidadePage() {
  return (
    <div className="space-y-10 pb-10">
      <section className="animate-fade-in-up overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-50 via-white to-gray-50 px-6 py-10 opacity-0 shadow-sm md:px-10">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
            Privacidade & LGPD
          </span>
          <div className="space-y-4">
            <h1 className="text-4xl font-bold leading-tight text-gray-900 md:text-5xl">
              Política de Privacidade
            </h1>
            <p className="text-lg text-gray-600">
              Transparência sobre como tratamos seus dados pessoais, quais direitos você possui e
              como falar com nossa equipe.
            </p>
          </div>
          <Link href="/sac" className="btn btn-primary w-fit px-6 py-3">
            Falar com o SAC
          </Link>
        </div>
      </section>

      <section
        className="animate-fade-in-up grid gap-4 opacity-0 md:grid-cols-3"
        style={{ animationDelay: '100ms' }}
      >
        {highlights.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="text-sm font-semibold text-blue-700">{item.label}</div>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.value}</p>
          </div>
        ))}
      </section>

      <section
        className="animate-fade-in-up rounded-2xl bg-white p-6 opacity-0 shadow-sm md:p-8"
        style={{ animationDelay: '200ms' }}
      >
        <div className="mb-6 max-w-2xl">
          <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">Como tratamos seus dados</h2>
          <p className="mt-2 text-gray-600">
            Os tópicos abaixo resumem práticas de coleta, uso, retenção e direitos do titular.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {sections.map((section) => (
            <article
              key={section.title}
              className="rounded-2xl border border-gray-100 bg-gray-50 p-5"
            >
              <h3 className="text-lg font-semibold text-gray-900">{section.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{section.content}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
