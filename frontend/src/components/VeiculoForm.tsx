import { FormEvent, useState } from 'react';
import { extrairMensagemErro, veiculosApi } from '../services/api';

interface VeiculoFormProps {
  onVeiculoCadastrado: () => Promise<void>;
}

export function VeiculoForm({ onVeiculoCadastrado }: VeiculoFormProps) {
  const [marca, setMarca] = useState('');
  const [modelo, setModelo] = useState('');
  const [placa, setPlaca] = useState('');
  const [ano, setAno] = useState('');
  const [valorDiaria, setValorDiaria] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErro(null);
    setSucesso(null);
    setCarregando(true);

    try {
      await veiculosApi.cadastrar({
        marca,
        modelo,
        placa,
        ano: Number(ano),
        valorDiaria: Number(valorDiaria)
      });
      setMarca('');
      setModelo('');
      setPlaca('');
      setAno('');
      setValorDiaria('');
      setSucesso('Veículo cadastrado com sucesso!');
      await onVeiculoCadastrado();
    } catch (error) {
      setErro(extrairMensagemErro(error, 'Erro ao cadastrar veículo.'));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section className="card">
      <h3>Cadastrar Veículo</h3>

      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      <form onSubmit={handleSubmit} className="form-grid">
        <label className="field">
          <span>Marca</span>
          <input
            type="text"
            value={marca}
            onChange={(e) => setMarca(e.target.value)}
            placeholder="Ex: Toyota"
            required
          />
        </label>

        <label className="field">
          <span>Modelo</span>
          <input
            type="text"
            value={modelo}
            onChange={(e) => setModelo(e.target.value)}
            placeholder="Ex: Corolla"
            required
          />
        </label>

        <label className="field">
          <span>Placa</span>
          <input
            type="text"
            value={placa}
            onChange={(e) => setPlaca(e.target.value.toUpperCase())}
            placeholder="Ex: ABC1D23"
            required
            minLength={7}
            maxLength={10}
          />
        </label>

        <label className="field">
          <span>Ano</span>
          <input
            type="number"
            value={ano}
            onChange={(e) => setAno(e.target.value)}
            placeholder="Ex: 2024"
            required
            min={1900}
            max={new Date().getFullYear() + 1}
          />
        </label>

        <label className="field">
          <span>Valor da Diária (R$)</span>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={valorDiaria}
            onChange={(e) => setValorDiaria(e.target.value)}
            placeholder="Ex: 180.00"
            required
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={carregando}>
            {carregando ? 'Salvando...' : 'Cadastrar Veículo'}
          </button>
        </div>
      </form>
    </section>
  );
}
