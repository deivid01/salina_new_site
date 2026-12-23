# Salina Supermercados

Site institucional da rede Salina Supermercados, com lojas em Ibitinga, Boraceia e
Borborema, no interior de São Paulo. Reúne ofertas, jornal digital, campanhas,
informações das lojas e canais de atendimento. A equipe da rede publica o conteúdo
por um painel administrativo próprio, sem depender de alterações no código.

| Tema claro                                                     | Tema escuro                                                      |
| -------------------------------------------------------------- | ---------------------------------------------------------------- |
| ![Página inicial no tema claro](.github/assets/home-claro.jpg) | ![Página inicial no tema escuro](.github/assets/home-escuro.jpg) |

## Funcionalidades

**Site público**

- Jornal semanal em PDF com navegação por páginas, zoom e tela cheia.
- Banners promocionais agendados, com imagens próprias para desktop e celular.
- Ofertas em destaque que saem do ar na data de validade, no horário de Brasília.
- Campanhas com regulamento em PDF.
- Lojas com endereço, horário de funcionamento e mapa.
- Formulário de SAC e de Trabalhe Conosco, com envio por SMTP. A candidatura aceita
  currículo em anexo e segue para o RH responsável pela loja escolhida.
- Tema claro e escuro, navegação por teclado e respeito à preferência por movimento
  reduzido.

**Painel administrativo (`/adm`)**

- Gestão de jornais, campanhas, banners e ofertas.
- Rascunhos, prévia, agendamento e ordenação antes de publicar.
- As páginas públicas são atualizadas assim que uma alteração é salva.

## Tecnologias

| Camada         | Ferramentas                                                 |
| -------------- | ----------------------------------------------------------- |
| Interface      | Next.js 16 (App Router), React 18, TypeScript, Tailwind CSS |
| Servidor       | Node.js, rotas HTTP do Next.js, Zod, Nodemailer             |
| Dados          | PostgreSQL, com migrações em SQL                            |
| Leitura de PDF | React-PDF e PDF.js                                          |
| Testes         | Executor nativo do Node.js e Playwright                     |

## Estrutura

| Diretório     | Responsabilidade                                                              |
| ------------- | ----------------------------------------------------------------------------- |
| `app/`        | Páginas, layouts e APIs públicas e administrativas                            |
| `components/` | Interface pública e ferramentas de edição                                     |
| `lib/`        | Contratos compartilhados e serviços de autenticação, conteúdo e armazenamento |
| `migrations/` | Evolução versionada do banco PostgreSQL                                       |
| `scripts/`    | Comandos de desenvolvimento, manutenção e diagnóstico                         |
| `tests/`      | Testes unitários, de integração e de navegação                                |
| `deploy/`     | Modelo de serviço systemd                                                     |

## Segurança e persistência

A autenticação administrativa usa usuários configurados no ambiente, senha com
hash scrypt e sessão em cookie HttpOnly. As operações administrativas verificam a
sessão e a origem da requisição; o login possui limitação de tentativas.

Metadados e conteúdo ficam no PostgreSQL. PDFs (até 30 MB) e imagens (até 5 MB)
enviados pelo painel ficam em um diretório persistente configurável, com validação
de tipo e tamanho. Credenciais e configurações privadas ficam fora do Git.

## Desenvolvimento local

Requer Node.js 22.13+ da linha 22 ou Node.js 24 e uma instância local do PostgreSQL.

1. Instale as dependências com `npm ci`.
2. Copie `.env.example` para `.env.local` e substitua os valores `CHANGE_ME`:
   banco local, `ADM_USERS`, um segredo de sessão aleatório e o hash da senha, gerado
   por `npm run admin:hash`. Para testar os formulários, configure também um servidor
   SMTP de desenvolvimento.
3. Prepare o banco e inicie o servidor:

```sh
npm run db:check
npm run db:migrate
npm run dev
```

Abra `http://localhost:3000`. O banco começa sem jornais e promoções cadastrados;
use o painel em `/adm` para adicionar conteúdo.

## Verificações

```sh
npm run lint
npm run typecheck
npm test -- --test-concurrency=1
npm run build -- --webpack
```

Os testes de navegação rodam com `npm run test:e2e`, sobre o build de produção.
Eles **apagam os dados** do banco indicado em `TEST_DATABASE_URL`, que precisa ser
local, descartável e ter o nome terminado em `_test`.

## Implantação

O projeto roda como serviço Node.js com systemd (`npm start`) ou em cPanel com
Passenger (`app.js`). `.env.production.example` e `deploy/salina-site.service` são
modelos genéricos: substitua os placeholders e adapte o serviço ao ambiente antes
de utilizá-los.

`npm run diagnostics` confere a configuração do ambiente, e `/api/health?ready=1`
informa se o banco e o armazenamento estão disponíveis.

## Créditos

[Desenvolvido por Deivid Peres](https://github.com/deivid01)
