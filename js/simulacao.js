/**
 * Motor de Simulação — Copa do Mundo FIFA 2026
 *
 * Implementa a Distribuição de Poisson bivariada com correção de Dixon-Coles
 * para geração probabilística de resultados de partidas de futebol.
 *
 * Referência: Dixon, M. & Coles, S. (1997). "Modelling Association Football
 * Scores and Inefficiencies in the Football Betting Market."
 */

import { SELECOES } from './dados.js';
import { ordenarGrupo, criarContextoFast, ordenarGrupoFast } from './classificacao.js';

/** Média histórica de gols por partida em Copas do Mundo */
const MEDIA_HISTORICA_GOLS = 1.35;

/** Coeficiente de correlação empírico para correção de Dixon-Coles */
const COEFICIENTE_CORRELACAO_DIXON_COLES = -0.10;

/** Número de iterações para simulação de Monte Carlo */
const ITERACOES_MONTE_CARLO = 10_000;

/** Limite máximo de gols por equipe em uma partida (segurança) */
const LIMITE_MAXIMO_GOLS = 10;

/**
 * Calcula os gols esperados (λ) para cada seleção em um confronto direto.
 *
 * Fórmula: λ_i,j = λ₀ × α_i × β_j × (1 + γ_i)
 *
 * @param {Object} selecaoMandante - Parâmetros da seleção mandante
 * @param {Object} selecaoVisitante - Parâmetros da seleção visitante
 * @returns {{ lambdaMandante: number, lambdaVisitante: number }}
 */
export function calcularGolsEsperados(selecaoMandante, selecaoVisitante) {
    const lambdaMandante = (
        MEDIA_HISTORICA_GOLS
        * selecaoMandante.ataque
        * selecaoVisitante.defesa
        * (1 + selecaoMandante.anfitriao)
    );

    const lambdaVisitante = (
        MEDIA_HISTORICA_GOLS
        * selecaoVisitante.ataque
        * selecaoMandante.defesa
        * (1 + selecaoVisitante.anfitriao)
    );

    return { lambdaMandante, lambdaVisitante };
}

/**
 * Gera uma amostra aleatória da distribuição de Poisson usando o algoritmo de Knuth.
 *
 * O algoritmo utiliza o limite de Euler (e^-λ) e multiplicação acumulada de
 * números aleatórios uniformes para determinar o valor amostrado.
 *
 * @param {number} lambda - Taxa esperada (λ > 0)
 * @returns {number} Número inteiro não-negativo amostrado
 */
export function gerarResultadoPoisson(lambda) {
    if (lambda <= 0) {
        return 0;
    }

    const limiteEuler = Math.exp(-lambda);
    let quantidadeGols = 0;
    let probabilidadeAcumulada = 1.0;

    do {
        quantidadeGols++;
        probabilidadeAcumulada *= Math.random();
    } while (probabilidadeAcumulada > limiteEuler);

    return Math.min(quantidadeGols - 1, LIMITE_MAXIMO_GOLS);
}

/**
 * Aplica a correção de Dixon-Coles para ajustar probabilidades de placares
 * de baixa contagem de gols (0×0 e 1×1).
 *
 * O coeficiente τ(x,y) corrige a limitação da Poisson clássica que subestima
 * a dependência entre os gols das duas equipes em placares baixos.
 *
 * @param {number} golsMandante - Gols gerados para o mandante
 * @param {number} golsVisitante - Gols gerados para o visitante
 * @param {number} lambdaMandante - λ do mandante
 * @param {number} lambdaVisitante - λ do visitante
 * @returns {{ golsMandante: number, golsVisitante: number }}
 */
export function aplicarCorrecaoDixonColes(
    golsMandante,
    golsVisitante,
    lambdaMandante,
    lambdaVisitante
) {
    const rho = COEFICIENTE_CORRELACAO_DIXON_COLES;
    let golsMandanteCorrigido = golsMandante;
    let golsVisitanteCorrigido = golsVisitante;

    if (golsMandante === 0 && golsVisitante === 0) {
        const probabilidadeCorrecao = 1 - lambdaMandante * lambdaVisitante * rho;
        if (Math.random() > probabilidadeCorrecao) {
            golsMandanteCorrigido = Math.random() > 0.5 ? 1 : 0;
            golsVisitanteCorrigido = golsMandanteCorrigido === 1 ? 0 : 1;
        }
    } else if (golsMandante === 1 && golsVisitante === 1) {
        const probabilidadeCorrecao = 1 - rho;
        if (Math.random() > probabilidadeCorrecao) {
            golsMandanteCorrigido = Math.random() > 0.5 ? 2 : 1;
            golsVisitanteCorrigido = golsMandanteCorrigido === 2 ? 1 : 2;
        }
    }

    return {
        golsMandante: golsMandanteCorrigido,
        golsVisitante: golsVisitanteCorrigido,
    };
}

/**
 * Simula de forma probabilística a dedução de pontos de Fair Play de um time em um jogo.
 * Deduções: Cartão Amarelo (-1), Segundo Amarelo (-3 total), Vermelho Direto (-4), Amarelo + Vermelho Direto (-5).
 *
 * @returns {number} Valor negativo correspondente à dedução de Fair Play
 */
export function simularFairPlayPartida() {
    let pontos = 0;
    const randAmarelos = Math.random();
    let amarelos = 0;
    
    if (randAmarelos > 0.88) amarelos = 3;
    else if (randAmarelos > 0.60) amarelos = 2;
    else if (randAmarelos > 0.25) amarelos = 1;
    
    pontos -= amarelos;

    // 5% de chance de cartão vermelho no jogo
    if (Math.random() < 0.05) {
        const tipoVermelho = Math.random();
        if (tipoVermelho < 0.4) {
            // Vermelho direto (-4 pontos)
            pontos -= 4;
        } else if (tipoVermelho < 0.8 && amarelos > 0) {
            // Segundo amarelo (-3 pontos no total. Já descontamos 1 do amarelo, então desconta mais 2)
            pontos -= 2;
        } else {
            // Amarelo + Vermelho direto (-5 pontos no total. Já descontamos 1 do amarelo, então desconta mais 4)
            pontos -= 4;
        }
    }
    
    return pontos;
}

/**
 * Simula uma partida completa entre duas seleções.
 *
 * Pipeline: calcular λ → amostrar Poisson → aplicar Dixon-Coles → simular Fair Play
 *
 * @param {string} idMandante - ID da seleção mandante
 * @param {string} idVisitante - ID da seleção visitante
 * @returns {{ golsMandante: number, golsVisitante: number, fairPlayMandante: number, fairPlayVisitante: number }}
 */
export function simularPartida(idMandante, idVisitante) {
    const selecaoMandante = SELECOES[idMandante];
    const selecaoVisitante = SELECOES[idVisitante];

    if (!selecaoMandante || !selecaoVisitante) {
        throw new Error(`Seleção não encontrada: ${idMandante} ou ${idVisitante}`);
    }

    const { lambdaMandante, lambdaVisitante } = calcularGolsEsperados(
        selecaoMandante,
        selecaoVisitante
    );

    const golsBrutosMandante = gerarResultadoPoisson(lambdaMandante);
    const golsBrutosVisitante = gerarResultadoPoisson(lambdaVisitante);

    const resultadoPlacar = aplicarCorrecaoDixonColes(
        golsBrutosMandante,
        golsBrutosVisitante,
        lambdaMandante,
        lambdaVisitante
    );

    return {
        ...resultadoPlacar,
        fairPlayMandante: simularFairPlayPartida(),
        fairPlayVisitante: simularFairPlayPartida(),
    };
}

/**
 * Executa simulação de Monte Carlo para calcular probabilidades de
 * classificação de cada seleção dentro de um grupo.
 *
 * Roda N iterações estocásticas completas e contabiliza em quantas
 * cada equipe ficou em 1º, 2º, 3º ou 4º lugar.
 *
 * @param {string[]} idsSelecoes - Array com 4 IDs de seleções do grupo
 * @param {Array} confrontosDoGrupo - Array de confrontos do grupo
 * @param {Function} funcaoOrdenacao - Função de ordenação (do módulo classificacao.js)
 * @param {number} [iteracoes=ITERACOES_MONTE_CARLO] - Número de simulações
 * @returns {Object} Mapa de id → { primeiro, segundo, terceiro, quarto } em percentuais
 */
export function simularMonteCarloGrupo(
    idsSelecoes,
    confrontosDoGrupo,
    funcaoOrdenacao,
    iteracoes = ITERACOES_MONTE_CARLO
) {
    const usarFastPath = (funcaoOrdenacao === ordenarGrupo || !funcaoOrdenacao);
    
    const contadores = {};
    for (const id of idsSelecoes) {
        contadores[id] = { primeiro: 0, segundo: 0, terceiro: 0, quarto: 0 };
    }

    const posicoes = ['primeiro', 'segundo', 'terceiro', 'quarto'];

    if (usarFastPath) {
        // Pré-aloca o contexto de classificação e o mapa de resultados para evitar GC pressure
        const contexto = criarContextoFast(idsSelecoes, confrontosDoGrupo);
        const resultadosSimulados = {};
        for (let i = 0; i < 6; i++) {
            const confronto = confrontosDoGrupo[i];
            resultadosSimulados[confronto.id] = {
                golsMandante: 0,
                golsVisitante: 0,
                fairPlayMandante: 0,
                fairPlayVisitante: 0
            };
        }

        for (let i = 0; i < iteracoes; i++) {
            // Simulação in-place das partidas sem alocação
            for (let j = 0; j < 6; j++) {
                const confronto = confrontosDoGrupo[j];
                const resObj = resultadosSimulados[confronto.id];
                const resultado = simularPartida(confronto.mandante, confronto.visitante);
                
                resObj.golsMandante = resultado.golsMandante;
                resObj.golsVisitante = resultado.golsVisitante;
                resObj.fairPlayMandante = resultado.fairPlayMandante;
                resObj.fairPlayVisitante = resultado.fairPlayVisitante;
            }

            // Ordenação in-place usando fast path
            const classificacao = ordenarGrupoFast(confrontosDoGrupo, resultadosSimulados, contexto);

            for (let j = 0; j < 4; j++) {
                contadores[classificacao[j].id][posicoes[j]]++;
            }
        }
    } else {
        // Fallback legado para o caso de ordenações personalizadas
        for (let i = 0; i < iteracoes; i++) {
            const resultadosSimulados = {};

            for (const confronto of confrontosDoGrupo) {
                const resultado = simularPartida(confronto.mandante, confronto.visitante);
                resultadosSimulados[confronto.id] = {
                    golsMandante: resultado.golsMandante,
                    golsVisitante: resultado.golsVisitante,
                    fairPlayMandante: resultado.fairPlayMandante,
                    fairPlayVisitante: resultado.fairPlayVisitante,
                };
            }

            const classificacao = funcaoOrdenacao(idsSelecoes, confrontosDoGrupo, resultadosSimulados);

            classificacao.forEach((selecao, indice) => {
                if (indice < posicoes.length) {
                    contadores[selecao.id][posicoes[indice]]++;
                }
            });
        }
    }

    const probabilidades = {};
    for (const id of idsSelecoes) {
        probabilidades[id] = {
            primeiro: ((contadores[id].primeiro / iteracoes) * 100).toFixed(1),
            segundo: ((contadores[id].segundo / iteracoes) * 100).toFixed(1),
            terceiro: ((contadores[id].terceiro / iteracoes) * 100).toFixed(1),
            quarto: ((contadores[id].quarto / iteracoes) * 100).toFixed(1),
        };
    }

    return probabilidades;
}
