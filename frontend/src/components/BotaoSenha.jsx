export default function BotaoSenha({ tipo, rotulo, descricao, desabilitado, onEscolher }) {
  return <button type="button" className={`botao-senha botao-senha--${tipo.toLowerCase()}`} disabled={desabilitado} onClick={() => onEscolher(tipo)}>
    <span className="botao-senha__sigla">{tipo}</span><strong>{rotulo}</strong><span>{descricao}</span><span className="botao-senha__acao">Selecionar →</span>
  </button>;
}
