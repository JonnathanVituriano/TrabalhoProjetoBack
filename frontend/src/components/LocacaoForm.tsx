import { FormEvent, useEffect, useState } from 'react';
import { extrairMensagemErro, locacoesApi } from '../services/api';
import { Locacao, Veiculo } from '../types';

interface LocacaoFormProps {
  veiculosDisponiveis: Veiculo[];
  veiculoSelecionadoId: number | null;
  onLocacaoRegistrada: (locacao: Locacao) => Promise<void>;
}

function formatarParaInputLocal(data: Date): string {
  const offsetMs = data.getTimezoneOffset() * 60000;
  return new Date(data.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function LocacaoForm({
  veiculosDisponiveis,
  veiculoSelecionadoId,
  onLocacaoRegistrada
}: LocacaoFormProps) {
  const [veiculoId, setVeiculoId] = useState<string>('');
  const [dataInicio, setDataInicio] = useState<string>(() =>
    formatarParaInputLocal(new Date())
  );
  const [dataPrevistaDevolucao, setDataPrevistaDevolucao] = useState<string>(() =>
    formatarParaInputLocal(new Date(Date.now() + 24 * 60 * 60 * 1000))
  );
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  useEffect(() => {
    if (veiculoSelecionadoId) {
      setVeiculoId(String(veiculoSelecionadoId));
    }
  }, [veiculoSelecionadoId]);

  const veiculoAtual = veiculosDisponiveis.find((v) => v.id === Number(veiculoId));

  function calcularEstimativa(): string | null {
    if (!veiculoAtual || !dataInicio || !dataPrevistaDevolucao) {
      return null;
    }
    const inicio = new Date(dataInicio).getTime();
    const fim = new Date(dataPrevistaDevolucao).getTime();
    if (Number.isNaN(inicio) || Number.isNaN(fim) || fim <= inicio) {
      return null;
    }
    const diarias = Math.ceil((fim - inicio) / (1000 * 60 * 60 * 24));
    const total = diarias * veiculoAtual.valorDiaria;
    return `${diarias} diária(s) — ${total.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    })}`;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErro(null);
    setSucesso(null);

    if (!veiculoId) {
      setErro('Selecione um veículo disponível.');
      return;
    }

    setCarregando(true);
    try {
      const novaLocacao = await locacoesApi.registrar({
        veiculoId: Number(veiculoId),
        dataInicio: new Date(dataInicio).toISOString(),
        dataPrevistaDevolucao: new Date(dataPrevistaDevolucao).toISOString()
      });

      setVeiculoId('');
      setSucesso(
        `Locação #${novaLocacao.id} registrada! Valor total: ${novaLocacao.valorTotal.toLocaleString(
          'pt-BR',
          { style: 'currency', currency: 'BRL' }
        )}`
      );
      await onLocacaoRegistrada(novaLocacao);
    } catch (error) {
      setErro(extrairMensagemErro(error, 'Erro ao registrar locação.'));
    } finally {
      setCarregando(false);
    }
  }

  const estimativa = calcularEstimativa();

  return (
    <section className="card">
      <h3>Registrar Nova Locação</h3>

      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      <form onSubmit={handleSubmit} className="form-grid">
        <label className="field field-wide">
          <span>Veículo disponível</span>
          <select
            value={veiculoId}
            onChange={(e) => setVeiculoId(e.target.value)}
            required
          >
            <option value="">Selecione um veículo...</option>
            {veiculosDisponiveis.map((veiculo) => (
              <option key={veiculo.id} value={veiculo.id}>
                {veiculo.marca} {veiculo.modelo} ({veiculo.placa}) — R${' '}
                {veiculo.valorDiaria.toFixed(2)}/dia
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Data de Início</span>
          <input
            type="datetime-local"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Data Prevista de Devolução</span>
          <input
            type="datetime-local"
            value={dataPrevistaDevolucao}
            onChange={(e) => setDataPrevistaDevolucao(e.target.value)}
            required
          />
        </label>

        {estimativa && (
          <div className="estimate-box">
            <strong>Estimativa do contrato:</strong> {estimativa}
          </div>
        )}

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={carregando || veiculosDisponiveis.length === 0}
          >
            {carregando ? 'Registrando...' : 'Confirmar Locação'}
          </button>
        </div>
      </form>
    </section>
  );
}
