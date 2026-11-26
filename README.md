# Sistema de Locação de Veículos

Aplicação Full Stack para gestão de locação de veículos desenvolvida com Node.js, Express, TypeScript, Prisma ORM, MySQL, JWT, bcrypt e React.

## Integrante do Grupo

- Jonnathan Vituriano da Costa — 32642699 / jonnathanvituriano

## Funcionalidades

- **Autenticação e Autorização**:
  - Cadastro de usuários com hash de senha utilizando `bcrypt`.
  - Login com verificação de credenciais e emissão de token JWT (`Authorization: Bearer <token>`).
  - Proteção de rotas de veículos e locações via middleware de autenticação (`authMiddleware`).
  - Controle de acesso por proprietário: cada usuário consulta e finaliza apenas as próprias locações.
- **Veículos**:
  - Cadastro de veículos validando placa única e valor da diária positivo.
  - Listagem completa da frota e filtro por veículos disponíveis (`GET /api/veiculos?disponivel=true`).
- **Locações**:
  - Registro de locação com atualização atômica de disponibilidade dentro de transação Prisma (`prisma.$transaction`).
  - Cálculo do valor total no backend considerando cada fração de 24 horas como uma diária completa.
  - Listagem de locações do usuário autenticado (ativas e histórico de finalizadas) com dados do veículo via `include`/`select`.
  - Finalização/devolução de locação registrando a data efetiva de devolução e liberando o veículo.
- **Interface Web (React)**:
  - Formulários controlados para cadastro, login, veículos e locações, atualização imediata da interface após operações e mensagens claras de sucesso/erro.

## Arquitetura e Decisões Técnicas

O backend segue a separação em camadas:
- `backend/src/routes`: mapeamento dos endpoints REST (`/api/auth`, `/api/veiculos`, `/api/locacoes`).
- `backend/src/controllers`: extração de parâmetros HTTP e envio de respostas com códigos de status adequados (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`).
- `backend/src/services`: validações de entrada, regras de negócio, controle transacional e consultas via Prisma.
- `backend/src/middlewares`: validação do token JWT (`authMiddleware`) e tratamento centralizado de exceções (`errorMiddleware`).
- `backend/prisma`: definição do `schema.prisma`, migrations versionadas e script de `seed.ts`.

O controle de concorrência ao alugar um veículo é garantido por transação (`prisma.$transaction`) combinada com atualização condicional atômica (`updateMany` filtrando `id` e `disponivel: true`), impedindo duas locações ativas simultâneas para o mesmo veículo.

## Requisitos de Execução

- Node.js 20+
- npm 10+
- MySQL 8+

## Configuração do Banco de Dados e Instalação

### 1. Clonar o repositório

```bash
git clone https://github.com/JonnathanVituriano/TrabalhoProjetoBack.git
cd TrabalhoProjetoBack
```

### 2. Configurar e iniciar o Backend

```bash
cd backend
npm install
```

Crie o arquivo `.env` a partir do `.env.example` e ajuste a URL do seu banco MySQL e o segredo JWT:

```bash
cp .env.example .env
```

Exemplo de `.env`:

```env
PORT=3001
DATABASE_URL="mysql://usuario:senha@localhost:3306/locadora_veiculos"
JWT_SECRET="sua_chave_secreta"
JWT_EXPIRES_IN="1d"
```

Certifique-se de que o banco `locadora_veiculos` exista no MySQL (ou permita que o Prisma o crie) e execute as migrations e o seed:

```bash
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
```

Inicie o servidor backend em modo de desenvolvimento:

```bash
npm run dev
```

A API estará disponível em `http://localhost:3001/api`.

### 3. Configurar e iniciar o Frontend

Em outro terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

A interface React estará disponível em `http://localhost:5173`.

## Dados de Exemplo (Seed)

Após executar `npm run prisma:seed`, estarão disponíveis:
- Usuário demo: `cliente@locadora.com` / senha `123456`
- 4 veículos pré-cadastrados (3 disponíveis e 1 com locação ativa) e 1 locação finalizada no histórico.

## Endpoints da API

- `POST /api/auth/cadastro` — Cadastra um novo usuário.
- `POST /api/auth/login` — Autentica e retorna token JWT e dados do usuário.
- `GET /api/auth/me` — Retorna dados do usuário autenticado (requer Bearer token).
- `POST /api/veiculos` — Cadastra um veículo (requer Bearer token).
- `GET /api/veiculos` — Lista veículos; aceita `?disponivel=true` (requer Bearer token).
- `POST /api/locacoes` — Registra uma nova locação (requer Bearer token).
- `GET /api/locacoes` — Lista locações ativas e histórico do usuário autenticado (requer Bearer token).
- `PATCH /api/locacoes/:id/finalizar` — Finaliza uma locação ativa do usuário autenticado (requer Bearer token).
