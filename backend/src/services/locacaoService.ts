import { StatusLocacao } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../errors/AppError.js';

interface RegistrarLocacaoInput {
  usuarioId: number;
  veiculoId?: unknown;
  dataInicio?: unknown;
  dataPrevistaDevolucao?: unknown;
}

interface FinalizarLocacaoInput {
  locacaoId: number;
  usuarioId: number;
}

const MS_POR_DIA = 1000 * 60 * 60 * 24;

export function calcularValorTotal(
  dataInicio: Date,
  dataPrevistaDevolucao: Date,
  valorDiaria: number
): number {
  const diferencaMs = dataPrevistaDevolucao.getTime() - dataInicio.getTime();
  if (diferencaMs <= 0) {
    throw new AppError(400, 'A data prevista de devolução deve ser posterior à data de início.');
  }
  const diarias = Math.ceil(diferencaMs / MS_POR_DIA);
  return Number((diarias * valorDiaria).toFixed(2));
}

function formatarLocacao(locacao: {
  id: number;
  usuarioId: number;
  veiculoId: number;
  dataInicio: Date;
  dataPrevistaDevolucao: Date;
  dataEfetivaDevolucao: Date | null;
  valorTotal: unknown;
  status: StatusLocacao;
  veiculo: {
    id: number;
    marca: string;
    modelo: string;
    placa: string;
    ano: number;
    valorDiaria: unknown;
    disponivel: boolean;
  };
}) {
  return {
    id: locacao.id,
    usuarioId: locacao.usuarioId,
    veiculoId: locacao.veiculoId,
    dataInicio: locacao.dataInicio,
    dataPrevistaDevolucao: locacao.dataPrevistaDevolucao,
    dataEfetivaDevolucao: locacao.dataEfetivaDevolucao,
    valorTotal: Number(locacao.valorTotal),
    status: locacao.status,
    veiculo: {
      id: locacao.veiculo.id,
      marca: locacao.veiculo.marca,
      modelo: locacao.veiculo.modelo,
      placa: locacao.veiculo.placa,
      ano: locacao.veiculo.ano,
      valorDiaria: Number(locacao.veiculo.valorDiaria),
      disponivel: locacao.veiculo.disponivel
    }
  };
}

const selectVeiculoResumo = {
  id: true,
  marca: true,
  modelo: true,
  placa: true,
  ano: true,
  valorDiaria: true,
  disponivel: true
};

export const locacaoService = {
  async registrar(input: RegistrarLocacaoInput) {
    const veiculoId = Number(input.veiculoId);
    if (!Number.isInteger(veiculoId) || veiculoId <= 0) {
      throw new AppError(400, 'Veículo inválido.');
    }

    if (typeof input.dataInicio !== 'string' && !(input.dataInicio instanceof Date)) {
      throw new AppError(400, 'Data de início é obrigatória.');
    }

    if (
      typeof input.dataPrevistaDevolucao !== 'string' &&
      !(input.dataPrevistaDevolucao instanceof Date)
    ) {
      throw new AppError(400, 'Data prevista de devolução é obrigatória.');
    }

    const dataInicio = new Date(input.dataInicio);
    const dataPrevistaDevolucao = new Date(input.dataPrevistaDevolucao);

    if (Number.isNaN(dataInicio.getTime()) || Number.isNaN(dataPrevistaDevolucao.getTime())) {
      throw new AppError(400, 'Datas informadas são inválidas.');
    }

    if (dataPrevistaDevolucao.getTime() <= dataInicio.getTime()) {
      throw new AppError(400, 'A data prevista de devolução deve ser posterior à data de início.');
    }

    const locacaoCriada = await prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.findUnique({
        where: { id: input.usuarioId },
        select: { id: true }
      });

      if (!usuario) {
        throw new AppError(401, 'Usuário autenticado não encontrado.');
      }

      const veiculo = await tx.veiculo.findUnique({
        where: { id: veiculoId }
      });

      if (!veiculo) {
        throw new AppError(404, 'Veículo não encontrado.');
      }

      const locacaoAtiva = await tx.locacao.findFirst({
        where: {
          veiculoId,
          status: StatusLocacao.ATIVA
        },
        select: { id: true }
      });

      if (!veiculo.disponivel || locacaoAtiva) {
        throw new AppError(409, 'Veículo indisponível para locação.');
      }

      const atualizacaoVeiculo = await tx.veiculo.updateMany({
        where: {
          id: veiculoId,
          disponivel: true
        },
        data: {
          disponivel: false
        }
      });

      if (atualizacaoVeiculo.count === 0) {
        throw new AppError(409, 'Veículo indisponível para locação.');
      }

      const valorTotal = calcularValorTotal(
        dataInicio,
        dataPrevistaDevolucao,
        Number(veiculo.valorDiaria)
      );

      return tx.locacao.create({
        data: {
          usuarioId: input.usuarioId,
          veiculoId,
          dataInicio,
          dataPrevistaDevolucao,
          valorTotal,
          status: StatusLocacao.ATIVA
        },
        include: {
          veiculo: {
            select: selectVeiculoResumo
          }
        }
      });
    });

    return formatarLocacao(locacaoCriada);
  },

  async listarPorUsuario(usuarioId: number) {
    const locacoes = await prisma.locacao.findMany({
      where: { usuarioId },
      include: {
        veiculo: {
          select: selectVeiculoResumo
        }
      },
      orderBy: { id: 'desc' }
    });

    return locacoes.map(formatarLocacao);
  },

  async finalizar({ locacaoId, usuarioId }: FinalizarLocacaoInput) {
    if (!Number.isInteger(locacaoId) || locacaoId <= 0) {
      throw new AppError(400, 'Identificador de locação inválido.');
    }

    const locacaoFinalizada = await prisma.$transaction(async (tx) => {
      const locacao = await tx.locacao.findUnique({
        where: { id: locacaoId }
      });

      if (!locacao) {
        throw new AppError(404, 'Locação não encontrada.');
      }

      if (locacao.usuarioId !== usuarioId) {
        throw new AppError(403, 'Acesso negado: você só pode finalizar suas próprias locações.');
      }

      if (locacao.status === StatusLocacao.FINALIZADA || locacao.dataEfetivaDevolucao !== null) {
        throw new AppError(409, 'Esta locação já foi finalizada.');
      }

      const atualizacaoLocacao = await tx.locacao.updateMany({
        where: {
          id: locacaoId,
          usuarioId,
          status: StatusLocacao.ATIVA
        },
        data: {
          status: StatusLocacao.FINALIZADA,
          dataEfetivaDevolucao: new Date()
        }
      });

      if (atualizacaoLocacao.count === 0) {
        throw new AppError(409, 'Esta locação já foi finalizada.');
      }

      await tx.veiculo.update({
        where: { id: locacao.veiculoId },
        data: { disponivel: true }
      });

      return tx.locacao.findUniqueOrThrow({
        where: { id: locacaoId },
        include: {
          veiculo: {
            select: selectVeiculoResumo
          }
        }
      });
    });

    return formatarLocacao(locacaoFinalizada);
  }
};
