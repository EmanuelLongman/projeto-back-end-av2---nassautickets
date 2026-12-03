const NOMES_TIPO = { SP: 'Prioritária', SG: 'Geral', SE: 'Retirada de exames' };
export default function ListaChamadas({ chamadas }) {
  if (!chamadas.length) return <div className="painel-vazio"><span>— — —</span><p>Nenhuma senha chamada até o momento.</p></div>;
  return <ol className="chamadas" aria-live="polite" aria-relevant="additions text">
    {chamadas.map((c, i) => <li key={`${c.numero}-${c.chamadaEm}`} className={i === 0 ? 'chamada chamada--atual' : 'chamada'}>
      <div className="chamada__principal"><span className="chamada__posicao">{String(i + 1).padStart(2, '0')}</span><span className="chamada__numero">{c.numero}</span><span className={`tipo-tag tipo-tag--${c.tipo.toLowerCase()}`}>{NOMES_TIPO[c.tipo]}</span>{c.ultimaChamada && <strong className="chamada__selo">Última chamada</strong>}</div>
      <div className="chamada__guiche"><small>DIRIJA-SE AO</small><strong>Guichê {c.guiche}</strong></div>
    </li>)}
  </ol>;
}
