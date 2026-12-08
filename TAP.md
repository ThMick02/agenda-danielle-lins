# Termo de Abertura de Projeto (TAP)

## 1. Identificação do Projeto

| Campo | Informação |
|---|---|
| **Nome do Projeto** | Plataforma Web de Agendamento de Serviços de Instrumentação Cirúrgica — **Agenda Danielle Lins** |
| **Cliente / Patrocinadora** | Danielle Lins (Instrumentadora Cirúrgica Autônoma) |
| **Tipo de Produto** | Aplicação Web Responsiva (MVP) |
| **Data de Abertura** | 07/12/2026 |
| **Versão do Documento** | 1.0 |

---

## 2. Contexto e Justificativa

Danielle Lins atua como instrumentadora cirúrgica autônoma em diversos hospitais e clínicas, sendo acionada diretamente por médicas quando há cirurgias agendadas. Atualmente, todo o fluxo de solicitações, confirmação de disponibilidade, envio de documentos hospitalares e acompanhamento ocorre exclusivamente por conversas avulsas no WhatsApp.

Esse modelo manual provoca:
- Dispersão de informações entre múltiplas conversas;
- Dificuldade de visualizar a agenda consolidada (por dia, semana ou mês);
- Risco elevado de conflito de horários (duplo agendamento);
- Perda ou dificuldade de localizar o arquivo PDF exigido pelo hospital para credenciamento/registro da instrumentadora;
- Ausência de histórico estruturado de atendimentos realizados e avaliações de qualidade.

O projeto justifica-se pela necessidade de centralizar o agendamento, a gestão documental e o histórico de avaliações em uma plataforma web simples, segura e acessível via navegador (desktop e celular).

---

## 3. Objetivos do Projeto

### 3.1 Objetivo Geral
Desenvolver e disponibilizar o MVP de uma plataforma web que substitua o agendamento por WhatsApp por uma agenda própria, estruturada e confiável para a gestão de serviços de instrumentação cirúrgica.

### 3.2 Objetivos Específicos
- Permitir que médicas solicitem atendimentos informando local, data, horário, duração estimada, valor e anexo PDF obrigatório do hospital.
- Disponibilizar à instrumentadora uma caixa de solicitações para aceitar ou recusar atendimentos, bloqueando automaticamente conflitos de horário entre atendimentos aceitos.
- Oferecer visualização de agenda em três modos (**Dia**, **Semana** e **Mês**), respeitando a privacidade entre médicas.
- Permitir a confirmação de realização e avaliação pós-cirurgia (nota de **0 a 5 estrelas** e observação opcional) exclusivamente pela médica solicitante, após a data do procedimento.
- Estruturar o banco de dados de modo preparado para suportar múltiplas instrumentadoras em evoluções futuras.

---

## 4. Escopo do Projeto

### 4.1 Dentro do Escopo (MVP)
- Autenticação de usuários (cadastro de médicas, login, logout) e controle de acesso por perfil (`Médica` e `Instrumentadora`).
- Solicitação de atendimento de instrumentação cirúrgica com upload e visualização segura de arquivo **PDF**.
- Fluxo completo de decisão pela instrumentadora (**Aceitar** ou **Recusar**, com motivo opcional) e opção de **Cancelamento** liberando o horário na agenda.
- Prevenção automática de sobreposição de horários para atendimentos aceitos.
- Visualização de agenda em **Dia**, **Semana** e **Mês**:
  - **Instrumentadora:** visualiza atendimentos aceitos, pendentes e realizados com detalhes completos.
  - **Médica:** visualiza suas próprias solicitações e os horários já ocupados por terceiros de forma mascarada ("Horário Ocupado").
- Confirmação de atendimento realizado e avaliação única (0 a 5 estrelas + observação opcional) após a data da cirurgia.
- Notificações internas no sistema (in-app) para eventos do ciclo de vida da solicitação.

### 4.2 Fora do Escopo do MVP *(sujeito à confirmação com a cliente)*
- Processamento de pagamentos ou cobrança financeira pela plataforma.
- Bot ou integração automatizada com WhatsApp (descartado pela ausência de número profissional dedicado).
- Aplicativo móvel nativo (Android/iOS).

---

## 5. Partes Interessadas (Stakeholders)

| Parte Interessada | Papel | Interesses / Responsabilidades |
|---|---|---|
| **Danielle Lins** | Cliente / Usuária (`Instrumentadora`) | Dona da agenda; aprova/recusa solicitações, valida regras de negócio e itens em aberto. |
| **Médicas Solicitantes** | Usuárias (`Médica`) | Consultam disponibilidade, enviam solicitações com PDF hospitalar, confirmam e avaliam atendimentos. |
| **Equipe de Desenvolvimento** | Execução Técnica | Arquitetura, implementação, testes, documentação e entrega do MVP. |

---

## 6. Requisitos de Alto Nível

### 6.1 Requisitos Funcionais (RF)
- **RF01 — Cadastro e Autenticação:** Usuários possuem nome, e-mail, senha, telefone e perfil (`Médica` ou `Instrumentadora`).
- **RF02 — Criação de Solicitação:** A médica seleciona data/horário na agenda e informa local (hospital/clínica), data, horário, duração, valor (R\$) e anexa arquivo PDF obrigatório.
- **RF03 — Aceite e Recusa:** A instrumentadora visualiza solicitações pendentes, consulta o PDF anexado e decide aceitar ou recusar (com motivo opcional).
- **RF04 — Controle de Conflito de Horários:** O sistema impede que dois atendimentos aceitos se sobreponham na agenda da instrumentadora.
- **RF05 — Agenda Multi-Visualização:** Exibição nos modos **Dia**, **Semana** e **Mês**, destacando status distintos.
- **RF06 — Ciclo de Vida de Status:** `Pendente` → `Aceita` ou `Recusada` → (se aceita) `Realizada` após confirmação da médica, além de `Cancelada` caso haja desistência.
- **RF07 — Confirmação e Avaliação Pós-Cirurgia:** Somente após a data/hora do atendimento aceito, a médica solicitante confirma a realização, atribui nota de 0 a 5 estrelas e opcionalmente registra observação (uma única avaliação por atendimento).
- **RF08 — Notificações no Sistema:** Alertas internos sobre novas solicitações, aceites, recusas, cancelamentos e avaliações recebidas.

### 6.2 Requisitos Não Funcionais (RNF)
- **RNF01 — Responsividade:** Interface web mobile-first utilizável confortavelmente em smartphones e desktops.
- **RNF02 — Segurança e Privacidade (LGPD):** Senhas armazenadas com hash seguro; PDFs armazenados fora de pastas públicas e servidos apenas mediante autenticação e autorização (somente a médica autora ou a instrumentadora).
- **RNF03 — Integridade de Dados:** Validação estrita de arquivos PDF (MIME e assinatura binária `%PDF-`), validação transacional contra conflitos de horário e unicidade de avaliação por atendimento.
- **RNF04 — Escalabilidade Estrutural:** Modelo de dados com identificação de `instrumentadora` por solicitação, permitindo expansão futura para múltiplas profissionais.

---

## 7. Premissas, Restrições e Itens a Confirmar

### Premissas Adotadas no MVP
1. **Profissional única inicialmente:** O sistema opera focado na Danielle Lins, mas o modelo de dados já prevê `instrumentalistId`.
2. **Anexo PDF:** Exigido na criação da solicitação (validado quanto ao formato `.pdf` e limite de 10 MB).
3. **Duração do atendimento:** Definida na solicitação (padrão de 2 horas, editável), permitindo verificação precisa de conflito por intervalo de tempo.
4. **Motivo de recusa e notificações:** Motivo opcional na recusa e notificações in-app habilitadas no MVP.
5. **Status de cancelamento:** Suportado para desistências antes ou após o aceite, liberando imediatamente o horário na agenda.

### Itens Pendentes de Validação Formal com a Cliente
- Confirmar se o PDF deve permanecer obrigatório na criação ou se pode ser enviado apenas antes do aceite.
- Confirmar se a recusa deve exigir justificativa obrigatória e se há necessidade de envio de e-mail externo além das notificações internas.
- Confirmar duração padrão das cirurgias e política de cancelamento pós-aceite.
- Confirmar formalmente os itens fora do escopo (pagamento, WhatsApp, app nativo).

---

## 8. Riscos Principais e Mitigação

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Conflito de agenda por dois aceites simultâneos | Média | Alto | Validação de sobreposição em transação atômica no servidor antes de confirmar o aceite. |
| Exposição indevida de PDFs hospitalares ou dados de outras médicas | Baixa | Alto | Controle de acesso (RBAC) em todas as rotas, mascaramento de agenda para médicas e download de PDF exclusivamente via rota autenticada. |
| Baixa adesão no uso por celular (ambiente hospitalar) | Média | Médio | Design responsivo *mobile-first*, formulários enxutos e ações de um clique na agenda. |
| Ambiguidade nos itens `(a confirmar)` | Alta | Médio | Implementação flexível e configurável das regras sensíveis (duração, motivo, cancelamento). |

---

## 9. Marcos e Cronograma Macro

| Fase | Entregável Principal | Status |
|---|---|---|
| **Fase 1** | Setup do projeto, banco de dados, autenticação e perfis (`Médica` / `Instrumentadora`) | Planejado |
| **Fase 2** | Upload seguro de PDF e criação/listagem de solicitações | Planejado |
| **Fase 3** | Agenda (Dia, Semana, Mês), aceite/recusa e bloqueio de conflito | Planejado |
| **Fase 4** | Confirmação pós-cirurgia, avaliação (0–5 estrelas) e notificações in-app | Planejado |
| **Fase 5** | Testes automatizados, massa de dados demonstrativa e validação final | Planejado |

---

## 10. Critérios de Sucesso do MVP

- Médicas conseguem cadastrar-se, visualizar disponibilidade real e abrir solicitações com anexo PDF sem recorrer ao WhatsApp.
- Danielle consegue visualizar a agenda em Dia, Semana e Mês, revisar o PDF e aceitar/recusar pedidos sem possibilidade de duplo agendamento.
- Avaliações pós-cirurgia respeitam rigorosamente todas as regras (apenas aceitos, após a data, única avaliação, somente pela médica solicitante).
- Sistema validado por testes automatizados de regras de negócio e build limpo.

---

## 11. Aprovação

| Papel | Nome | Data | Assinatura / Aceite |
|---|---|---|---|
| Patrocinadora / Cliente | Danielle Lins | ____/____/2026 | ______________________ |
| Responsável Técnico | Equipe do Projeto | 07/12/2026 | ______________________ |
