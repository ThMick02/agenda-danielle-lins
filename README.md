# Agenda Danielle Lins — Plataforma Web de Agendamento de Instrumentação Cirúrgica

Aplicação web responsiva (MVP) desenvolvida para substituir o agendamento manual via WhatsApp por uma agenda própria, estruturada e segura para **Danielle Lins** (instrumentadora cirúrgica) e as médicas atendidas.

- Documento formal de abertura do projeto: [TAP.md](./TAP.md) | [TAP.pdf](./TAP.pdf)

## Funcionalidades Implementadas

- **Autenticação e Perfis (`Médica` e `Instrumentadora`):** cadastro de médicas, login com sessão segura (`HttpOnly` JWT) e controle de acesso por perfil (RBAC).
- **Solicitação de Atendimento:** seleção de data, horário, duração estimada, hospital/clínica, valor do serviço (R\$) e anexo obrigatório de **PDF hospitalar** (até 4 MB).
- **Segurança de Documentos PDF:** validação no servidor (extensão, MIME, limite de 4 MB e assinatura binária `%PDF-`), persistência privada na tabela `appointment_pdfs` do PostgreSQL e acesso autenticado exclusivo para a médica solicitante e a instrumentadora.
- **Agenda em 3 Modos (Dia, Semana e Mês):**
  - **Instrumentadora:** visualiza atendimentos aceitos, pendentes e realizados com detalhes completos e alerta visual de conflito.
  - **Médica:** visualiza suas próprias solicitações e vê os horários aceitos de outras médicas como **"Horário Ocupado"** (proteção de privacidade).
- **Aceite, Recusa e Cancelamento:** validação atômica anti-conflito no aceite (impede sobreposição de atendimentos aceitos), motivo opcional na recusa e opção de cancelamento liberando a agenda.
- **Confirmação e Avaliação Pós-Cirurgia:** disponível exclusivamente para a médica solicitante, somente após o término da cirurgia aceita, com nota de **0 a 5 estrelas** e observação opcional (uma única avaliação por atendimento).
- **Notificações In-App:** alertas internos para novas solicitações, aceites, recusas, cancelamentos e avaliações recebidas.

## Deploy na Vercel (Passo a Passo)

O projeto está pronto para rodar na **Vercel** com **PostgreSQL** (sem necessidade de bucket S3 externo no MVP, pois os PDFs ficam protegidos na tabela `appointment_pdfs`):

1. **Suba o projeto para um repositório no GitHub.**
2. **Importe o repositório na [Vercel](https://vercel.com/new):**
   - Framework Preset: **Next.js** (detectado automaticamente).
3. **Conecte um banco PostgreSQL gratuito:**
   - Na aba **Storage** do projeto na Vercel, adicione **Neon** (ou use um banco gratuito do **Supabase** / **Neon**) — isso cria automaticamente a variável `DATABASE_URL`.
4. **Configure a variável de ambiente `JWT_SECRET`:**
   - Em **Settings → Environment Variables**, adicione `JWT_SECRET` com uma string aleatória longa (ex.: 32+ caracteres).
5. **Faça o Deploy** (o script `build` já executa `prisma generate && next build`).
6. **Crie as tabelas e popule a conta da Danielle + dados demo:**
   No terminal local (com a `DATABASE_URL` do Neon/Supabase no seu `.env`):
   ```bash
   npm run db:setup
   ```

## Como Executar Localmente

1. Copie `.env.example` para `.env` e informe sua `DATABASE_URL` (ex.: banco gratuito do [Neon](https://neon.tech) ou PostgreSQL local) e `JWT_SECRET`.
2. Instale e prepare o banco:
   ```bash
   npm install
   npm run db:setup
   npm run dev
   ```
3. Acesse `http://localhost:3000`.

### Contas de Demonstração (criadas pelo seed)

| Perfil | E-mail | Senha |
|---|---|---|
| **Instrumentadora (Danielle Lins)** | `danielle@instrumentacao.com` | `123456` |
| **Médica (Dra. Camila Rocha)** | `camila@medica.com` | `123456` |
| **Médica (Dra. Fernanda Alves)** | `fernanda@medica.com` | `123456` |

## Testes Automatizados

```bash
npm test
```
