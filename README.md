# Salina Supermercados - Site Institucional

Projeto em Next.js 14 (App Router) com TypeScript, Tailwind, React Hook Form, Zod, Framer Motion, React-PDF e Nodemailer.

## Requisitos

- Node.js 18+

## Instalação

```bash
npm install
```

## Execução (dev)

```bash
npm run dev
```

## Build e produção

```bash
npm run build
npm start
```

## Variáveis de ambiente

Copie `.env.example` para `.env` e configure:

- SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
- RH_EMAIL (destino do Trabalhe Conosco)
- SAC_EMAIL (destino do SAC)

## Imagens

- Mova as imagens atuais da pasta `imgs/` para `public/imgs/`.
- Referencie-as como `/imgs/nome-do-arquivo.ext`.

## Jornal semanal

- Adicione o arquivo `public/jornal-semanal.pdf`.
- A página Jornal renderiza o PDF com zoom, paginação e fullscreen.

## Ofertas

- Página `Ofertas` calcula automaticamente a sexta atual e a quinta seguinte.

## Formulários

- `Trabalhe Conosco` envia e-mail com dados e anexo do currículo.
- `SAC` envia e-mail simples para atendimento.

## Menu

- Links externos (Delivery, Cesta Web, Cotação, Webmail, Clube) configurados em `lib/links.ts`.
