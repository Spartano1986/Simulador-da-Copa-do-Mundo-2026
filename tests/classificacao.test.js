import test from 'node:test';
import assert from 'node:assert';
import { calcularClassificacaoGrupo, ordenarGrupo } from '../js/classificacao.js';

test('calcularClassificacaoGrupo calcula estatísticas corretas', () => {
    const selecoesIds = ['BRA', 'MAR', 'HAI', 'SCO'];
    const confrontos = [
        { id: 1, mandante: 'BRA', visitante: 'MAR' },
        { id: 2, mandante: 'HAI', visitante: 'SCO' },
        { id: 3, mandante: 'BRA', visitante: 'HAI' },
        { id: 4, mandante: 'SCO', visitante: 'MAR' },
        { id: 5, mandante: 'SCO', visitante: 'BRA' },
        { id: 6, mandante: 'MAR', visitante: 'HAI' }
    ];

    const resultados = {
        1: { golsMandante: 3, golsVisitante: 1, fairPlayMandante: -2, fairPlayVisitante: -4 }, // BRA 3x1 MAR
        2: { golsMandante: 0, golsVisitante: 0, fairPlayMandante: -1, fairPlayVisitante: -1 }, // HAI 0x0 SCO
        3: { golsMandante: 4, golsVisitante: 0, fairPlayMandante: 0, fairPlayVisitante: -3 },  // BRA 4x0 HAI
        4: { golsMandante: 1, golsVisitante: 2, fairPlayMandante: -5, fairPlayVisitante: -2 }, // SCO 1x2 MAR
        5: { golsMandante: 0, golsVisitante: 2, fairPlayMandante: -2, fairPlayVisitante: -1 }, // SCO 0x2 BRA
        6: { golsMandante: 2, golsVisitante: 0, fairPlayMandante: -1, fairPlayVisitante: -2 }  // MAR 2x0 HAI
    };

    const classificacao = calcularClassificacaoGrupo(selecoesIds, confrontos, resultados);

    // Brasil: 3 vitórias = 9 pts, GP = 9, GC = 1, SG = +8
    const brasil = classificacao.find(c => c.id === 'BRA');
    assert.strictEqual(brasil.pontos, 9);
    assert.strictEqual(brasil.vitorias, 3);
    assert.strictEqual(brasil.empates, 0);
    assert.strictEqual(brasil.derrotas, 0);
    assert.strictEqual(brasil.golsPro, 9);
    assert.strictEqual(brasil.golsContra, 1);
    assert.strictEqual(brasil.saldoGols, 8);

    // Marrocos: 2 vitórias (SCO, HAI), 1 derrota (BRA) = 6 pts, GP = 5, GC = 4, SG = +1
    const marrocos = classificacao.find(c => c.id === 'MAR');
    assert.strictEqual(marrocos.pontos, 6);
    assert.strictEqual(marrocos.saldoGols, 1);

    // Escócia: 1 empate (HAI), 2 derrotas = 1 pt, GP = 1, GC = 4, SG = -3
    const escocia = classificacao.find(c => c.id === 'SCO');
    assert.strictEqual(escocia.pontos, 1);
    assert.strictEqual(escocia.saldoGols, -3);

    // Haiti: 1 empate (SCO), 2 derrotas = 1 pt, GP = 0, GC = 6, SG = -6
    const haiti = classificacao.find(c => c.id === 'HAI');
    assert.strictEqual(haiti.pontos, 1);
    assert.strictEqual(haiti.saldoGols, -6);
    assert.strictEqual(haiti.golsContra, 6);

    // Ordenação final do grupo: BRA (1º), MAR (2º), SCO (3º), HAI (4º)
    assert.strictEqual(classificacao[0].id, 'BRA');
    assert.strictEqual(classificacao[1].id, 'MAR');
    assert.strictEqual(classificacao[2].id, 'SCO');
    assert.strictEqual(classificacao[3].id, 'HAI');
});
