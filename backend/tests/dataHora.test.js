import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dataValida, inicioDoMes } from '../src/utils/dataHora.js';

describe('utilitários de data', () => {
  it('valida datas no formato AAAA-MM-DD e rejeita datas inexistentes', () => {
    assert.equal(dataValida('2026-12-03'), true);
    assert.equal(dataValida('2026-02-29'), false);
    assert.equal(dataValida('03/12/2026'), false);
  });
  it('calcula o primeiro dia do mês civil', () => {
    assert.equal(inicioDoMes(new Date(2026, 11, 3, 12)), '2026-12-01');
  });
});
