import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AddressInfo } from 'node:net';
import { prisma } from '../src/lib/prisma.js';
import { app } from '../src/app.js';
import { authService } from '../src/services/authService.js';
import { veiculoService } from '../src/services/veiculoService.js';
import { calcularValorTotal, locacaoService } from '../src/services/locacaoService.js';
import { AppError } from '../src/errors/AppError.js';

process.env.JWT_SECRET = 'chave-teste-locadora';

test('calcularValorTotal calcula diarias inteiras e fracoes de 24h como diaria completa', () => {
  const inicio = new Date('2026-11-01T10:00:00.000Z');
  const umDiaExato = new Date('2026-11-02T10:00:00.000Z');
  const umDiaEUmaHora = new Date('2026-11-02T11:00:00.000Z');

  assert.equal(calcularValorTotal(inicio, umDiaExato, 150), 150);
  assert.equal(calcularValorTotal(inicio, umDiaEUmaHora, 150), 300);
  assert.throws(
    () => calcularValorTotal(umDiaExato, inicio, 150),
    (err: unknown) => err instanceof AppError && err.statusCode === 400
  );
});

test('authService.registrar gera hash bcrypt e nao expoe senha', async () => {
  const originalFindUnique = prisma.usuario.findUnique;
  const originalCreate = prisma.usuario.create;

  let senhaSalva = '';
  prisma.usuario.findUnique = (async () => null) as unknown as typeof prisma.usuario.findUnique;
  prisma.usuario.create = (async (args: { data: { nome: string; email: string; senha: string } }) => {
    senhaSalva = args.data.senha;
    return {
      id: 1,
      nome: args.data.nome,
      email: args.data.email,
      dataCadastro: new Date('2026-11-01T10:00:00.000Z')
    };
  }) as unknown as typeof prisma.usuario.create;

  try {
    const usuario = await authService.registrar({
      nome: 'Ana Teste',
      email: 'ANA@TESTE.COM',
      senha: 'segredo123'
    });

    assert.equal(usuario.email, 'ana@teste.com');
    assert.equal('senha' in usuario, false);
    assert.notEqual(senhaSalva, 'segredo123');
    assert.equal(await bcrypt.compare('segredo123', senhaSalva), true);
  } finally {
    prisma.usuario.findUnique = originalFindUnique;
    prisma.usuario.create = originalCreate;
  }
});

test('authService.login valida senha com bcrypt e emite JWT sem expor senha', async () => {
  const originalFindUnique = prisma.usuario.findUnique;
  const hash = await bcrypt.hash('senha123', 4);

  prisma.usuario.findUnique = (async () => ({
    id: 7,
    nome: 'Carlos',
    email: 'carlos@teste.com',
    senha: hash,
    dataCadastro: new Date()
  })) as unknown as typeof prisma.usuario.findUnique;

  try {
    const res = await authService.login({ email: 'carlos@teste.com', senha: 'senha123' });
    assert.ok(res.token);
    assert.equal('senha' in res.usuario, false);

    const payload = jwt.verify(res.token, 'chave-teste-locadora') as { sub: number };
    assert.equal(Number(payload.sub), 7);

    await assert.rejects(
      () => authService.login({ email: 'carlos@teste.com', senha: 'errada' }),
      (err: unknown) => err instanceof AppError && err.statusCode === 401
    );
  } finally {
    prisma.usuario.findUnique = originalFindUnique;
  }
});

test('veiculoService rejeita placa duplicada e valor de diaria nao positivo', async () => {
  const originalFindUnique = prisma.veiculo.findUnique;

  await assert.rejects(
    () =>
      veiculoService.cadastrar({
        marca: 'Fiat',
        modelo: 'Argo',
        placa: 'ABC1D23',
        ano: 2023,
        valorDiaria: 0
      }),
    (err: unknown) => err instanceof AppError && err.statusCode === 400
  );

  prisma.veiculo.findUnique = (async () => ({ id: 2 })) as unknown as typeof prisma.veiculo.findUnique;
  try {
    await assert.rejects(
      () =>
        veiculoService.cadastrar({
          marca: 'Fiat',
          modelo: 'Argo',
          placa: 'ABC1D23',
          ano: 2023,
          valorDiaria: 120
        }),
      (err: unknown) => err instanceof AppError && err.statusCode === 409
    );
  } finally {
    prisma.veiculo.findUnique = originalFindUnique;
  }
});

test('locacaoService.registrar bloqueia veiculo indisponivel ou conflito concorrente', async () => {
  const originalTransaction = prisma.$transaction;

  prisma.$transaction = (async (callback: (tx: unknown) => Promise<unknown>) => {
    const txMock = {
      usuario: { findUnique: async () => ({ id: 1 }) },
      veiculo: {
        findUnique: async () => ({
          id: 10,
          marca: 'Honda',
          modelo: 'Civic',
          placa: 'XYZ9K88',
          ano: 2024,
          valorDiaria: 250,
          disponivel: true
        }),
        updateMany: async () => ({ count: 0 })
      },
      locacao: {
        findFirst: async () => null
      }
    };
    return callback(txMock);
  }) as unknown as typeof prisma.$transaction;

  try {
    await assert.rejects(
      () =>
        locacaoService.registrar({
          usuarioId: 1,
          veiculoId: 10,
          dataInicio: '2026-11-10T10:00:00.000Z',
          dataPrevistaDevolucao: '2026-11-12T10:00:00.000Z'
        }),
      (err: unknown) => err instanceof AppError && err.statusCode === 409
    );
  } finally {
    prisma.$transaction = originalTransaction;
  }
});

test('locacaoService.finalizar impede outro usuario (403) e finalizacao repetida (409)', async () => {
  const originalTransaction = prisma.$transaction;

  prisma.$transaction = (async (callback: (tx: unknown) => Promise<unknown>) => {
    const txMock = {
      locacao: {
        findUnique: async () => ({
          id: 5,
          usuarioId: 99,
          veiculoId: 10,
          status: 'ATIVA',
          dataEfetivaDevolucao: null
        })
      }
    };
    return callback(txMock);
  }) as unknown as typeof prisma.$transaction;

  try {
    await assert.rejects(
      () => locacaoService.finalizar({ locacaoId: 5, usuarioId: 1 }),
      (err: unknown) => err instanceof AppError && err.statusCode === 403
    );
  } finally {
    prisma.$transaction = originalTransaction;
  }

  prisma.$transaction = (async (callback: (tx: unknown) => Promise<unknown>) => {
    const txMock = {
      locacao: {
        findUnique: async () => ({
          id: 5,
          usuarioId: 1,
          veiculoId: 10,
          status: 'FINALIZADA',
          dataEfetivaDevolucao: new Date()
        })
      }
    };
    return callback(txMock);
  }) as unknown as typeof prisma.$transaction;

  try {
    await assert.rejects(
      () => locacaoService.finalizar({ locacaoId: 5, usuarioId: 1 }),
      (err: unknown) => err instanceof AppError && err.statusCode === 409
    );
  } finally {
    prisma.$transaction = originalTransaction;
  }
});

test('Rotas protegidas exigem JWT valido e respondem corretamente via HTTP', async () => {
  const originalFindMany = prisma.veiculo.findMany;
  prisma.veiculo.findMany = (async () => [
    {
      id: 1,
      marca: 'Toyota',
      modelo: 'Corolla',
      placa: 'ABC1D23',
      ano: 2023,
      valorDiaria: 200,
      disponivel: true
    }
  ]) as unknown as typeof prisma.veiculo.findMany;

  const server = app.listen(0);
  try {
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}/api`;

    const semToken = await fetch(`${baseUrl}/veiculos`);
    assert.equal(semToken.status, 401);

    const token = jwt.sign(
      { sub: 1, email: 'teste@locadora.com', nome: 'Teste' },
      'chave-teste-locadora',
      { expiresIn: '1h' }
    );

    const comToken = await fetch(`${baseUrl}/veiculos?disponivel=true`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(comToken.status, 200);
    const dados = (await comToken.json()) as Array<{ placa: string; valorDiaria: number }>;
    assert.equal(dados.length, 1);
    assert.equal(dados[0].placa, 'ABC1D23');
    assert.equal(dados[0].valorDiaria, 200);
  } finally {
    prisma.veiculo.findMany = originalFindMany;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
