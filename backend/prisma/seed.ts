import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient, StatusLocacao } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const senhaHash = await bcrypt.hash('123456', 10);

  const usuarioDemo = await prisma.usuario.upsert({
    where: { email: 'cliente@locadora.com' },
    update: {},
    create: {
      nome: 'Cliente Demonstração',
      email: 'cliente@locadora.com',
      senha: senhaHash
    }
  });

  const veiculosDados = [
    {
      marca: 'Toyota',
      modelo: 'Corolla XEi',
      placa: 'ABC1D23',
      ano: 2023,
      valorDiaria: 220.0,
      disponivel: true
    },
    {
      marca: 'Volkswagen',
      modelo: 'Polo Track',
      placa: 'DEF2G34',
      ano: 2024,
      valorDiaria: 145.0,
      disponivel: true
    },
    {
      marca: 'Hyundai',
      modelo: 'HB20 Comfort',
      placa: 'GHI3J45',
      ano: 2022,
      valorDiaria: 130.0,
      disponivel: true
    },
    {
      marca: 'Jeep',
      modelo: 'Compass Longitude',
      placa: 'JKL4M56',
      ano: 2024,
      valorDiaria: 310.0,
      disponivel: false
    }
  ];

  for (const dados of veiculosDados) {
    await prisma.veiculo.upsert({
      where: { placa: dados.placa },
      update: {},
      create: dados
    });
  }

  const veiculoIndisponivel = await prisma.veiculo.findUnique({
    where: { placa: 'JKL4M56' }
  });

  const veiculoFinalizado = await prisma.veiculo.findUnique({
    where: { placa: 'GHI3J45' }
  });

  const totalLocacoes = await prisma.locacao.count();

  if (totalLocacoes === 0 && veiculoIndisponivel && veiculoFinalizado) {
    const agora = new Date();
    const daquiTresDias = new Date(agora.getTime() + 3 * 24 * 60 * 60 * 1000);
    const dezDiasAtras = new Date(agora.getTime() - 10 * 24 * 60 * 60 * 1000);
    const seteDiasAtras = new Date(agora.getTime() - 7 * 24 * 60 * 60 * 1000);

    await prisma.locacao.create({
      data: {
        usuarioId: usuarioDemo.id,
        veiculoId: veiculoIndisponivel.id,
        dataInicio: agora,
        dataPrevistaDevolucao: daquiTresDias,
        valorTotal: 930.0,
        status: StatusLocacao.ATIVA
      }
    });

    await prisma.locacao.create({
      data: {
        usuarioId: usuarioDemo.id,
        veiculoId: veiculoFinalizado.id,
        dataInicio: dezDiasAtras,
        dataPrevistaDevolucao: seteDiasAtras,
        dataEfetivaDevolucao: seteDiasAtras,
        valorTotal: 390.0,
        status: StatusLocacao.FINALIZADA
      }
    });
  }

  console.log('Seed executado com sucesso.');
}

main()
  .catch((error) => {
    console.error('Erro ao executar seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
