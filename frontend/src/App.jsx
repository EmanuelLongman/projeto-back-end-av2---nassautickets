import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthContext } from './contexto.js';
import Protegida from './components/Protegida.jsx';
import Atendente from './pages/Atendente.jsx';
import Gestao from './pages/Gestao.jsx';
import Login from './pages/Login.jsx';
import Painel from './pages/Painel.jsx';
import Totem from './pages/Totem.jsx';
import { fecharSessaoAtendente, login, logout, renovarSessao } from './services/api.js';

function Inicio() {
  return <main className="inicio-page"><div className="inicio-header"><div className="marca"><span className="marca__icone">nT</span><span><strong>nassauTickets</strong><small>Laboratório de análises clínicas</small></span></div><span className="status-pill status-pill--livre">Sistema de atendimento</span></div><section className="inicio-hero"><p className="eyebrow">ATENDIMENTO ORGANIZADO</p><h1>Mais clareza em cada etapa do atendimento.</h1><p>Emita sua senha, acompanhe as chamadas ou acesse o ambiente de operação.</p></section><div className="inicio-acessos"><Link className="acesso-card" to="/totem"><span className="acesso-card__icone">01</span><strong>Retirar senha</strong><span>Escolha o tipo de atendimento e receba seu comprovante.</span><b>Ir para o totem →</b></Link><Link className="acesso-card" to="/painel"><span className="acesso-card__icone">02</span><strong>Painel de chamadas</strong><span>Acompanhe as últimas senhas chamadas e os guichês.</span><b>Ver painel →</b></Link><Link className="acesso-card" to="/login"><span className="acesso-card__icone">03</span><strong>Área do atendente</strong><span>Entre para operar o guichê ou acessar a gestão.</span><b>Fazer login →</b></Link></div><footer className="rodape">nassauTickets · UNINASSAU · Projeto acadêmico</footer></main>;
}

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const entrar = useCallback(async (dados) => { const u = await login(dados); setUsuario(u); return u; }, []);
  const sair = useCallback(async () => {
    try {
      await fecharSessaoAtendente().catch((e) => { if (e.status !== 404 && e.status !== 401) throw e; });
      await logout();
      setUsuario(null);
    } catch (e) { window.alert(e.message || 'Não foi possível encerrar a sessão.'); }
  }, []);
  useEffect(() => {
    let ativo = true;
    renovarSessao().then((u) => { if (ativo) setUsuario(u); }).catch(() => { if (ativo) setUsuario(null); }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);
  useEffect(() => {
    if (!usuario) return undefined;
    let temporizador;
    const encerrarPorInatividade = () => { clearTimeout(temporizador); temporizador = setTimeout(() => { sair(); }, 15 * 60 * 1000); };
    const eventos = ['pointerdown', 'keydown', 'touchstart', 'mousemove'];
    eventos.forEach((evento) => window.addEventListener(evento, encerrarPorInatividade, { passive: true }));
    encerrarPorInatividade();
    return () => { clearTimeout(temporizador); eventos.forEach((evento) => window.removeEventListener(evento, encerrarPorInatividade)); };
  }, [usuario, sair]);
  const contexto = useMemo(() => ({ usuario, carregando, entrar, sair }), [usuario, carregando, entrar, sair]);
  return <AuthContext.Provider value={contexto}><Routes>
    <Route path="/" element={<Inicio />} />
    <Route path="/totem" element={<Totem />} />
    <Route path="/painel" element={<Painel />} />
    <Route path="/login" element={<Login />} />
    <Route element={<Protegida />}><Route path="/atendente" element={<Atendente />} /></Route>
    <Route element={<Protegida gestor />}><Route path="/gestao" element={<Gestao />} /></Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></AuthContext.Provider>;
}
