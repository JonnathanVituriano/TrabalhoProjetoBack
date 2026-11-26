import { Veiculo } from '../types';

interface VeiculoListProps {
  veiculos: Veiculo[];
  apenasDisponiveis: boolean;
  carregando: boolean;
  onAlterarFiltro: (apenasDisponiveis: boolean) => void;
  onSelecionarParaLocacao: (veiculoId: number) => void;
}

function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function VeiculoList({
  veiculos,
  apenasDisponiveis,
  carregando,
  onAlterarFiltro,
  onSelecionarParaLocacao
}: VeiculoListProps) {
  return (
    <section className="card">
      <div className="section-header">
        <h3>Frota de Veículos</h3>
        <div className="filter-group">
          <button
            type="button"
            className={!apenasDisponiveis ? 'tab-btn active' : 'tab-btn'}
            onClick={() => onAlterarFiltro(false)}
          >
            Todos
          </button>
          <button
            type="button"
            className={apenasDisponiveis ? 'tab-btn active' : 'tab-btn'}
            onClick={() => onAlterarFiltro(true)}
          >
            Apenas disponíveis
          </button>
        </div>
      </div>

      {carregando ? (
        <p className="muted">Carregando veículos...</p>
      ) : veiculos.length === 0 ? (
        <p className="muted">Nenhum veículo encontrado para o filtro selecionado.</p>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Marca / Modelo</th>
                <th>Placa</th>
                <th>Ano</th>
                <th>Diária</th>
                <th>Status</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {veiculos.map((veiculo) => (
                <tr key={veiculo.id}>
                  <td>
                    <strong>{veiculo.marca}</strong> {veiculo.modelo}
                  </td>
                  <td>{veiculo.placa}</td>
                  <td>{veiculo.ano}</td>
                  <td>{formatarMoeda(veiculo.valorDiaria)}</td>
                  <td>
                    <span
                      className={
                        veiculo.disponivel ? 'badge badge-success' : 'badge badge-danger'
                      }
                    >
                      {veiculo.disponivel ? 'Disponível' : 'Indisponível'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={!veiculo.disponivel}
                      onClick={() => onSelecionarParaLocacao(veiculo.id)}
                    >
                      Alugar
                    </button>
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
