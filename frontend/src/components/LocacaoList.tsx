import { useState } from 'react';
import { extrairMensagemErro, locacoesApi } from '../services/api';
import { Locacao } from '../types';

interface LocacaoListProps {
  locacoes: Locacao[];
  carregando: boolean;
  onLocacaoFinalizada: () => Promise<void>;
}

function formatarData(valor: string | null): string {
  if (!valor) {
    return '—';
  }
  return new Date(valor).toLocaleString('pt-BR');
}

function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function LocacaoList({
  locacoes,
  carregando,
  onLocacaoFinalizada
}: LocacaoListProps) {
  const [finalizandoId, setFinalizandoId] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  async function handleFinalizar(locacaoId: number) {
    setErro(null);
    setSucesso(null);
    setFinalizandoId(locacaoId);

    try {
      await locacoesApi.finalizar(locacaoId);
      setSucesso(`Locação #${locacaoId} finalizada e veículo devolvido à frota!`);
      await onLocacaoFinalizada();
    } catch (error) {
      setErro(extrairMensagemErro(error, 'Não foi possível finalizar a locação.'));
    } finally {
      setFinalizandoId(null);
    }
  }

  return (
    <section className="card">
      <h3>Minhas Locações e Histórico</h3>

      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      {carregando ? (
        <p className="muted">Carregando locações...</p>
      ) : locacoes.length === 0 ? (
        <p className="muted">Você ainda não realizou nenhuma locação.</p>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Veículo</th>
                <th>Início</th>
                <th>Prev. Devolução</th>
                <th>Devolução Efetiva</th>
                <th>Valor Total</th>
                <th>Status</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {locacoes.map((locacao) => (
                <tr key={locacao.id}>
                  <td>{locacao.id}</td>
                  <td>
                    <strong>
                      {locacao.veiculo.marca} {locacao.veiculo.modelo}
                    </strong>
                    <div className="subtext">{locacao.veiculo.placa}</div>
                  </td>
                  <td>{formatarData(locacao.dataInicio)}</td>
                  <td>{formatarData(locacao.dataPrevistaDevolucao)}</td>
                  <td>{formatarData(locacao.dataEfetivaDevolucao)}</td>
                  <td>{formatarMoeda(locacao.valorTotal)}</td>
                  <td>
                    <span
                      className={
                        locacao.status === 'ATIVA'
                          ? 'badge badge-warning'
                          : 'badge badge-neutral'
                      }
                    >
                      {locacao.status}
                    </span>
                  </td>
                  <td>
                    {locacao.status === 'ATIVA' ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        disabled={finalizandoId === locacao.id}
                        onClick={() => handleFinalizar(locacao.id)}
                      >
                        {finalizandoId === locacao.id ? 'Finalizando...' : 'Finalizar'}
                      </button>
                    ) : (
                      <span className="muted">Concluída</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
