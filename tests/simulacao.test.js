import test from 'node:test';
import assert from 'node:assert';
import { 
    gerarResultadoPoisson, 
    calcularGolsEsperados, 
    simularPartida, 
    simularFairPlayPartida 
} from '../js/simulacao.js';
import { SELECOES } from '../js/dados.js';

test('Motor Poisson - gerarResultadoPoisson gera valores válidos', () => {
    const lambda = 1.5;
    for (let i = 0; i < 50; i++) {
        const gols = gerarResultadoPoisson(lambda);
        assert.ok(Number.isInteger(gols), 'Gols devem ser inteiros');
        assert.ok(gols >= 0, 'Gols não podem ser negativos');
    }
});

test('Calcular Gols Esperados (Lambdas) respeita força das seleções', () => {
    const selecaoA = SELECOES['BRA']; // Forte (ataque alto, defesa forte)
    const selecaoB = SELECOES['HAI']; // Fraca (ataque baixo, defesa fraca)

    const { lambdaMandante: lambdaBra, lambdaVisitante: lambdaHai } = calcularGolsEsperados(selecaoA, selecaoB);

    assert.ok(lambdaBra > lambdaHai, 'Brasil deve ter expectativa de gols maior que o Haiti');
});

test('Simular Partida gera resultado estruturado', () => {
    const res = simularPartida('BRA', 'FRA');
    
    assert.ok('golsMandante' in res, 'Deve conter gols do mandante');
    assert.ok('golsVisitante' in res, 'Deve conter gols do visitante');
    assert.ok('fairPlayMandante' in res, 'Deve conter cartões do mandante');
    assert.ok('fairPlayVisitante' in res, 'Deve conter cartões do visitante');
    
    assert.ok(Number.isInteger(res.golsMandante), 'Gols mandante deve ser inteiro');
    assert.ok(Number.isInteger(res.golsVisitante), 'Gols visitante deve ser inteiro');
    assert.ok(res.fairPlayMandante <= 0, 'Pontos de fair play devem ser negativos ou zero');
});

test('Simular Fair Play gera penalidade negativa ou zero', () => {
    for (let i = 0; i < 50; i++) {
        const fp = simularFairPlayPartida();
        assert.ok(fp <= 0, 'Fair play deve ser menor ou igual a zero');
        assert.ok(Number.isInteger(fp), 'Fair play deve ser inteiro');
    }
});
