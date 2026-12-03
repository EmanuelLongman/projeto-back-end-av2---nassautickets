import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexto.js';

export default function Login() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (usuario) return <Navigate to={usuario.ehGestor ? '/gestao' : '/atendente'} replace />;

  async function enviar(evento) {
    evento.preventDefault(); setErro(''); setEnviando(true);
    try {
      const u = await entrar({ login, senha });
      navegar(u.ehGestor ? '/gestao' : '/atendente', { replace: true });
    } catch (e) { setErro(e.message); }
    finally { setEnviando(false); }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="marca marca--login"><span className="marca__icone">nT</span><span><strong>nassauTickets</strong><small>Controle de atendimento</small></span></div>
        <p className="eyebrow">ÁREA RESTRITA</p>
        <h1>Acesse sua conta</h1>
        <p className="texto-secundario">Entre com seu usuário para operar o guichê ou acessar a gestão.</p>
        {erro && <div className="alerta alerta--erro" role="alert">{erro}</div>}
        <form className="formulario" onSubmit={enviar}>
          <label htmlFor="login">Usuário</label>
          <input id="login" autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} required />
          <label htmlFor="senha">Senha</label>
          <input id="senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
          <button className="botao botao--primario botao--cheio" disabled={enviando}>{enviando ? 'Entrando...' : 'Entrar no sistema'}</button>
        </form>
        <a className="link-voltar" href="/">Voltar ao início</a>
      </section>
    </main>
  );
}
