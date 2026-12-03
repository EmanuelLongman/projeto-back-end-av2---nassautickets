import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexto.js';
import {
  atualizarGuiche, atualizarUsuario, desidentificarUsuario, buscarAuditoria, buscarDesempenho,
  buscarDetalhado, buscarResumo, criarGuiche, criarUsuario, listarGuiches, listarUsuarios,
} from '../services/api.js';

const hoje = () => new Date().toLocaleDateString('en-CA');
const formatarData = (v) => v ? new Date(v).toLocaleString('pt-BR') : '—';

function baixarCSV(nome, linhas) {
  if (!linhas?.length) return;
  const colunas = Object.keys(linhas[0]);
  const escapar = (valor) => `"${String(valor ?? '').replaceAll('"', '""')}"`;
  const conteudo = `\uFEFF${[colunas.join(';'), ...linhas.map((linha) => colunas.map((c) => escapar(linha[c])).join(';'))].join('\n')}`;
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a'); link.href = url; link.download = nome; link.click(); URL.revokeObjectURL(url);
}

export default function Gestao() {
  const { usuario, sair } = useAuth();
  const [aba, setAba] = useState('relatorios');
  const [usuarios, setUsuarios] = useState([]);
  const [guiches, setGuiches] = useState([]);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [novoUsuario, setNovoUsuario] = useState({ nome: '', login: '', senha: '', ehGestor: false });
  const [novoGuiche, setNovoGuiche] = useState('');
  const [periodo, setPeriodo] = useState('diario');
  const [data, setData] = useState(hoje());
  const [inicio, setInicio] = useState(hoje());
  const [fim, setFim] = useState(hoje());
  const [resumo, setResumo] = useState(null);
  const [detalhado, setDetalhado] = useState([]);
  const [auditoria, setAuditoria] = useState([]);
  const [desempenho, setDesempenho] = useState(null);

  async function carregarCadastros() {
    const [u, g] = await Promise.all([listarUsuarios(), listarGuiches()]);
    setUsuarios(u.usuarios); setGuiches(g.guiches);
  }
  useEffect(() => { carregarCadastros().catch((e) => setErro(e.message)); }, []);

  async function executar(fn, mensagem) {
    setErro(''); setSucesso(''); setCarregando(true);
    try { await fn(); if (mensagem) setSucesso(mensagem); }
    catch (e) { setErro(e.message); }
    finally { setCarregando(false); }
  }

  async function editarUsuario(u) {
    const nome = window.prompt('Nome do atendente:', u.nome);
    if (nome === null) return;
    const login = window.prompt('Login do atendente:', u.login);
    if (login === null) return;
    const senha = window.prompt('Nova senha (deixe em branco para manter a atual):', '');
    if (senha === null) return;
    await executar(async () => { await atualizarUsuario(u.id, { nome, login, ...(senha ? { senha } : {}) }); await carregarCadastros(); }, 'Cadastro atualizado.');
  }
  async function editarGuiche(g) {
    const numero = window.prompt('Número do guichê:', String(g.numero));
    if (numero === null) return;
    await executar(async () => { await atualizarGuiche(g.id, { numero: Number(numero) }); await carregarCadastros(); }, 'Guichê atualizado.');
  }
  async function gerarResumo(e) {
    e.preventDefault(); await executar(async () => setResumo(await buscarResumo(periodo, data)));
  }
  async function gerarDetalhado() {
    await executar(async () => { const r = await buscarDetalhado(inicio, fim); setDetalhado(r.senhas); });
  }
  async function gerarAuditoria() {
    await executar(async () => { const r = await buscarAuditoria(inicio, fim); setAuditoria(r.auditoria); });
  }
  async function gerarDesempenho() {
    await executar(async () => setDesempenho(await buscarDesempenho(inicio, fim)));
  }

  const abas = useMemo(() => [
    { id: 'relatorios', nome: 'Relatórios' }, { id: 'usuarios', nome: 'Atendentes' }, { id: 'guiches', nome: 'Guichês' },
  ], []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="marca" to="/"><span className="marca__icone">nT</span><span><strong>nassauTickets</strong><small>Painel de gestão</small></span></Link>
        <div className="topbar__usuario"><span>{usuario?.nome} · Gestor</span><button className="botao botao--texto" onClick={sair}>Sair</button></div>
      </header>
      <main className="conteudo">
        <div className="cabecalho-pagina"><div><p className="eyebrow">ADMINISTRAÇÃO</p><h1>Gestão do laboratório</h1><p className="texto-secundario">Cadastros, indicadores e rastreabilidade do atendimento.</p></div></div>
        {erro && <div className="alerta alerta--erro" role="alert">{erro}</div>}{sucesso && <div className="alerta alerta--sucesso" role="status">{sucesso}</div>}
        <nav className="abas" aria-label="Seções de gestão">{abas.map((a) => <button key={a.id} className={aba === a.id ? 'aba aba--ativa' : 'aba'} onClick={() => setAba(a.id)}>{a.nome}</button>)}</nav>

        {aba === 'usuarios' && <section className="painel-card">
          <div className="secao-titulo"><div><p className="eyebrow">EQUIPE</p><h2>Cadastro de atendentes</h2></div><span className="contador-itens">{usuarios.length} usuários</span></div>
          <form className="formulario formulario--linha" onSubmit={(e) => { e.preventDefault(); executar(async () => { await criarUsuario(novoUsuario); setNovoUsuario({ nome: '', login: '', senha: '', ehGestor: false }); await carregarCadastros(); }, 'Atendente cadastrado.'); }}>
            <div><label htmlFor="nome">Nome</label><input id="nome" value={novoUsuario.nome} onChange={(e) => setNovoUsuario({ ...novoUsuario, nome: e.target.value })} required /></div>
            <div><label htmlFor="novo-login">Login</label><input id="novo-login" value={novoUsuario.login} onChange={(e) => setNovoUsuario({ ...novoUsuario, login: e.target.value })} required /></div>
            <div><label htmlFor="nova-senha">Senha inicial</label><input id="nova-senha" type="password" minLength="8" value={novoUsuario.senha} onChange={(e) => setNovoUsuario({ ...novoUsuario, senha: e.target.value })} required /></div>
            <label className="check-linha"><input type="checkbox" checked={novoUsuario.ehGestor} onChange={(e) => setNovoUsuario({ ...novoUsuario, ehGestor: e.target.checked })} /> Perfil de gestor</label>
            <button className="botao botao--primario" disabled={carregando}>Adicionar atendente</button>
          </form>
          <div className="tabela-wrap"><table><thead><tr><th>Nome</th><th>Login</th><th>Perfil</th><th>Situação</th><th>Ação</th></tr></thead><tbody>{usuarios.map((u) => <tr key={u.id}><td>{u.nome}</td><td>{u.login}</td><td>{u.ehGestor ? 'Gestor' : 'Atendente'}</td><td><span className={u.ativo ? 'texto-ativo' : 'texto-inativo'}>{u.desidentificado ? 'Desidentificado' : u.ativo ? 'Ativo' : 'Inativo'}</span></td><td><div className="acoes-tabela"><button className="botao botao--pequeno botao--texto" disabled={carregando || u.desidentificado} onClick={() => editarUsuario(u)}>Editar</button><button className="botao botao--pequeno botao--secundario" disabled={carregando || u.id === usuario.id || u.desidentificado} onClick={() => executar(async () => { await atualizarUsuario(u.id, { ativo: !u.ativo }); await carregarCadastros(); }, `Usuário ${u.ativo ? 'inativado' : 'reativado'}.`)}>{u.ativo ? 'Inativar' : 'Reativar'}</button><button className="botao botao--pequeno botao--texto" disabled={carregando || u.id === usuario.id || u.desidentificado} onClick={() => { if (window.confirm(`Desidentificar o cadastro de ${u.nome}? O login será bloqueado e os dados de nome e login serão substituídos. A trilha de auditoria manterá somente o ID técnico.`)) executar(async () => { await desidentificarUsuario(u.id); await carregarCadastros(); }, 'Cadastro desidentificado.'); }}>{u.desidentificado ? 'Desidentificado' : 'Desidentificar'}</button></div></td></tr>)}</tbody></table></div>
        </section>}

        {aba === 'guiches' && <section className="painel-card">
          <div className="secao-titulo"><div><p className="eyebrow">OPERAÇÃO</p><h2>Gerenciar guichês</h2></div><span className="contador-itens">{guiches.length} guichês</span></div>
          <form className="formulario formulario--linha formulario--guiche" onSubmit={(e) => { e.preventDefault(); executar(async () => { await criarGuiche(Number(novoGuiche)); setNovoGuiche(''); await carregarCadastros(); }, 'Guichê cadastrado.'); }}>
            <div><label htmlFor="numero-guiche">Número do novo guichê</label><input id="numero-guiche" type="number" min="1" max="99" value={novoGuiche} onChange={(e) => setNovoGuiche(e.target.value)} required /></div>
            <button className="botao botao--primario" disabled={carregando}>Adicionar guichê</button>
          </form>
          <div className="grade-guiches">{guiches.map((g) => <article className="guiche-item" key={g.id}><div className="guiche-item__numero">{String(g.numero).padStart(2, '0')}</div><div className="guiche-item__info"><strong>Guichê {g.numero}</strong><small>{g.ocupado ? 'Em atendimento' : g.ativo ? 'Disponível' : 'Inativo'}</small></div><div className="acoes-guiche"><button className="botao botao--pequeno botao--texto" disabled={carregando || g.ocupado} onClick={() => editarGuiche(g)}>Editar</button><button className="botao botao--pequeno botao--secundario" disabled={carregando || g.ocupado} onClick={() => executar(async () => { await atualizarGuiche(g.id, { ativo: !g.ativo }); await carregarCadastros(); }, `Guichê ${g.ativo ? 'inativado' : 'ativado'}.`)}>{g.ativo ? 'Inativar' : 'Ativar'}</button></div></article>)}</div>
        </section>}

        {aba === 'relatorios' && <>
          <section className="painel-card">
            <div className="secao-titulo"><div><p className="eyebrow">INDICADORES</p><h2>Resumo de atendimento</h2></div></div>
            <form className="filtros" onSubmit={gerarResumo}><div><label htmlFor="periodo">Período</label><select id="periodo" value={periodo} onChange={(e) => setPeriodo(e.target.value)}><option value="diario">Diário</option><option value="mensal">Mensal</option></select></div><div><label htmlFor="data-relatorio">Data de referência</label><input id="data-relatorio" type="date" value={data} onChange={(e) => setData(e.target.value)} required /></div><button className="botao botao--primario" disabled={carregando}>Gerar resumo</button></form>
            {resumo && <><p className="texto-secundario">Período: {resumo.inicio} até {resumo.fim}</p><div className="kpis"><div className="kpi"><small>Emitidas</small><strong>{resumo.totais.emitidas ?? 0}</strong></div><div className="kpi"><small>Atendidas</small><strong>{resumo.totais.atendidas ?? 0}</strong></div><div className="kpi"><small>Aguardando</small><strong>{resumo.totais.aguardando ?? 0}</strong></div><div className="kpi"><small>Não compareceram</small><strong>{resumo.totais.naoCompareceu ?? 0}</strong></div></div><div className="tabela-wrap"><table><thead><tr><th>Tipo</th><th>Emitidas</th><th>Atendidas</th><th>Não compareceu</th><th>TM medido</th></tr></thead><tbody>{['SP','SE','SG'].map((tipo) => { const t = resumo.porTipo.find((x) => x.tipo === tipo) ?? {}; const tm = resumo.tempoMedio.find((x) => x.tipo === tipo)?.tmMinutos; return <tr key={tipo}><td><strong>{tipo}</strong></td><td>{t.emitidas ?? 0}</td><td>{t.atendidas ?? 0}</td><td>{t.naoCompareceu ?? 0}</td><td>{tm ?? '—'} min</td></tr>; })}</tbody></table></div></>}
          </section>

          <section className="painel-card relatorio-extra">
            <div className="secao-titulo"><div><p className="eyebrow">CONSULTAS</p><h2>Detalhamento e auditoria</h2></div></div>
            <div className="filtros filtros--periodo"><div><label htmlFor="inicio">Data inicial</label><input id="inicio" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} /></div><div><label htmlFor="fim">Data final</label><input id="fim" type="date" value={fim} onChange={(e) => setFim(e.target.value)} /></div><button className="botao botao--secundario" disabled={carregando} onClick={gerarDetalhado}>Relatório detalhado</button><button className="botao botao--secundario" disabled={carregando} onClick={gerarAuditoria}>Auditoria</button><button className="botao botao--secundario" disabled={carregando} onClick={gerarDesempenho}>Desempenho</button></div>
            {detalhado.length > 0 && <div className="resultado-relatorio"><div className="secao-titulo"><h3>Senhas emitidas</h3><button className="botao botao--pequeno botao--texto" onClick={() => baixarCSV('nassautickets-detalhado.csv', detalhado)}>Exportar CSV</button></div><div className="tabela-wrap"><table><thead><tr><th>Senha</th><th>Tipo</th><th>Estado</th><th>Emissão</th><th>Atendimento</th><th>Guichê</th></tr></thead><tbody>{detalhado.map((s) => <tr key={s.numero}><td>{s.numero}</td><td>{s.tipo}</td><td>{s.descartadaEm ? 'AGUARDANDO · DESCARTADA' : s.estado}</td><td>{formatarData(s.emitidaEm)}</td><td>{formatarData(s.atendidaEm)}</td><td>{s.guiche ?? '—'}</td></tr>)}</tbody></table></div></div>}
            {auditoria.length > 0 && <div className="resultado-relatorio"><div className="secao-titulo"><h3>Auditoria</h3><button className="botao botao--pequeno botao--texto" onClick={() => baixarCSV('nassautickets-auditoria.csv', auditoria)}>Exportar CSV</button></div><div className="tabela-wrap"><table><thead><tr><th>Senha</th><th>Atendente</th><th>Guichê</th><th>1ª chamada</th><th>2ª chamada</th><th>Início</th><th>Fim</th></tr></thead><tbody>{auditoria.map((s) => <tr key={s.numero}><td>{s.numero}</td><td>{s.atendenteId ?? '—'}</td><td>{s.guiche ?? '—'}</td><td>{formatarData(s.primeiraChamada)}</td><td>{formatarData(s.segundaChamada)}</td><td>{formatarData(s.inicioAtendimento)}</td><td>{formatarData(s.fimAtendimento)}</td></tr>)}</tbody></table></div></div>}
            {desempenho && <div className="resultado-relatorio"><h3>Indicadores de desempenho</h3><div className="kpis"><div className="kpi"><small>Espera média</small><strong>{desempenho.indicadores.esperaMediaMinutos ?? '—'}<small> min</small></strong></div><div className="kpi"><small>Atendimento médio</small><strong>{desempenho.indicadores.atendimentoMedioMinutos ?? '—'}<small> min</small></strong></div><div className="kpi"><small>Taxa de não comparecimento</small><strong>{desempenho.indicadores.taxaNaoComparecimento ?? 0}%</strong></div><div className="kpi"><small>Referência histórica</small><strong>5%</strong></div></div><div className="duas-colunas"><div><h4>Atendimentos por guichê</h4>{desempenho.porGuiche.map((x) => <p key={x.guiche}>Guichê {x.guiche}: <strong>{x.atendimentos}</strong></p>)}</div><div><h4>Produtividade por atendente</h4>{desempenho.porAtendente.map((x) => <p key={x.atendenteId}>ID {x.atendenteId}: <strong>{x.atendimentos}</strong></p>)}</div></div><h4>Senhas emitidas por hora</h4><div className="barras-hora">{desempenho.porHora.map((x) => <div key={x.hora} title={`${x.quantidade} senhas`}><span style={{ height: `${Math.max(4, Math.min(100, x.quantidade * 8))}%` }} /><small>{String(x.hora).padStart(2, '0')}h</small></div>)}</div></div>}
          </section>
        </>}
      </main>
    </div>
  );
}
