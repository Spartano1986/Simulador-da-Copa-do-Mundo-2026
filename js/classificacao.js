/**
 * Algoritmo de Classificação — Copa do Mundo FIFA 2026
 *
 * Implementa os 8 critérios oficiais de desempate da FIFA para ordenação
 * das seleções dentro de cada grupo da fase de grupos.
 *
 * Hierarquia de Desempate:
 * 1. Pontos gerais
 * 2. Saldo de gols geral
 * 3. Gols pró geral
 * 4. Pontos no confronto direto
 * 5. Saldo de gols no confronto direto
 * 6. Gols pró no confronto direto
 * 7. Pontos de Fair Play
 * 8. Sorteio (aleatório)
 */

/**
 * Calcula as estatísticas completas de uma seleção no grupo.
 *
 * @param {string} idSelecao - ID da seleção
 * @param {Array} confrontosDoGrupo - Confrontos do grupo
 * @param {Object} resultados - Mapa de idConfronto → { golsMandante, golsVisitante }
 * @returns {Object} Estatísticas calculadas
 */
export function calcularEstatisticasSelecao(idSelecao, confrontosDoGrupo, resultados) {
    const estatisticas = {
        id: idSelecao,
        jogos: 0,
        vitorias: 0,
        empates: 0,
        derrotas: 0,
        golsPro: 0,
        golsContra: 0,
        saldoGols: 0,
        pontos: 0,
        fairPlay: 0,
    };

    for (const confronto of confrontosDoGrupo) {
        const resultado = resultados[confronto.id];
        if (!resultado && resultado !== 0) {
            continue;
        }

        const ehMandante = confronto.mandante === idSelecao;
        const ehVisitante = confronto.visitante === idSelecao;

        if (!ehMandante && !ehVisitante) {
            continue;
        }

        // Verifica se ambos os gols estão definidos (incluindo zero)
        if (resultado.golsMandante == null || resultado.golsVisitante == null) {
            continue;
        }

        const golsMarcados = ehMandante ? resultado.golsMandante : resultado.golsVisitante;
        const golsSofridos = ehMandante ? resultado.golsVisitante : resultado.golsMandante;
        const fairPlayDeducao = ehMandante ? (resultado.fairPlayMandante || 0) : (resultado.fairPlayVisitante || 0);

        estatisticas.jogos++;
        estatisticas.golsPro += golsMarcados;
        estatisticas.golsContra += golsSofridos;
        estatisticas.saldoGols += (golsMarcados - golsSofridos);
        estatisticas.fairPlay += fairPlayDeducao;

        if (golsMarcados > golsSofridos) {
            estatisticas.vitorias++;
            estatisticas.pontos += 3;
        } else if (golsMarcados === golsSofridos) {
            estatisticas.empates++;
            estatisticas.pontos += 1;
        } else {
            estatisticas.derrotas++;
        }
    }

    return estatisticas;
}

/**
 * Calcula as estatísticas de confronto direto entre um subconjunto de seleções.
 *
 * Filtra apenas as partidas disputadas entre as seleções empatadas
 * para aplicar os critérios 4, 5 e 6 da hierarquia FIFA.
 *
 * @param {string[]} idsEmpatados - IDs das seleções com mesma pontuação
 * @param {Array} confrontosDoGrupo - Todos os confrontos do grupo
 * @param {Object} resultados - Mapa de resultados
 * @returns {Object} Mapa de id → estatísticas do confronto direto
 */
export function calcularConfrontoDireto(idsEmpatados, confrontosDoGrupo, resultados) {
    const confrontosDiretos = confrontosDoGrupo.filter((confronto) => {
        return (
            idsEmpatados.includes(confronto.mandante)
            && idsEmpatados.includes(confronto.visitante)
        );
    });

    const estatisticasDiretas = {};
    for (const id of idsEmpatados) {
        estatisticasDiretas[id] = calcularEstatisticasSelecao(
            id,
            confrontosDiretos,
            resultados
        );
    }

    return estatisticasDiretas;
}

/**
 * Compara duas seleções aplicando a hierarquia completa de 8 critérios FIFA.
 *
 * @param {Object} selecaoA - Estatísticas gerais da seleção A
 * @param {Object} selecaoB - Estatísticas gerais da seleção B
 * @param {Object|null} confrontoDiretoA - Estatísticas do confronto direto de A
 * @param {Object|null} confrontoDiretoB - Estatísticas do confronto direto de B
 * @returns {number} Negativo se A é melhor, positivo se B é melhor, 0 se iguais
 */
function compararSelecoes(selecaoA, selecaoB, confrontoDiretoA, confrontoDiretoB) {
    // Critério 1: Pontos gerais
    if (selecaoB.pontos !== selecaoA.pontos) {
        return selecaoB.pontos - selecaoA.pontos;
    }

    // Critério 2: Saldo de gols geral
    if (selecaoB.saldoGols !== selecaoA.saldoGols) {
        return selecaoB.saldoGols - selecaoA.saldoGols;
    }

    // Critério 3: Gols pró geral
    if (selecaoB.golsPro !== selecaoA.golsPro) {
        return selecaoB.golsPro - selecaoA.golsPro;
    }

    // Critérios 4-6: Confronto direto (quando disponível)
    if (confrontoDiretoA && confrontoDiretoB) {
        // Critério 4: Pontos no confronto direto
        if (confrontoDiretoB.pontos !== confrontoDiretoA.pontos) {
            return confrontoDiretoB.pontos - confrontoDiretoA.pontos;
        }

        // Critério 5: Saldo de gols no confronto direto
        if (confrontoDiretoB.saldoGols !== confrontoDiretoA.saldoGols) {
            return confrontoDiretoB.saldoGols - confrontoDiretoA.saldoGols;
        }

        // Critério 6: Gols pró no confronto direto
        if (confrontoDiretoB.golsPro !== confrontoDiretoA.golsPro) {
            return confrontoDiretoB.golsPro - confrontoDiretoA.golsPro;
        }
    }

    // Critério 7: Fair Play (menor dedução = melhor, então inverte)
    if (selecaoA.fairPlay !== selecaoB.fairPlay) {
        return selecaoA.fairPlay - selecaoB.fairPlay;
    }

    // Critério 8: Sorteio (aleatório)
    return Math.random() - 0.5;
}

/**
 * Ordena as seleções de um grupo aplicando todos os critérios de desempate FIFA.
 *
 * O algoritmo primeiro ordena por pontos e, quando há empates, calcula o
 * confronto direto entre as seleções empatadas para resolver a posição.
 *
 * @param {string[]} idsSelecoes - IDs das 4 seleções do grupo
 * @param {Array} confrontosDoGrupo - Confrontos do grupo
 * @param {Object} resultados - Mapa de resultados
 * @returns {Array} Array de estatísticas ordenado do 1º ao 4º lugar
 */
export function ordenarGrupo(idsSelecoes, confrontosDoGrupo, resultados) {
    // Calcula estatísticas gerais de cada seleção
    const estatisticas = idsSelecoes.map((id) =>
        calcularEstatisticasSelecao(id, confrontosDoGrupo, resultados)
    );

    // Agrupa seleções com mesma pontuação para aplicar confronto direto
    const gruposEmpatados = agruparPorPontuacao(estatisticas);

    // Para cada grupo de empatados, calcula confronto direto
    const confrontosDiretos = {};
    for (const grupo of gruposEmpatados) {
        if (grupo.length > 1) {
            const idsEmpatados = grupo.map((s) => s.id);
            const diretos = calcularConfrontoDireto(
                idsEmpatados,
                confrontosDoGrupo,
                resultados
            );
            Object.assign(confrontosDiretos, diretos);
        }
    }

    // Ordena aplicando a hierarquia completa
    estatisticas.sort((selecaoA, selecaoB) => {
        const confrontoDiretoA = confrontosDiretos[selecaoA.id] || null;
        const confrontoDiretoB = confrontosDiretos[selecaoB.id] || null;
        return compararSelecoes(selecaoA, selecaoB, confrontoDiretoA, confrontoDiretoB);
    });

    // Adiciona posição final
    return estatisticas.map((estatistica, indice) => ({
        ...estatistica,
        posicao: indice + 1,
    }));
}

/**
 * Agrupa seleções que possuem a mesma pontuação.
 *
 * @param {Array} estatisticas - Array de estatísticas das seleções
 * @returns {Array<Array>} Array de grupos de seleções empatadas em pontos
 */
function agruparPorPontuacao(estatisticas) {
    const grupos = {};

    for (const estatistica of estatisticas) {
        const chave = estatistica.pontos;
        if (!grupos[chave]) {
            grupos[chave] = [];
        }
        grupos[chave].push(estatistica);
    }

    return Object.values(grupos);
}

/**
 * Calcula as estatísticas completas de um grupo inteiro.
 *
 * @param {string[]} idsSelecoes - IDs das 4 seleções do grupo
 * @param {Array} confrontosDoGrupo - Confrontos do grupo
 * @param {Object} resultados - Mapa de resultados
 * @returns {Array} Array ordenado com estatísticas e posição de cada seleção
 */
export function calcularClassificacaoGrupo(idsSelecoes, confrontosDoGrupo, resultados) {
    return ordenarGrupo(idsSelecoes, confrontosDoGrupo, resultados);
}

/**
 * Cria uma estrutura de contexto pré-alocada para otimização da simulação de Monte Carlo.
 *
 * @param {string[]} idsSelecoes - IDs das 4 seleções do grupo
 * @param {Array} confrontosDoGrupo - Confrontos do grupo
 * @returns {Object} Estrutura de contexto fast
 */
export function criarContextoFast(idsSelecoes, confrontosDoGrupo) {
    const indices = {};
    idsSelecoes.forEach((id, index) => {
        indices[id] = index;
    });

    const stats = idsSelecoes.map(id => ({
        id: id,
        pontos: 0,
        saldoGols: 0,
        golsPro: 0,
        golsContra: 0,
        fairPlay: 0
    }));

    const mapaConfrontos = {};
    idsSelecoes.forEach(idA => {
        mapaConfrontos[idA] = {};
    });

    confrontosDoGrupo.forEach(confronto => {
        mapaConfrontos[confronto.mandante][confronto.visitante] = confronto;
        mapaConfrontos[confronto.visitante][confronto.mandante] = confronto;
    });

    return {
        indices,
        stats,
        mapaConfrontos
    };
}

/**
 * Ordena as seleções de um grupo de forma ultra rápida, específica para Monte Carlo.
 * Reutiliza objetos e evita alocações desnecessárias.
 *
 * @param {Array} confrontosDoGrupo - Confrontos do grupo
 * @param {Object} resultados - Mapa de resultados simulados
 * @param {Object} contexto - Contexto pré-alocado
 * @returns {Array} Array de estatísticas ordenado
 */
export function ordenarGrupoFast(confrontosDoGrupo, resultados, contexto) {
    const { indices, stats, mapaConfrontos } = contexto;

    // 1. Reseta as estatísticas reutilizáveis
    for (let i = 0; i < 4; i++) {
        const s = stats[i];
        s.pontos = 0;
        s.saldoGols = 0;
        s.golsPro = 0;
        s.golsContra = 0;
        s.fairPlay = 0;
    }

    // 2. Acumula estatísticas a partir dos confrontos do grupo
    for (let i = 0; i < 6; i++) {
        const confronto = confrontosDoGrupo[i];
        const res = resultados[confronto.id];
        
        const idxMandante = indices[confronto.mandante];
        const idxVisitante = indices[confronto.visitante];
        
        const gM = res.golsMandante;
        const gV = res.golsVisitante;
        
        stats[idxMandante].golsPro += gM;
        stats[idxVisitante].golsPro += gV;
        stats[idxMandante].golsContra += gV;
        stats[idxVisitante].golsContra += gM;
        stats[idxMandante].saldoGols += (gM - gV);
        stats[idxVisitante].saldoGols += (gV - gM);
        stats[idxMandante].fairPlay += (res.fairPlayMandante || 0);
        stats[idxVisitante].fairPlay += (res.fairPlayVisitante || 0);
        
        if (gM > gV) {
            stats[idxMandante].pontos += 3;
        } else if (gM === gV) {
            stats[idxMandante].pontos += 1;
            stats[idxVisitante].pontos += 1;
        } else {
            stats[idxVisitante].pontos += 3;
        }
    }

    // 3. Ordena os 4 elementos aplicando a hierarquia da FIFA
    stats.sort((selecaoA, selecaoB) => {
        // Critério 1: Pontos gerais
        if (selecaoB.pontos !== selecaoA.pontos) {
            return selecaoB.pontos - selecaoA.pontos;
        }

        // Critério 2: Saldo de gols geral
        if (selecaoB.saldoGols !== selecaoA.saldoGols) {
            return selecaoB.saldoGols - selecaoA.saldoGols;
        }

        // Critério 3: Gols pró geral
        if (selecaoB.golsPro !== selecaoA.golsPro) {
            return selecaoB.golsPro - selecaoA.golsPro;
        }

        // Critérios 4-6: Confronto direto
        let empatadosCount = 0;
        for (let i = 0; i < 4; i++) {
            const s = stats[i];
            if (s.pontos === selecaoA.pontos && s.saldoGols === selecaoA.saldoGols && s.golsPro === selecaoA.golsPro) {
                empatadosCount++;
            }
        }

        if (empatadosCount === 2) {
            const conf = mapaConfrontos[selecaoA.id][selecaoB.id];
            if (conf) {
                const res = resultados[conf.id];
                const ehMandanteA = conf.mandante === selecaoA.id;
                const golsA = ehMandanteA ? res.golsMandante : res.golsVisitante;
                const golsB = ehMandanteA ? res.golsVisitante : res.golsMandante;

                if (golsA !== golsB) {
                    return golsB - golsA;
                }
            }
        } else if (empatadosCount > 2) {
            // Empate triplo ou quádruplo: calcula mini-tabela
            const idsEmpatados = [];
            for (let i = 0; i < 4; i++) {
                const s = stats[i];
                if (s.pontos === selecaoA.pontos && s.saldoGols === selecaoA.saldoGols && s.golsPro === selecaoA.golsPro) {
                    idsEmpatados.push(s.id);
                }
            }
            
            let ptsA = 0, ptsB = 0;
            let sgA = 0, sgB = 0;
            let gpA = 0, gpB = 0;

            for (const idOutro of idsEmpatados) {
                if (idOutro !== selecaoA.id) {
                    const conf = mapaConfrontos[selecaoA.id][idOutro];
                    if (conf) {
                        const res = resultados[conf.id];
                        const ehMandante = conf.mandante === selecaoA.id;
                        const gA = ehMandante ? res.golsMandante : res.golsVisitante;
                        const gO = ehMandante ? res.golsVisitante : res.golsMandante;
                        gpA += gA;
                        sgA += (gA - gO);
                        if (gA > gO) ptsA += 3;
                        else if (gA === gO) ptsA += 1;
                    }
                }
                if (idOutro !== selecaoB.id) {
                    const conf = mapaConfrontos[selecaoB.id][idOutro];
                    if (conf) {
                        const res = resultados[conf.id];
                        const ehMandante = conf.mandante === selecaoB.id;
                        const gB = ehMandante ? res.golsMandante : res.golsVisitante;
                        const gO = ehMandante ? res.golsVisitante : res.golsMandante;
                        gpB += gB;
                        sgB += (gB - gO);
                        if (gB > gO) ptsB += 3;
                        else if (gB === gO) ptsB += 1;
                    }
                }
            }

            if (ptsB !== ptsA) return ptsB - ptsA;
            if (sgB !== sgA) return sgB - sgA;
            if (gpB !== gpA) return gpB - gpA;
        }

        // Critério 7: Fair Play (menor dedução = melhor)
        if (selecaoA.fairPlay !== selecaoB.fairPlay) {
            return selecaoA.fairPlay - selecaoB.fairPlay;
        }

        // Critério 8: Sorteio
        return Math.random() - 0.5;
    });

    return stats;
}

/**
 * Calcula a classificação geral final de todas as 48 seleções participantes da Copa.
 * Segue estritamente as regras oficiais da FIFA com base na fase de eliminação e estatísticas acumuladas.
 *
 * @param {Object} classificacoesGrupos - Mapa de grupoId -> array ordenado de seleções
 * @param {Object} resultadosMataMata - Mapa de idJogo -> resultados do mata-mata
 * @returns {Array} Lista ordenada de todas as 48 seleções de 1º a 48º
 */
export function calcularClassificacaoGeral(classificacoesGrupos, resultadosMataMata) {
    const estatisticasGerais = {};

    // 1. Inicializa com as estatísticas acumuladas da Fase de Grupos
    Object.values(classificacoesGrupos).forEach(grupoClass => {
        grupoClass.forEach(selecao => {
            estatisticasGerais[selecao.id] = {
                id: selecao.id,
                jogos: selecao.jogos,
                vitorias: selecao.vitorias,
                empates: selecao.empates,
                derrotas: selecao.derrotas,
                golsPro: selecao.golsPro,
                golsContra: selecao.golsContra,
                saldoGols: selecao.saldoGols,
                pontos: selecao.pontos,
                fairPlay: selecao.fairPlay,
                faseEliminacao: 'GRUPOS', // Fase de eliminação padrão
            };
        });
    });

    // Se ainda não houve simulações do mata-mata, retorna apenas ordenado por fase de grupos
    if (!resultadosMataMata || Object.keys(resultadosMataMata).length === 0) {
        return Object.values(estatisticasGerais).sort((a, b) => CompararStatsGerais(a, b));
    }

    const perdedoresR32 = new Set();
    const perdedoresOitavas = new Set();
    const perdedoresQuartas = new Set();

    // 2. Processa cada partida do mata-mata para acumular gols e estatísticas
    Object.entries(resultadosMataMata).forEach(([partidaId, res]) => {
        if (!res || !res.vencedor) return;

        const { mandante, visitante, golsMandanteTotal, golsVisitanteTotal, vencedor, perdedor, penaltis } = res;

        const mStats = estatisticasGerais[mandante];
        const vStats = estatisticasGerais[visitante];

        if (!mStats || !vStats) return;

        mStats.jogos++;
        vStats.jogos++;
        mStats.golsPro += res.golsMandanteTotal;
        vStats.golsPro += res.golsVisitanteTotal;
        mStats.golsContra += res.golsVisitanteTotal;
        vStats.golsContra += res.golsMandanteTotal;
        mStats.saldoGols += (res.golsMandanteTotal - res.golsVisitanteTotal);
        vStats.saldoGols += (res.golsVisitanteTotal - res.golsMandanteTotal);
        mStats.fairPlay += (res.fairPlayMandante || 0);
        vStats.fairPlay += (res.fairPlayVisitante || 0);

        if (penaltis) {
            // Em caso de decisão por pênaltis, conta como empate estatístico
            mStats.empates++;
            vStats.empates++;
            mStats.pontos += 1;
            vStats.pontos += 1;
        } else {
            // Vitória no tempo regulamentar ou prorrogação
            const statVenc = estatisticasGerais[vencedor];
            const statPerd = estatisticasGerais[perdedor];
            statVenc.vitorias++;
            statVenc.pontos += 3;
            statPerd.derrotas++;
        }

        // Mapeia em qual fase do mata-mata a seleção caiu
        if (partidaId.startsWith('R32_')) {
            perdedoresR32.add(perdedor);
            estatisticasGerais[perdedor].faseEliminacao = 'R32';
            estatisticasGerais[vencedor].faseEliminacao = 'OITAVAS';
        } else if (partidaId.startsWith('OIT_')) {
            perdedoresOitavas.add(perdedor);
            estatisticasGerais[perdedor].faseEliminacao = 'OITAVAS';
            estatisticasGerais[vencedor].faseEliminacao = 'QUARTAS';
        } else if (partidaId.startsWith('QUA_')) {
            perdedoresQuartas.add(perdedor);
            estatisticasGerais[perdedor].faseEliminacao = 'QUARTAS';
            estatisticasGerais[vencedor].faseEliminacao = 'SEMIFINAL';
        } else if (partidaId === 'TERC_1') {
            estatisticasGerais[perdedor].faseEliminacao = '4_LUGAR';
            estatisticasGerais[vencedor].faseEliminacao = '3_LUGAR';
        } else if (partidaId === 'FIN_1') {
            estatisticasGerais[perdedor].faseEliminacao = 'VICE';
            estatisticasGerais[vencedor].faseEliminacao = 'CAMPEAO';
        }
    });

    const hierarquiaFases = {
        'CAMPEAO': 1,
        'VICE': 2,
        '3_LUGAR': 3,
        '4_LUGAR': 4,
        'QUARTAS': 5,
        'OITAVAS': 6,
        'R32': 7,
        'GRUPOS': 8
    };

    // 3. Ordena os 48 blocos combinando fase de eliminação e desempates
    return Object.values(estatisticasGerais).sort((a, b) => {
        const ordemFaseA = hierarquiaFases[a.faseEliminacao];
        const ordemFaseB = hierarquiaFases[b.faseEliminacao];

        if (ordemFaseA !== ordemFaseB) {
            return ordemFaseA - ordemFaseB;
        }

        return CompararStatsGerais(a, b);
    });
}

function CompararStatsGerais(a, b) {
    if (b.pontos !== a.pontos) {
        return b.pontos - a.pontos;
    }
    if (b.saldoGols !== a.saldoGols) {
        return b.saldoGols - a.saldoGols;
    }
    if (b.golsPro !== a.golsPro) {
        return b.golsPro - a.golsPro;
    }
    return a.fairPlay - b.fairPlay;
}
