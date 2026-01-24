const sections = [
  {
    title: "Quem somos",
    content: "O endereço do nosso site é: https://salina.com.br.",
  },
  {
    title: "Quais dados pessoais coletamos e por quê",
    content:
      "Comentários: coletamos dados do formulário, IP e dados do navegador para detecção de spam. Um hash do e-mail pode ser enviado ao Gravatar (https://automattic.com/privacy/).",
  },
  {
    title: "Mídia",
    content:
      "Evite enviar imagens com dados de localização (EXIF GPS). Visitantes podem extrair esses dados das imagens.",
  },
  {
    title: "Cookies",
    content:
      "Ao comentar, você pode salvar nome, e-mail e site em cookies por 1 ano. Cookies de login duram 2 dias (ou 2 semanas se 'Lembrar-me'). Cookies de opções de tela duram 1 ano. Um cookie temporário verifica se o navegador aceita cookies e é descartado ao fechar o navegador.",
  },
  {
    title: "Mídia incorporada de outros sites",
    content:
      "Conteúdos incorporados (vídeos, imagens, artigos) podem coletar dados, usar cookies e rastreamento adicional conforme a política do site de origem.",
  },
  {
    title: "Análises e compartilhamento de dados",
    content:
      "Comentários podem ser verificados por serviço automático de detecção de spam.",
  },
  {
    title: "Por quanto tempo mantemos seus dados",
    content:
      "Comentários e metadados são mantidos indefinidamente. Usuários registrados podem ver, editar ou excluir seus dados pessoais (exceto username).",
  },
  {
    title: "Seus direitos",
    content:
      "Você pode solicitar um arquivo exportado dos dados que mantemos sobre você ou pedir a remoção, exceto dados que somos obrigados a manter por motivos legais ou de segurança.",
  },
  {
    title: "Para onde enviamos seus dados",
    content: "Comentários de visitantes podem ser marcados por serviço automático de detecção de spam.",
  },
  {
    title: "Informações adicionais e segurança",
    content:
      "Proteção de dados, procedimentos contra violação, dados de terceiros e decisões automatizadas seguem as práticas internas da empresa.",
  },
  {
    title: "Consentimento e direitos do titular (LGPD)",
    content:
      "CLIQUE AQUI para dar o seu consentimento ao Salina Supermercados. CLIQUE AQUI para preencher o formulário de Solicitação de Direitos do Titular (LGPD) ou faça o DOWNLOAD para imprimir o Formulário e entregar na loja mais próxima, com documento com foto e CPF.",
  },
];

export default function PrivacidadePage() {
  return (
    <div className="space-y-6 pb-10">
      <section className="card p-6 space-y-3">
        <p className="pill bg-primary/10 text-primary">Privacidade & LGPD</p>
        <h1 className="text-3xl font-bold text-slate-900">Política de Privacidade</h1>
        <p className="text-slate-600">Transparência sobre como tratamos seus dados pessoais.</p>
      </section>

      <div className="card p-6 space-y-5">
        {sections.map((s) => (
          <div key={s.title} className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900">{s.title}</h2>
            <p className="text-slate-700 text-sm leading-relaxed">{s.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
