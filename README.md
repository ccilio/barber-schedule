# BarberSchedule

Sistema full-stack de agendamento online para barbearias, com fluxo de reserva em tempo real para clientes e painel de gestão para barbeiros e administradores.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B)

O projeto resolve um problema real de agenda em barbearias: calcular horários disponíveis dinamicamente conforme a duração de cada serviço, respeitar expediente e intervalo de almoço, impedir reservas simultâneas no mesmo horário (*double-booking*) e separar permissões entre clientes e profissionais.

## Sumário

- [Preview](#preview)
- [Funcionalidades](#funcionalidades)
- [Destaques de engenharia e arquitetura](#destaques-de-engenharia-e-arquitetura)
- [Stack tecnológica](#stack-tecnológica)
- [Modelagem do banco de dados](#modelagem-do-banco-de-dados)
- [Endpoints da API](#endpoints-da-api)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Como executar localmente](#como-executar-localmente)
- [Contas de demonstração](#contas-de-demonstração)
- [Roadmap](#roadmap)
- [Autor](#autor)
- [Licença](#licença)

## Preview

**Deploy:** _em breve_ <!-- Substitua por: [Acessar a aplicação](https://SEU-PROJETO.vercel.app) -->

| Home | Agendamento | Painel do Barbeiro |
| :---: | :---: | :---: |
| _print em breve_ | _print em breve_ | _print em breve_ |

<!--
Salve os prints em docs/screenshots/ e substitua cada "_print em breve_" por:
![Home](docs/screenshots/home.png)
![Agendamento](docs/screenshots/agendar.png)
![Painel do Barbeiro](docs/screenshots/barbeiro.png)
-->

## Funcionalidades

### Cliente

- Cadastro, login e logout com sessão persistida em cookie seguro.
- Vitrine de serviços com descrição, preço e duração.
- Agendamento guiado passo a passo: serviço, barbeiro, data e grade de horários livres em tempo real.
- Histórico completo em **Meus Agendamentos**.
- Cancelamento online respeitando a regra de no mínimo **2 horas de antecedência**.

### Barbeiro / Administrador

- Painel com indicadores de atendimentos agendados, concluídos e receita prevista/realizada.
- Filtro da agenda por data ou visão geral de todos os dias.
- Atualização de status dos atendimentos: **Concluir**, **Falta** e **Cancelar**.
- Cadastro de novos serviços no catálogo.

> [!NOTE]
> O barbeiro visualiza e gerencia apenas a própria agenda. O perfil `ADMIN` possui visão global pela API.

## Destaques de engenharia e arquitetura

### Prevenção contra double-booking

A verificação de conflito e a criação da reserva executam dentro da mesma transação (`prisma.$transaction`) com nível de isolamento `Serializable` no PostgreSQL. Mesmo que dois clientes confirmem o mesmo horário no mesmo milissegundo, apenas uma reserva é concluída.

| Situação | Resposta HTTP |
| --- | --- |
| Intervalo já ocupado por outro agendamento ativo | `409 Conflict` |
| Conflito de serialização entre transações simultâneas (`P2034`) | `409 Conflict` |

A detecção de conflito compara intervalos completos (`startsAt < novoFim` e `endsAt > novoInicio`), cobrindo serviços de durações diferentes (30 min, 60 min, etc.) em vez de comparar apenas o horário inicial.

### Motor de disponibilidade desacoplado

O arquivo `lib/scheduling.ts` concentra a lógica de agenda em funções puras, sem acoplamento com banco de dados ou framework. A grade de horários livres é gerada em intervalos de 30 minutos considerando:

- duração real do serviço selecionado;
- expediente do barbeiro para aquele dia da semana;
- exclusão automática de horários que invadem o intervalo de almoço;
- agendamentos ativos (`SCHEDULED`) já registrados;
- bloqueio de datas e horários passados;
- fuso horário de Brasília (`America/Sao_Paulo` / `-03:00`).

### Autenticação e controle de acesso (RBAC)

- Autenticação própria sem bibliotecas prontas: hash de senhas com `bcryptjs` e JWT assinado com `jose` (`HS256`, validade de 7 dias).
- Sessão armazenada em cookie `httpOnly`, `sameSite: "lax"` e `secure` em produção.
- O cadastro público (`POST /api/auth/register`) sempre grava `role: "CLIENT"` no servidor, ignorando qualquer perfil enviado pelo cliente.
- Todas as rotas protegidas validam sessão, perfil e posse do recurso no back-end, além de validar o corpo das requisições com `Zod`.

### Precisão financeira e performance

- **Valores monetários em centavos:** preços são persistidos como inteiros (`priceInCents`), evitando erros de arredondamento de ponto flutuante; a conversão para BRL ocorre apenas na camada de exibição (`lib/format.ts`).
- **Streaming na página inicial:** a vitrine de serviços roda em um Server Component consultando o PostgreSQL dentro de `<Suspense>`, exibindo um *skeleton* durante o carregamento.

## Stack tecnológica

| Camada | Tecnologia |
| --- | --- |
| Framework (front-end e back-end) | Next.js 16 (App Router, Turbopack) |
| Interface | React 19, Tailwind CSS 4, Lucide React |
| Linguagem | TypeScript |
| Banco de dados | PostgreSQL (Neon) |
| ORM | Prisma 7 com `@prisma/adapter-pg` |
| Autenticação | `jose` e `bcryptjs` |
| Validação | Zod |
| Scripts | `tsx` (seed do banco) |

## Modelagem do banco de dados

```mermaid
erDiagram
    User ||--o{ Schedule : "define expediente"
    User ||--o{ Appointment : "agenda como cliente"
    User ||--o{ Appointment : "atende como barbeiro"
    Service ||--o{ Appointment : "é reservado em"

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        string phone "opcional"
        Role role "CLIENT, BARBER ou ADMIN"
        datetime createdAt
        datetime updatedAt
    }

    Service {
        string id PK
        string name
        string description "opcional"
        int priceInCents
        int durationMinutes
        boolean active
        datetime createdAt
        datetime updatedAt
    }

    Schedule {
        string id PK
        string barberId FK
        int dayOfWeek "0 = domingo, 6 = sábado"
        string startTime
        string endTime
        string breakStart "opcional"
        string breakEnd "opcional"
    }

    Appointment {
        string id PK
        string clientId FK
        string barberId FK
        string serviceId FK
        datetime startsAt
        datetime endsAt
        AppointmentStatus status
        string notes "opcional"
        datetime createdAt
        datetime updatedAt
    }
```

- `Schedule` utiliza chave única composta (`barberId`, `dayOfWeek`).
- `AppointmentStatus`: `SCHEDULED`, `COMPLETED`, `CANCELED` e `NO_SHOW`.

## Endpoints da API

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Público | Cadastra um cliente (`role: CLIENT`) e cria a sessão |
| `POST` | `/api/auth/login` | Público | Autentica o usuário e emite o cookie JWT `httpOnly` |
| `POST` | `/api/auth/logout` | Público | Encerra a sessão removendo o cookie |
| `GET` | `/api/auth/me` | Autenticado | Retorna os dados da sessão atual |
| `GET` | `/api/services` | Público | Lista serviços ativos (`?includeInactive=true` disponível para Barbeiro/Admin) |
| `POST` | `/api/services` | Barbeiro / Admin | Cadastra um novo serviço |
| `GET` | `/api/barbers` | Público | Lista barbeiros e respectivos expedientes |
| `GET` | `/api/availability?barberId=&serviceId=&date=YYYY-MM-DD` | Público | Calcula dinamicamente os horários disponíveis |
| `GET` | `/api/appointments?date=YYYY-MM-DD` | Autenticado | Lista agendamentos conforme o perfil (`date` opcional) |
| `POST` | `/api/appointments` | Autenticado | Cria uma reserva em transação serializável |
| `PATCH` | `/api/appointments/[id]` | Autenticado | Cliente cancela (regra das 2h); barbeiro ou admin atualiza o status |

## Estrutura de pastas

```text
barber-schedule/
├── app/
│   ├── api/                 # Route Handlers (auth, services, barbers, availability, appointments)
│   ├── agendar/             # Fluxo de agendamento
│   ├── barbeiro/            # Painel de gestão do barbeiro
│   ├── cadastro/            # Criação de conta
│   ├── login/               # Autenticação com atalho de contas demo
│   ├── meus-agendamentos/   # Histórico e cancelamento do cliente
│   ├── layout.tsx
│   └── page.tsx             # Landing page com vitrine de serviços
├── components/              # Componentes compartilhados (Navbar)
├── lib/
│   ├── auth.ts              # Sessão, JWT e hash de senha
│   ├── format.ts            # Formatação de moeda, datas e status
│   ├── prisma.ts            # Singleton do Prisma Client
│   └── scheduling.ts        # Motor de disponibilidade (funções puras)
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── public/                  # Arquivos estáticos
└── prisma7.config.ts        # Configuração do Prisma CLI
```

O Prisma Client é gerado localmente em `generated/prisma` (diretório ignorado no Git).

## Como executar localmente

### Pré-requisitos

- Node.js 20.19+, 22.12+ ou 24+
- Banco PostgreSQL (por exemplo, um projeto gratuito no [Neon](https://neon.tech))

### 1. Clonar e instalar dependências

```bash
git clone [https://github.com/ccilio/barber-schedule.git](https://github.com/ccilio/barber-schedule.git)
cd barber-schedule
npm install
```

### 2. Configurar as variáveis de ambiente

Crie o arquivo `.env` a partir do modelo:

```bash
# Linux / macOS / Git Bash
cp .env.example .env

# Windows (CMD)
copy .env.example .env
```

Preencha as variáveis no `.env`:

```env
DATABASE_URL="postgresql://USUARIO:SENHA@HOST/BANCO?sslmode=require"
AUTH_SECRET="cole-aqui-a-chave-gerada"
```

Para gerar uma `AUTH_SECRET` segura:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Preparar o banco de dados

```bash
npx prisma migrate dev
npx prisma generate
npx tsx prisma/seed.ts
```

### 4. Iniciar a aplicação

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

## Contas de demonstração

Criadas automaticamente pelo `prisma/seed.ts`. A tela `/login` conta com botões de preenchimento rápido para testar os dois fluxos.

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Barbeiro | `barbeiro@barbershop.com` | `123456` |
| Cliente | `cliente@barbershop.com` | `123456` |

O barbeiro de demonstração atende de terça a sábado, das 09h às 19h, com intervalo de almoço das 12h às 13h.

> [!WARNING]
> Estas credenciais são públicas e exclusivas para demonstração. Utilize apenas dados fictícios ao testar o ambiente publicado.

## Roadmap

- [ ] Testes unitários automatizados para o motor de disponibilidade (`lib/scheduling.ts`)
- [ ] Deploy em produção na Vercel
- [ ] Edição de expediente e bloqueio de folgas pelo painel do barbeiro
- [ ] Validação de alinhamento à grade de 30 minutos no back-end
- [ ] Validação estrita de transições de status (*state machine*) nos agendamentos
- [ ] *Rate limiting* nas rotas de autenticação

## Autor

**Gabriel Cecilio**

- GitHub: [@ccilio](https://github.com/ccilio)
- LinkedIn: [seu-perfil](https://www.linkedin.com/in/SEU-PERFIL)
- E-mail: `seu-email@exemplo.com`

## Licença

Distribuído sob a licença MIT. Consulte o arquivo [LICENSE](LICENSE) para mais informações.
