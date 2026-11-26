import { Usuario } from '../types';

interface NavbarProps {
  usuario: Usuario;
  abaAtiva: 'veiculos' | 'locacoes';
  onTrocarAba: (aba: 'veiculos' | 'locacoes') => void;
  onLogout: () => void;
}

export function Navbar({ usuario, abaAtiva, onTrocarAba, onLogout }: NavbarProps) {
  return (
    <header className="navbar">
      <div className="navbar-brand">
        <h1>Locadora de Veículos</h1>
        <span className="navbar-subtitle">Gestão de Frota e Locações</span>
      </div>

      <nav className="navbar-tabs">
        <button
          type="button"
          className={abaAtiva === 'veiculos' ? 'tab-btn active' : 'tab-btn'}
          onClick={() => onTrocarAba('veiculos')}
        >
          Veículos
        </button>
        <button
          type="button"
          className={abaAtiva === 'locacoes' ? 'tab-btn active' : 'tab-btn'}
          onClick={() => onTrocarAba('locacoes')}
        >
          Locações
        </button>
      </nav>

      <div className="navbar-user">
        <div className="user-info">
          <strong>{usuario.nome}</strong>
          <span>{usuario.email}</span>
        </div>
        <button type="button" className="btn btn-outline" onClick={onLogout}>
          Sair
        </button>
      </div>
    </header>
  );
}
