import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexto.js';
import {
  ApiIndisponivelError, abrirSessaoAtendente, chamarNovamente, chamarProximo,
  fecharSessaoAtendente, finalizarAtendimento, iniciarAtendimento,
  obterGuichesDisponiveis, obterStatusAtendente, registrarNaoComparecimento,
} from '../services/api.js';

const NOMES = { SP: 'Prioritária', SE: 'Retirada de exames', SG: 'Geral' };

export default function Atendente() {
  const { usuario, sair } = useAuth();
  const [dados, setDados] = useState({ sessao: null, atendimento: null, filas: { SP: 0, SE: 0, SG: 0 } });
  const [guiches, setGuiches] = useState([]);
  const [guiche, setGuiche] = useState('');
  const [erro, setErro] = useState('');
  const [semConexao, setSemConexao] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [acao, setAcao] = useState(false);

  const atualizar = useCallback(async () => {
    try { setDados(await obterStatusAtendente()); setErro(''); setSemConexao(false); }
    catch (e) { setErro(e.message); if (e instanceof ApiIndisponivelError) setSemConexao(true); }
    finally { setCarregando(false); }
  }, []);

  useEffect(() => {
    atualizar();
    const id = setInterval(atualizar, 4000);
    return () => clearInterval(id);
  }, [atualizar]);

  useEffect(() => {
    if (dados.sessao) return;
    obterGuichesDisponiveis().then((r) => setGuiches(r.guiches)).catch((e) => setErro(e.message));
  }, [dados.sessao]);

  async function executar(fn, sucesso) {
    setAcao(true); setErro(''); setMensagem('');
    try { await fn(); await atualizar(); if (sucesso) setMensagem(sucesso); }
    catch (e) { setErro(e.message); if (e instanceof ApiIndisponivelError) setSemConexao(true); }
    finally { setAcao(false); }
  }

  const atendimento = dados.atendimento;
  const estado = atendimento?.estado;
  const chamadaNumero = atendimento?.segundaChamadaEm ? 2 : atendimento?.primeiraChamadaEm ? 1 : 0;

  if (carregando) return <main className="loading"><p>Carregando guichê...</p></main>;

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="marca" href="/"><span className="marca__icone">nT</span><span><strong>nassauTickets</strong><small>Operação de atendimento</small></span></a>
        <div className="topbar__usuario"><span>{usuario?.nome}</span><button className="botao botao--texto" onClick={sair}>Sair</button></div>
      </header>
      <main className="conteudo">
        <div className="cabecalho-pagina"><div><p className="eyebrow">ÁREA DO ATENDENTE</p><h1>{dados.sessao ? `Guichê ${dados.sessao.guiche}` : 'Iniciar operação'}</h1><p className="texto-secundario">Chame a próxima senha e registre cada etapa do atendimento.</p></div><span className={`status-pill ${atendimento ? 'status-pill--ocupado' : 'status-pill--livre'}`}>{atendimento ? 'Em operação' : 'Guichê livre'}</span></div>
        {semConexao && <div className="alerta alerta--erro" role="alert">Sem conexão com o servidor. As ações estão bloqueadas; a tela tentará sincronizar automaticamente.</div>}{erro && !semConexao && <div className="alerta alerta--erro" role="alert">{erro}</div>}
        {mensagem && <div className="alerta alerta--sucesso" role="status">{mensagem}</div>}

        {!dados.sessao ? (
          <section className="painel-card escolha-guiche">
            <div className="icone-card">01</div><h2>Escolha seu guichê</h2><p className="texto-secundario">Um guichê só pode ser utilizado por um atendente de cada vez.</p>
            {guiches.length ? <form onSubmit={(e) => { e.preventDefault(); executar(() => abrirSessaoAtendente(Number(guiche)), 'Sessão de guichê iniciada.'); }}>
              <label htmlFor="guiche">Guichê disponível</label><select id="guiche" value={guiche} onChange={(e) => setGuiche(e.target.value)} required><option value="">Selecione...</option>{guiches.map((g) => <option key={g} value={g}>Guichê {g}</option>)}</select>
              <button className="botao botao--primario" disabled={!guiche || acao || semConexao}>Iniciar sessão</button>
            </form> : <p className="alerta">Não há guichês disponíveis. Solicite ao gestor a liberação de um guichê.</p>}
          </section>
        ) : (
          <div className="grade-atendente">
            <section className="painel-card atendimento-atual">
              <div className="cartao-topo"><div><p className="eyebrow">SENHA ATUAL</p><h2>{atendimento ? atendimento.numero : '— — —'}</h2></div>{atendimento && <span className={`tipo-tag tipo-tag--${atendimento.tipo.toLowerCase()}`}>{NOMES[atendimento.tipo]}</span>}</div>
              {atendimento ? <>
                <div className="estado-atual"><span className="ponto-estado" />{estado === 'EM_ATENDIMENTO' ? 'Atendimento em andamento' : estado === 'CHAMADA_NOVAMENTE' ? 'Aguardando após segunda chamada' : 'Aguardando o cliente comparecer'}</div>
                {estado === 'CHAMADA' && <div className="acoes-atendimento"><button className="botao botao--primario" disabled={acao || semConexao} onClick={() => executar(iniciarAtendimento)}>Iniciar atendimento</button><button className="botao botao--secundario" disabled={acao || semConexao} onClick={() => executar(chamarNovamente, 'Segunda chamada registrada.')}>Chamar novamente</button></div>}
                {estado === 'CHAMADA_NOVAMENTE' && <div className="acoes-atendimento"><button className="botao botao--primario" disabled={acao || semConexao} onClick={() => executar(iniciarAtendimento)}>Iniciar atendimento</button><button className="botao botao--perigo" disabled={acao || semConexao} onClick={() => { if (confirm('Confirmar que o cliente não compareceu após duas chamadas?')) executar(registrarNaoComparecimento, 'Senha registrada como não compareceu.'); }}>Não compareceu</button></div>}
                {estado === 'EM_ATENDIMENTO' && <button className="botao botao--primario botao--cheio" disabled={acao || semConexao} onClick={() => executar(finalizarAtendimento, 'Atendimento finalizado. Guichê liberado para a próxima senha.')}>Finalizar atendimento</button>}
                <p className="texto-secundario chamadas-feitas">Chamadas realizadas: {chamadaNumero || 1} de 2</p>
              </> : <><p className="texto-secundario">Nenhum cliente no momento. Chame a próxima senha quando estiver pronto.</p><button className="botao botao--primario botao--cheio" disabled={acao || semConexao} onClick={() => executar(chamarProximo)}>Chamar próximo</button></>}
            </section>
            <aside className="painel-card filas-card"><p className="eyebrow">FILA DE ESPERA</p><h2>Senhas aguardando</h2><div className="fila-contadores">{['SP','SE','SG'].map((tipo) => <div className="fila-contador" key={tipo}><span className={`fila-bolinha fila-bolinha--${tipo.toLowerCase()}`}>{tipo}</span><div><strong>{dados.filas?.[tipo] ?? 0}</strong><small>{NOMES[tipo]}</small></div></div>)}</div><p className="nota-regra">Ordem de chamada: SP → SE → SG, respeitando as filas disponíveis.</p><button className="botao botao--texto" disabled={acao || semConexao || Boolean(atendimento)} onClick={() => executar(fecharSessaoAtendente, 'Sessão do guichê encerrada.')}>Encerrar sessão do guichê</button></aside>
          </div>
        )}
      </main>
    </div>
  );
}
