import test from 'node:test';
import assert from 'node:assert';
import { classificarTerceirosColocados } from '../js/terceiros.js';

test('classificarTerceirosColocados ordena e marca 8 classificados corretamente', () => {
    // 12 grupos com seus terceiros colocados simulados
    const classificacoesGrupos = {
        A: [{}, {}, { id: 'CZE', pontos: 4, jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golsPro: 3, golsContra: 3, saldoGols: 0, fairPlay: -2 }, {}],
        B: [{}, {}, { id: 'BIH', pontos: 3, jogos: 3, vitorias: 1, empates: 0, derrotas: 2, golsPro: 2, golsContra: 4, saldoGols: -2, fairPlay: -4 }, {}],
        C: [{}, {}, { id: 'SCO', pontos: 1, jogos: 3, vitorias: 0, empates: 1, derrotas: 2, golsPro: 1, golsContra: 5, saldoGols: -4, fairPlay: -1 }, {}],
        D: [{}, {}, { id: 'AUS', pontos: 6, jogos: 3, vitorias: 2, empates: 0, derrotas: 1, golsPro: 5, golsContra: 2, saldoGols: 3, fairPlay: -3 }, {}],
        E: [{}, {}, { id: 'ECU', pontos: 4, jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golsPro: 4, golsContra: 3, saldoGols: 1, fairPlay: -2 }, {}],
        F: [{}, {}, { id: 'SWE', pontos: 3, jogos: 3, vitorias: 1, empates: 0, derrotas: 2, golsPro: 4, golsContra: 4, saldoGols: 0, fairPlay: -1 }, {}],
        G: [{}, {}, { id: 'IRN', pontos: 4, jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golsPro: 2, golsContra: 2, saldoGols: 0, fairPlay: -5 }, {}],
        H: [{}, {}, { id: 'KSA', pontos: 3, jogos: 3, vitorias: 1, empates: 0, derrotas: 2, golsPro: 3, golsContra: 4, saldoGols: -1, fairPlay: -3 }, {}],
        I: [{}, {}, { id: 'IRQ', pontos: 2, jogos: 3, vitorias: 0, empates: 2, derrotas: 1, golsPro: 2, golsContra: 3, saldoGols: -1, fairPlay: -2 }, {}],
        J: [{}, {}, { id: 'AUT', pontos: 4, jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golsPro: 3, golsContra: 3, saldoGols: 0, fairPlay: -1 }, {}],
        K: [{}, {}, { id: 'UZB', pontos: 4, jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golsPro: 1, golsContra: 0, saldoGols: 1, fairPlay: -2 }, {}],
        L: [{}, {}, { id: 'GHA', pontos: 3, jogos: 3, vitorias: 1, empates: 0, derrotas: 2, golsPro: 2, golsContra: 5, saldoGols: -3, fairPlay: -2 }, {}]
    };

    const terceiros = classificarTerceirosColocados(classificacoesGrupos);

    // Deve retornar 12 times
    assert.strictEqual(terceiros.length, 12);

    // O melhor deve ser a Austrália (AUS) com 6 pontos
    assert.strictEqual(terceiros[0].id, 'AUS');
    assert.strictEqual(terceiros[0].pontos, 6);

    // Os 8 primeiros devem ter classificado = true, e os 4 últimos classificado = false
    for (let i = 0; i < 8; i++) {
        assert.strictEqual(terceiros[i].classificado, true, `Posição ${i+1} deve estar classificada`);
        assert.strictEqual(terceiros[i].posicaoGeral, i + 1);
    }
    for (let i = 8; i < 12; i++) {
        assert.strictEqual(terceiros[i].classificado, false, `Posição ${i+1} deve estar eliminada`);
        assert.strictEqual(terceiros[i].posicaoGeral, i + 1);
    }

    // Escócia (SCO) com 1 ponto deve ser a última (12ª)
    assert.strictEqual(terceiros[11].id, 'SCO');
});
