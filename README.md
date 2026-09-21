# Salina Supermercados

Site institucional da rede Salina Supermercados. ReÃºne ofertas, jornal digital,
campanhas, informaÃ§Ãµes das lojas e canais de atendimento, com gestÃ£o de conteÃºdo
em painel administrativo.

## Funcionalidades

- Site responsivo com histÃ³ria da rede, lojas e acesso aos serviÃ§os externos.
- Jornal semanal em PDF com navegaÃ§Ã£o por pÃ¡ginas, zoom e tela cheia.
- Banners promocionais agendados, com imagens para desktop e celular.
- Ofertas em destaque com ordenaÃ§Ã£o e validade automÃ¡tica no horÃ¡rio de BrasÃ­lia.
- Campanhas com conteÃºdo editÃ¡vel e controle de publicaÃ§Ã£o.
- FormulÃ¡rios de SAC e Trabalhe Conosco, com envio por SMTP.

O painel em `/adm` permite gerenciar jornais, campanhas, banners e ofertas,
incluindo rascunhos, prÃ©vias e publicaÃ§Ã£o. O frontend considera navegaÃ§Ã£o por
teclado, identificaÃ§Ã£o de campos e preferÃªncia por movimento reduzido.

## Stack e arquitetura

Next.js App Router, React, TypeScript e Tailwind CSS compÃµem a interface.
As rotas HTTP executam em Node.js, usam PostgreSQL para persistÃªncia e Nodemailer
para envio de mensagens. A leitura de PDFs utiliza React-PDF e PDF.js.

| DiretÃ³rio    | Responsabilidade                                                                  |
| ------------- | --------------------------------------------------------------------------------- |
| `app/`        | PÃ¡ginas, layouts e APIs pÃºblicas e administrativas                              |
| `components/` | Interface pÃºblica e ferramentas de ediÃ§Ã£o                                      |
| `lib/`        | Contratos compartilhados e serviÃ§os de autenticaÃ§Ã£o, conteÃºdo e armazenamento |
| `migrations/` | EvoluÃ§Ã£o versionada do banco PostgreSQL                                         |
| `scripts/`    | Comandos de desenvolvimento, manutenÃ§Ã£o e diagnÃ³stico                          |
| `tests/`      | Testes unitÃ¡rios, de integraÃ§Ã£o e de navegaÃ§Ã£o                               |

## SeguranÃ§a e persistÃªncia

A autenticaÃ§Ã£o administrativa usa usuÃ¡rios configurados no ambiente, senha com
hash scrypt e sessÃ£o em cookie HttpOnly. As operaÃ§Ãµes administrativas verificam a
sessÃ£o e a origem da requisiÃ§Ã£o; o login possui limitaÃ§Ã£o de tentativas.

Metadados e conteÃºdo ficam no PostgreSQL. PDFs e imagens enviados pelo painel
ficam em armazenamento persistente configurÃ¡vel, com validaÃ§Ã£o de arquivos e
limites de tamanho. Credenciais e configuraÃ§Ãµes privadas ficam fora do Git.

## Desenvolvimento local

Requer Node.js 22.13+ da linha 22 ou Node.js 24 e uma instÃ¢ncia local do PostgreSQL.

```sh
npm ci
```

Copie `.env.example` para `.env.local` e substitua os valores `CHANGE_ME`.
Configure o banco local, `ADM_USERS`, um segredo de sessÃ£o aleatÃ³rio e o hash
gerado por `npm run admin:hash`. Para testar os formulÃ¡rios, configure tambÃ©m um
servidor SMTP de desenvolvimento.

```sh
npm run db:check
npm run db:migrate
npm run dev
```

Abra `http://localhost:3000`. O banco comeÃ§a sem jornais e promoÃ§Ãµes cadastrados;
use o painel para adicionar conteÃºdo.

## VerificaÃ§Ãµes

```sh
npm run lint
npm run typecheck
npm test -- --test-concurrency=1
npm run build -- --webpack
```

Os testes de navegaÃ§Ã£o usam Playwright e exigem um banco PostgreSQL exclusivo de
testes. A variÃ¡vel `TEST_DATABASE_URL` deve apontar para esse banco descartÃ¡vel.

O projeto mantÃ©m entradas para Node.js/systemd e cPanel Passenger (`app.js`).
`.env.production.example` e `deploy/salina-site.service` sÃ£o modelos genÃ©ricos:
substitua os placeholders e adapte o serviÃ§o ao ambiente antes de utilizÃ¡-los.

## CrÃ©ditos

[Desenvolvido por Deivid Peres](https://github.com/deivid01)
