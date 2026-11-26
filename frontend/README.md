# Guia Rápido — Configuração com XAMPP e Execução

Este guia explica de forma direta como configurar o banco MySQL pelo **XAMPP**, definir `DATABASE_URL` e `JWT_SECRET` no backend e rodar o frontend React.

## 1. Subir o MySQL no XAMPP

1. Abra o **XAMPP Control Panel**.
2. Clique em **Start** no módulo **MySQL** (e, se quiser usar o phpMyAdmin, clique também em **Start** no **Apache**).
3. Crie o banco de dados `locadora_veiculos`:
   - **Pelo phpMyAdmin:** clique em **Admin** ao lado do MySQL (ou acesse `http://localhost/phpmyadmin`), clique em **Novo** e crie o banco chamado `locadora_veiculos`.
   - **Ou pelo terminal (PowerShell):**
     ```powershell
     & "C:\xampp\mysql\bin\mysql.exe" -u root -e "CREATE DATABASE IF NOT EXISTS locadora_veiculos;"
     ```

## 2. Configurar `DATABASE_URL` e `JWT_SECRET` no Backend

Na pasta `backend/`, copie o arquivo `.env.example` para `.env`:

```powershell
cd backend
cp .env.example .env
```

### Como definir o `DATABASE_URL` (padrão do XAMPP)
No XAMPP, o usuário padrão é `root`, sem senha, na porta `3306`. Portanto, a URL de conexão fica:

```env
DATABASE_URL="mysql://root@localhost:3306/locadora_veiculos"
```

*(Caso você tenha definido uma senha para o `root`, use `mysql://root:SUA_SENHA@localhost:3306/locadora_veiculos`.)*

### Como criar o `JWT_SECRET`
O `JWT_SECRET` é uma chave secreta usada para assinar os tokens de autenticação. Você pode gerar uma chave aleatória segura pelo terminal com Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copie o texto gerado e cole no `backend/.env`. Exemplo completo do `backend/.env`:

```env
PORT=3001
DATABASE_URL="mysql://root@localhost:3306/locadora_veiculos"
JWT_SECRET="cole_aqui_a_chave_gerada_pelo_comando_acima"
JWT_EXPIRES_IN="1d"
```

## 3. Criar Tabelas (Migrations) e Dados Iniciais (Seed)

Ainda dentro da pasta `backend/`:

```powershell
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

A API ficará rodando em `http://localhost:3001/api`.

## 4. Configurar e Rodar o Frontend

Em outro terminal, dentro da pasta `frontend/`:

```powershell
cd frontend
npm install
cp .env.example .env
npm run dev
```

O conteúdo de `frontend/.env` aponta para a API local:

```env
VITE_API_URL="http://localhost:3001/api"
```

## 5. Acessar a Aplicação

Abra no navegador o endereço exibido pelo Vite (`http://localhost:5173`).

Você pode cadastrar um novo usuário na aba **Cadastro** ou entrar com a conta criada pelo seed:
- **E-mail:** `cliente@locadora.com`
- **Senha:** `123456`
