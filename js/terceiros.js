/**
 * Consolidação dos Terceiros Colocados — Copa do Mundo FIFA 2026
 *
 * Implementa a tabela de repescagem unificada dos 12 terceiros colocados.
 * As 8 melhores seleções classificadas na 3ª posição de seus respectivos
 * grupos avançam para os trinta e dois avos de final (Round of 32).
 *
 * Critérios de ordenação (nesta ordem):
 * 1. Maior pontuação
 * 2. Melhor saldo de gols
 * 3. Maior número de gols pró
 * 4. Melhor pontuação disciplinar de Fair Play
 * 5. Posição no Ranking da FIFA
 */

import { SELECOES } from './dados.js';

/** Quantidade de terceiros colocados que avançam para a fase eliminatória */
const VAGAS_TERCEIROS_COLOCADOS = 8;

/** Total de grupos no torneio */
const TOTAL_GRUPOS = 12;

/**
 * Coleta o terceiro colocado de cada grupo a partir das classificações calculadas.
 *
 * @param {Object} classificacoesPorGrupo - Mapa de grupoId → array de estatísticas ordenadas
 * @returns {Array} Array com os 12 terceiros colocados e suas informações
 */
export function coletarTerceirosColocados(classificacoesPorGrupo) {
    const terceiros = [];

    for (const [grupoId, classificacao] of Object.entries(classificacoesPorGrupo)) {
        if (classificacao.length >= 3) {
            const terceiroColocado = classificacao[2]; // Índice 2 = 3º lugar
            terceiros.push({
                ...terceiroColocado,
                grupo: grupoId,
                rankingFifa: SELECOES[terceiroColocado.id]?.rankingFifa ?? 999,
            });
        }
    }

    return terceiros;
}

/**
 * Compara dois terceiros colocados seguindo a hierarquia de classificação.
 *
 * @param {Object} selecaoA - Estatísticas do terceiro colocado A
 * @param {Object} selecaoB - Estatísticas do terceiro colocado B
 * @returns {number} Negativo se A é melhor, positivo se B é melhor
 */
function compararTerceiros(selecaoA, selecaoB) {
    // Critério 1: Maior pontuação
    if (selecaoB.pontos !== selecaoA.pontos) {
        return selecaoB.pontos - selecaoA.pontos;
    }

    // Critério 2: Melhor saldo de gols
    if (selecaoB.saldoGols !== selecaoA.saldoGols) {
        return selecaoB.saldoGols - selecaoA.saldoGols;
    }

    // Critério 3: Maior número de gols pró
    if (selecaoB.golsPro !== selecaoA.golsPro) {
        return selecaoB.golsPro - selecaoA.golsPro;
    }

    // Critério 4: Melhor Fair Play (menor dedução = melhor)
    if (selecaoA.fairPlay !== selecaoB.fairPlay) {
        return selecaoA.fairPlay - selecaoB.fairPlay;
    }

    // Critério 5: Posição no Ranking FIFA (menor = melhor)
    return selecaoA.rankingFifa - selecaoB.rankingFifa;
}

/**
 * Ordena e classifica os terceiros colocados, determinando quais avançam
 * e quais são eliminados.
 *
 * @param {Object} classificacoesPorGrupo - Mapa de grupoId → array de estatísticas
 * @returns {Array} Array de terceiros colocados ordenados com flag de classificação
 */
export function classificarTerceirosColocados(classificacoesPorGrupo) {
    const terceiros = coletarTerceirosColocados(classificacoesPorGrupo);

    // Ordena segundo os critérios oficiais
    terceiros.sort(compararTerceiros);

    // Marca os classificados e eliminados
    return terceiros.map((terceiro, indice) => ({
        ...terceiro,
        posicaoGeral: indice + 1,
        classificado: indice < VAGAS_TERCEIROS_COLOCADOS,
    }));
}

/**
 * Verifica se todos os grupos possuem classificação calculada para
 * permitir a consolidação dos terceiros colocados.
 *
 * @param {Object} classificacoesPorGrupo - Mapa de classificações por grupo
 * @returns {boolean} True se todos os 12 grupos possuem dados
 */
export function todosGruposCalculados(classificacoesPorGrupo) {
    const gruposComDados = Object.keys(classificacoesPorGrupo).length;
    return gruposComDados === TOTAL_GRUPOS;
}

/**
 * Gera um resumo estatístico dos terceiros colocados para exibição.
 *
 * @param {Array} terceirosClassificados - Array retornado por classificarTerceirosColocados
 * @returns {Object} Resumo com contagens e médias
 */
export function gerarResumoTerceiros(terceirosClassificados) {
    const classificados = terceirosClassificados.filter((t) => t.classificado);
    const eliminados = terceirosClassificados.filter((t) => !t.classificado);

    return {
        totalTerceiros: terceirosClassificados.length,
        totalClassificados: classificados.length,
        totalEliminados: eliminados.length,
        mediapontosClassificados: classificados.length > 0
            ? (classificados.reduce((soma, t) => soma + t.pontos, 0) / classificados.length).toFixed(1)
            : '0',
        pontosCorte: classificados.length > 0
            ? classificados[classificados.length - 1].pontos
            : 0,
    };
}
