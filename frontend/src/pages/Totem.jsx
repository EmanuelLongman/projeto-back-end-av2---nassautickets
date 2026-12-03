import { useEffect, useState } from 'react';
import AvisoIndisponivel from '../components/AvisoIndisponivel.jsx';
import BotaoSenha from '../components/BotaoSenha.jsx';
import { ApiIndisponivelError, emitirSenha, verificarSaude } from '../services/api.js';

const OPCOES = [
  { tipo: 'SP', rotulo: 'Prioritária', descricao: 'Atendimento prioritário previsto em lei' },
  { tipo: 'SG', rotulo: 'Atendimento geral', descricao: 'Coleta e demais serviços' },
  { tipo: 'SE', rotulo: 'Retirada de exames', descricao: 'Retirada de resultados de exames' },
];
const INTERVALO_RECONEXAO_MS = 5000;

export default function Totem() {
  const [senha, setSenha] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);
  const [indisponivel, setIndisponivel] = useState(false);
  useEffect(() => {
    if (!indisponivel) return undefined;
    const id = setInterval(async () => { try { await verificarSaude(); setIndisponivel(false); } catch { /* tenta novamente */ } }, INTERVALO_RECONEXAO_MS);
    return () => clearInterval(id);
  }, [indisponivel]);

  async function escolherTipo(tipo) {
    setCarregando(true); setErro(null); setSenha(null);
    try { setSenha(await emitirSenha(tipo)); }
    catch (e) { if (e instanceof ApiIndisponivelError) setIndisponivel(true); else setErro(e.message); }
    finally { setCarregando(false); }
  }

  function lerOpcoes() {
    if (!('speechSynthesis' in window)) return;
    const fala = new SpeechSynthesisUtterance('Escolha uma opção. Prioritária para atendimento prioritário previsto em lei. Atendimento geral para coleta e demais serviços. Retirada de exames para retirada de resultados.');
    fala.lang = 'pt-BR'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(fala);
  }

  function lerComprovante() {
    if (!senha || !('speechSynthesis' in window)) return;
    const fala = new SpeechSynthesisUtterance(`Sua senha é ${senha.numero}. Aguarde ser chamado no painel.`);
    fala.lang = 'pt-BR'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(fala);
  }

  return <div className="totem-shell"><header className="totem-topo"><a className="marca" href="/"><span className="marca__icone">nT</span><span><strong>nassauTickets</strong><small>Laboratório de análises clínicas</small></span></a><span className="status-pill status-pill--livre">Autoatendimento</span></header><main className="totem-conteudo"><div className="totem-intro"><p className="eyebrow">BEM-VINDO(A)</p><h1>Qual atendimento você precisa?</h1><p>Selecione uma opção para retirar sua senha. Não é necessário informar seus dados pessoais.</p></div>
    {indisponivel && <AvisoIndisponivel>Sistema temporariamente indisponível. Dirija-se à recepção.</AvisoIndisponivel>}{erro && <AvisoIndisponivel>{erro}</AvisoIndisponivel>}
    <div className="totem__opcoes">{OPCOES.map((op) => <BotaoSenha key={op.tipo} {...op} desabilitado={carregando || indisponivel} onEscolher={escolherTipo} />)}</div>
    <div className="totem-leitura"><button className="botao botao--texto" type="button" onClick={lerOpcoes}>Ouvir as opções de atendimento</button></div>
    {carregando && <p className="texto-secundario" role="status">Gerando sua senha...</p>}
    {senha && <section className="comprovante" aria-live="polite"><p className="eyebrow">COMPROVANTE DE ATENDIMENTO</p><h2>Sua senha</h2><p className="comprovante__numero">{senha.numero}</p><p>{OPCOES.find((o) => o.tipo === senha.tipo)?.rotulo}</p><p className="texto-secundario">Emitida em {new Date(senha.emitidaEm).toLocaleString('pt-BR')}</p><p>Aguarde sua chamada no painel.</p><div className="comprovante__acoes"><button className="botao botao--primario" onClick={() => window.print()}>Imprimir comprovante</button><button className="botao botao--secundario" onClick={lerComprovante}>Ouvir senha</button><button className="botao botao--texto" onClick={() => setSenha(null)}>Concluir</button></div></section>}
    <p className="totem-ajuda">Em caso de dúvida, procure a recepção.</p></main></div>;
}
