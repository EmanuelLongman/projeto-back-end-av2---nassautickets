import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TRANSICOES_SENHA, transicaoPermitida } from '../src/utils/estadosSenha.js';

describe('máquina de estados das senhas (RN16 / RF33)', () => {
  it('aceita o fluxo normal de atendimento', () => {
    const fluxo = ['EMITIDA', 'AGUARDANDO', 'CHAMADA', 'EM_ATENDIMENTO', 'ATENDIDA'];
    for (let i = 0; i < fluxo.length - 1; i += 1) {
      assert.equal(transicaoPermitida(fluxo[i], fluxo[i + 1]), true);
    }
  });
  it('aceita a segunda chamada e o não comparecimento', () => {
    assert.equal(transicaoPermitida('CHAMADA', 'CHAMADA_NOVAMENTE'), true);
    assert.equal(transicaoPermitida('CHAMADA_NOVAMENTE', 'NAO_COMPARECEU'), true);
    assert.equal(transicaoPermitida('CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'), true);
  });
  it('rejeita transições inválidas e estados finais', () => {
    assert.equal(transicaoPermitida('AGUARDANDO', 'EM_ATENDIMENTO'), false);
    assert.equal(transicaoPermitida('ATENDIDA', 'AGUARDANDO'), false);
    assert.equal(transicaoPermitida('NAO_COMPARECEU', 'CHAMADA'), false);
    assert.deepEqual(TRANSICOES_SENHA.ATENDIDA, []);
  });
});
