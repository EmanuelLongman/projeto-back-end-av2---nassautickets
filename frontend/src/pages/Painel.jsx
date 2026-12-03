import { useEffect, useRef, useState } from 'react';
import AvisoIndisponivel from '../components/AvisoIndisponivel.jsx';
import ListaChamadas from '../components/ListaChamadas.jsx';
import { buscarPainel } from '../services/api.js';
import { falar, montarTextoChamada } from '../utils/audio.js';

const INTERVALO_MS = 2500;
const chaveDe = (c) => c ? `${c.numero}|${c.chamadaEm}` : null;

export default function Painel() {
  const [chamadas, setChamadas] = useState([]);
  const [semConexao, setSemConexao] = useState(false);
  const [audioAtivo, setAudioAtivo] = useState(false);
  const ultimaFalada = useRef(null);
  const carregouUmaVez = useRef(false);

  useEffect(() => {
    let ativo = true;
    async function atualizar() {
      try {
        const dados = await buscarPainel();
        if (!ativo) return;
        if (!carregouUmaVez.current) {
          // Na primeira carga, não reproduz chamadas antigas após recarregar o navegador.
          ultimaFalada.current = chaveDe(dados[0]);
          carregouUmaVez.current = true;
        }
        setChamadas(dados); setSemConexao(false);
      } catch { if (ativo) setSemConexao(true); }
    }
    atualizar(); const id = setInterval(atualizar, INTERVALO_MS);
    return () => { ativo = false; clearInterval(id); };
  }, []);

  useEffect(() => {
    if (!audioAtivo || !chamadas.length) return;
    const chave = chaveDe(chamadas[0]);
    if (chave === ultimaFalada.current) return;
    const indiceAnterior = chamadas.findIndex((chamada) => chaveDe(chamada) === ultimaFalada.current);
    // Se várias chamadas ocorrerem entre duas consultas, anuncia-as em ordem cronológica.
    // Se o intervalo superar as cinco posições do painel, anuncia somente a mais recente.
    const novas = indiceAnterior > 0
      ? chamadas.slice(0, indiceAnterior).reverse()
      : [chamadas[0]];
    ultimaFalada.current = chave;
    novas.forEach((chamada) => falar(montarTextoChamada(chamada), { cancelar: false }));
  }, [chamadas, audioAtivo]);

  function ativarAudio() { setAudioAtivo(true); }
  return <div className="painel-shell"><header className="painel-topo"><a className="marca" href="/"><span className="marca__icone">nT</span><span><strong>nassauTickets</strong><small>Laboratório de análises clínicas</small></span></a><div><span className="painel-live"><i /> AO VIVO</span><button className="botao botao--secundario" onClick={ativarAudio} disabled={audioAtivo}>{audioAtivo ? 'Áudio ativado' : 'Ativar áudio'}</button></div></header><main className="painel-conteudo"><div className="painel-heading"><p className="eyebrow">ACOMPANHAMENTO</p><h1>Painel de chamadas</h1><p>Fique atento: sua senha será anunciada aqui.</p></div>{semConexao && <AvisoIndisponivel>Sem conexão. As informações podem estar desatualizadas.</AvisoIndisponivel>}<section className="painel-lista"><div className="painel-lista__cabecalho"><span>ÚLTIMAS SENHAS CHAMADAS</span><span>Senha · Guichê</span></div><ListaChamadas chamadas={chamadas} /></section><p className="painel-rodape">Aguarde a chamada e dirija-se ao guichê indicado.</p></main></div>;
}
