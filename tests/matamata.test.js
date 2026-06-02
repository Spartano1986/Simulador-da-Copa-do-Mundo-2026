import test from 'node:test';
import assert from 'node:assert';
import { simularPartidaMataMata, criarChaveamentoRodada32, simularFaseEliminatoria } from '../js/matamata.js';
import { calcularClassificacaoGeral } from '../js/classificacao.js';

test('Simulação de Partida Mata-Mata resolve empates por prorrogação ou pênaltis', () => {
    // Vamos rodar algumas simulações para garantir que se houver empate, decide em prorrogação/pênaltis e gera um vencedor
    for (let i = 0; i < 20; i++) {
        const res = simularPartidaMataMata('BRA', 'ARG');
        assert.ok(res.vencedor, 'Partida deve ter sempre um vencedor');
        assert.ok(res.perdedor, 'Partida deve ter sempre um perdedor');
        assert.strictEqual(res.vencedor !== res.perdedor, true, 'Vencedor e perdedor devem ser diferentes');

        if (res.golsMandanteNormal === res.golsVisitanteNormal) {
            assert.strictEqual(res.prorrogacao, true, 'Deve ter ocorrido prorrogação em caso de empate no tempo normal');
            if (res.golsMandanteNormal + res.golsMandantePro === res.golsVisitanteNormal + res.golsVisitantePro) {
                assert.strictEqual(res.penaltis, true, 'Deve ter ocorrido disputa de pênaltis se empate persistir na prorrogação');
                assert.notStrictEqual(res.penaltisMandante, res.penaltisVisitante, 'Pênaltis não podem empatar no final');
            }
        }
    }
});

test('Chaveamento da Rodada de 32 segue pareamento FIFA 2026', () => {
    // Dados fictícios de classificação
    const classificacoesGrupos = {
        A: [{ id: 'MEX' }, { id: 'KOR' }],
        B: [{ id: 'CAN' }, { id: 'SUI' }],
        C: [{ id: 'BRA' }, { id: 'MAR' }],
        D: [{ id: 'USA' }, { id: 'TUR' }],
        E: [{ id: 'GER' }, { id: 'ECU' }],
        F: [{ id: 'NED' }, { id: 'SWE' }],
        G: [{ id: 'BEL' }, { id: 'EGY' }],
        H: [{ id: 'ESP' }, { id: 'URU' }],
        I: [{ id: 'FRA' }, { id: 'NOR' }],
        J: [{ id: 'ARG' }, { id: 'AUT' }],
        K: [{ id: 'POR' }, { id: 'COL' }],
        L: [{ id: 'ENG' }, { id: 'CRO' }]
    };

    const melhoresTerceiros = [
        { id: 'CZE', posicaoGeral: 1 },
        { id: 'ECU', posicaoGeral: 2 },
        { id: 'SWE', posicaoGeral: 3 },
        { id: 'IRN', posicaoGeral: 4 },
        { id: 'AUT', posicaoGeral: 5 },
        { id: 'UZB', posicaoGeral: 6 },
        { id: 'BIH', posicaoGeral: 7 },
        { id: 'GHA', posicaoGeral: 8 }
    ];

    const chavesR32 = criarChaveamentoRodada32(classificacoesGrupos, melhoresTerceiros);

    assert.strictEqual(chavesR32.length, 16, 'Devem ser gerados 16 confrontos para a Rodada de 32');

    // Jogo 1 (R32_1): 1A (MEX) vs 8º melhor terceiro (GHA)
    assert.strictEqual(chavesR32[0].mandante, 'MEX');
    assert.strictEqual(chavesR32[0].visitante, 'GHA');

    // Jogo 2 (R32_2): 1B (CAN) vs 7º melhor terceiro (BIH)
    assert.strictEqual(chavesR32[1].mandante, 'CAN');
    assert.strictEqual(chavesR32[1].visitante, 'BIH');

    // Jogo 9 (R32_9): 1I (FRA) vs 2A (KOR)
    assert.strictEqual(chavesR32[8].mandante, 'FRA');
    assert.strictEqual(chavesR32[8].visitante, 'KOR');

    // Jogo 13 (R32_13): 2E (ECU) vs 2G (EGY)
    assert.strictEqual(chavesR32[12].mandante, 'ECU');
    assert.strictEqual(chavesR32[12].visitante, 'EGY');
});

test('Calcular Classificação Geral gera pódio e ordem correta', () => {
    // Criamos classificações dos grupos fictícias de 4 times por grupo
    const classificacoesGrupos = {
        A: [
            { id: 'MEX', jogos: 3, vitorias: 2, empates: 1, derrotas: 0, golsPro: 5, golsContra: 2, saldoGols: 3, pontos: 7, fairPlay: -2 },
            { id: 'KOR', jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golsPro: 3, golsContra: 3, saldoGols: 0, pontos: 4, fairPlay: -3 },
            { id: 'CZE', jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golsPro: 3, golsContra: 3, saldoGols: 0, pontos: 4, fairPlay: -4 },
            { id: 'ZAF', jogos: 3, vitorias: 0, empates: 1, derrotas: 2, golsPro: 1, golsContra: 4, saldoGols: -3, pontos: 1, fairPlay: -1 }
        ]
    };
    // Adicionamos os outros grupos para ter todas as 48 seleções para simular
    const letrasGrupos = ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
    letrasGrupos.forEach((letra, index) => {
        classificacoesGrupos[letra] = [
            { id: `S${index}_1`, jogos: 3, vitorias: 2, empates: 1, derrotas: 0, golsPro: 5, golsContra: 2, saldoGols: 3, pontos: 7, fairPlay: -2 },
            { id: `S${index}_2`, jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golsPro: 3, golsContra: 3, saldoGols: 0, pontos: 4, fairPlay: -3 },
            { id: `S${index}_3`, jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golsPro: 3, golsContra: 3, saldoGols: 0, pontos: 4, fairPlay: -4 },
            { id: `S${index}_4`, jogos: 3, vitorias: 0, empates: 1, derrotas: 2, golsPro: 1, golsContra: 4, saldoGols: -3, pontos: 1, fairPlay: -1 }
        ];
    });

    const resultadosMataMata = {
        'R32_1': { mandante: 'MEX', visitante: 'S0_3', golsMandanteNormal: 2, golsVisitanteNormal: 1, golsMandantePro: 0, golsVisitantePro: 0, golsMandanteTotal: 2, golsVisitanteTotal: 1, prorrogacao: false, penaltis: false, vencedor: 'MEX', perdedor: 'S0_3', fairPlayMandante: -2, fairPlayVisitante: -1 },
        'OIT_1': { mandante: 'MEX', visitante: 'S1_1', golsMandanteNormal: 1, golsVisitanteNormal: 1, golsMandantePro: 1, golsVisitantePro: 0, golsMandanteTotal: 2, golsVisitanteTotal: 1, prorrogacao: true, penaltis: false, vencedor: 'MEX', perdedor: 'S1_1', fairPlayMandante: -1, fairPlayVisitante: -3 },
        'QUA_1': { mandante: 'MEX', visitante: 'S2_1', golsMandanteNormal: 0, golsVisitanteNormal: 0, golsMandantePro: 0, golsVisitantePro: 0, golsMandanteTotal: 0, golsVisitanteTotal: 0, prorrogacao: true, penaltis: true, penaltisMandante: 5, penaltisVisitante: 4, vencedor: 'MEX', perdedor: 'S2_1', fairPlayMandante: -1, fairPlayVisitante: -2 },
        'SEM_1': { mandante: 'MEX', visitante: 'S3_1', golsMandanteNormal: 2, golsVisitanteNormal: 0, golsMandantePro: 0, golsVisitantePro: 0, golsMandanteTotal: 2, golsVisitanteTotal: 0, prorrogacao: false, penaltis: false, vencedor: 'MEX', perdedor: 'S3_1', fairPlayMandante: 0, fairPlayVisitante: -1 },
        'TERC_1': { mandante: 'S3_1', visitante: 'S4_1', golsMandanteNormal: 1, golsVisitanteNormal: 2, golsMandantePro: 0, golsVisitantePro: 0, golsMandanteTotal: 1, golsVisitanteTotal: 2, prorrogacao: false, penaltis: false, vencedor: 'S4_1', perdedor: 'S3_1', fairPlayMandante: -2, fairPlayVisitante: -1 },
        'FIN_1': { mandante: 'MEX', visitante: 'S5_1', golsMandanteNormal: 1, golsVisitanteNormal: 0, golsMandantePro: 0, golsVisitantePro: 0, golsMandanteTotal: 1, golsVisitanteTotal: 0, prorrogacao: false, penaltis: false, vencedor: 'MEX', perdedor: 'S5_1', fairPlayMandante: -1, fairPlayVisitante: -2 }
    };

    const ordenacaoGeral = calcularClassificacaoGeral(classificacoesGrupos, resultadosMataMata);

    assert.strictEqual(ordenacaoGeral.length, 48, 'Devem ser listados todos os 48 times');

    // 1º deve ser MEX (Campeão)
    assert.strictEqual(ordenacaoGeral[0].id, 'MEX');
    assert.strictEqual(ordenacaoGeral[0].faseEliminacao, 'CAMPEAO');

    // 2º deve ser S5_1 (Vice)
    assert.strictEqual(ordenacaoGeral[1].id, 'S5_1');
    assert.strictEqual(ordenacaoGeral[1].faseEliminacao, 'VICE');

    // 3º deve ser S4_1 (3º Lugar)
    assert.strictEqual(ordenacaoGeral[2].id, 'S4_1');
    assert.strictEqual(ordenacaoGeral[2].faseEliminacao, '3_LUGAR');

    // 4º deve ser S3_1 (4º Lugar)
    assert.strictEqual(ordenacaoGeral[3].id, 'S3_1');
    assert.strictEqual(ordenacaoGeral[3].faseEliminacao, '4_LUGAR');
});
