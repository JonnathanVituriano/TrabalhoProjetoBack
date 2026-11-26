import { prisma } from '../lib/prisma.js';
import { AppError } from '../errors/AppError.js';

interface CadastrarVeiculoInput {
  marca?: unknown;
  modelo?: unknown;
  placa?: unknown;
  ano?: unknown;
  valorDiaria?: unknown;
}

function formatarVeiculo(veiculo: {
  id: number;
  marca: string;
  modelo: string;
  placa: string;
  ano: number;
  valorDiaria: unknown;
  disponivel: boolean;
}) {
  return {
    id: veiculo.id,
    marca: veiculo.marca,
    modelo: veiculo.modelo,
    placa: veiculo.placa,
    ano: veiculo.ano,
    valorDiaria: Number(veiculo.valorDiaria),
    disponivel: veiculo.disponivel
  };
}

export const veiculoService = {
  async cadastrar(input: CadastrarVeiculoInput) {
    if (typeof input.marca !== 'string' || input.marca.trim().length < 2) {
      throw new AppError(400, 'Marca é obrigatória.');
    }

    if (typeof input.modelo !== 'string' || input.modelo.trim().length < 1) {
      throw new AppError(400, 'Modelo é obrigatório.');
    }

    if (typeof input.placa !== 'string') {
      throw new AppError(400, 'Placa é obrigatória.');
    }

    const placa = input.placa.trim().toUpperCase();
    if (placa.length < 7 || placa.length > 10) {
      throw new AppError(400, 'Placa deve ter entre 7 e 10 caracteres.');
    }

    const ano = Number(input.ano);
    const anoMaximo = new Date().getFullYear() + 1;
    if (!Number.isInteger(ano) || ano < 1900 || ano > anoMaximo) {
      throw new AppError(400, `Ano inválido. Informe um inteiro entre 1900 e ${anoMaximo}.`);
    }

    const valorDiaria = Number(input.valorDiaria);
    if (!Number.isFinite(valorDiaria) || valorDiaria <= 0) {
      throw new AppError(400, 'Valor da diária deve ser maior que zero.');
    }

    const existente = await prisma.veiculo.findUnique({
      where: { placa },
      select: { id: true }
    });

    if (existente) {
      throw new AppError(409, 'Já existe um veículo cadastrado com esta placa.');
    }

    const veiculo = await prisma.veiculo.create({
      data: {
        marca: input.marca.trim(),
        modelo: input.modelo.trim(),
        placa,
        ano,
        valorDiaria: Number(valorDiaria.toFixed(2)),
        disponivel: true
      }
    });

    return formatarVeiculo(veiculo);
  },

  async listar(apenasDisponiveis: boolean) {
    const veiculos = await prisma.veiculo.findMany({
      where: apenasDisponiveis ? { disponivel: true } : undefined,
      orderBy: { id: 'desc' }
    });

    return veiculos.map(formatarVeiculo);
  }
};
