/**
 * Lógica do Mata-Mata — Copa do Mundo FIFA 2026
 *
 * Gerencia a simulação das fases eliminatórias: Rodada de 32, Oitavas,
 * Quartas, Semifinal, Disputa de 3º Lugar e Final, com suporte a
 * prorrogação e cobrança de pênaltis.
 */

import { simularPartida, calcularGolsEsperados, gerarResultadoPoisson } from './simulacao.js';
import { SELECOES } from './dados.js';

/**
 * Simula uma partida eliminatória com tempo regulamentar, prorrogação e pênaltis.
 *
 * @param {string} idMandante - ID da seleção mandante
 * @param {string} idVisitante - ID da seleção visitante
 * @returns {Object} Dados completos do resultado
 */
export function simularPartidaMataMata(idMandante, idVisitante) {
    const selecaoMandante = SELECOES[idMandante];
    const selecaoVisitante = SELECOES[idVisitante];

    if (!selecaoMandante || !selecaoVisitante) {
        throw new Error(`Seleção não encontrada: ${idMandante} ou ${idVisitante}`);
    }

    // 1. Simulação do Tempo Normal
    const resultadoNormal = simularPartida(idMandante, idVisitante);
    let golsMandante = resultadoNormal.golsMandante;
    let golsVisitante = resultadoNormal.golsVisitante;

    let prorrogacao = false;
    let golsMandantePro = 0;
    let golsVisitantePro = 0;

    let penaltis = false;
    let penaltisMandante = 0;
    let penaltisVisitante = 0;

    // Se houver empate, vamos para a Prorrogação
    if (golsMandante === golsVisitante) {
        prorrogacao = true;
        const { lambdaMandante, lambdaVisitante } = calcularGolsEsperados(selecaoMandante, selecaoVisitante);
        
        // Gols gerados para a prorrogação (1/3 do tempo normal)
        golsMandantePro = gerarResultadoPoisson(lambdaMandante / 3);
        golsVisitantePro = gerarResultadoPoisson(lambdaVisitante / 3);

        golsMandante += golsMandantePro;
        golsVisitante += golsVisitantePro;

        // Se continuar empatado na prorrogação, vamos para os Pênaltis
        if (golsMandante === golsVisitante) {
            penaltis = true;
            
            // Série inicial de 5 cobranças alternadas
            for (let i = 0; i < 5; i++) {
                if (Math.random() < 0.75) penaltisMandante++;
                if (Math.random() < 0.75) penaltisVisitante++;
            }

            // Morte súbita se persistir o empate
            while (penaltisMandante === penaltisVisitante) {
                if (Math.random() < 0.75) penaltisMandante++;
                if (Math.random() < 0.75) penaltisVisitante++;
            }
        }
    }

    const vencedor = golsMandante > golsVisitante 
        ? idMandante 
        : (golsMandante < golsVisitante 
            ? idVisitante 
            : (penaltisMandante > penaltisVisitante ? idMandante : idVisitante));

    const perdedor = vencedor === idMandante ? idVisitante : idMandante;

    return {
        mandante: idMandante,
        visitante: idVisitante,
        golsMandanteNormal: resultadoNormal.golsMandante,
        golsVisitanteNormal: resultadoNormal.golsVisitante,
        golsMandantePro,
        golsVisitantePro,
        golsMandanteTotal: golsMandante,
        golsVisitanteTotal: golsVisitante,
        prorrogacao,
        penaltis,
        penaltisMandante,
        penaltisVisitante,
        vencedor,
        perdedor,
        fairPlayMandante: resultadoNormal.fairPlayMandante,
        fairPlayVisitante: resultadoNormal.fairPlayVisitante
    };
}

/**
 * Organiza o chaveamento da Rodada de 32 a partir dos classificados da fase de grupos.
 *
 * Cruzamentos:
 * - 1A a 1H enfrentam os 8 melhores terceiros (da pior equipe qualificada à melhor).
 * - 1I a 1L enfrentam os segundos colocados dos grupos A a D.
 * - Segundos colocados dos grupos E a L se enfrentam.
 *
 * @param {Object} classificacoesGrupos - Mapa de grupoId -> array ordenado de seleções
 * @param {Array} melhoresTerceiros - Array ordenado dos melhores terceiros colocados
 * @returns {Array} Array de confrontos definidos para a Rodada de 32
 */
export function criarChaveamentoRodada32(classificacoesGrupos, melhoresTerceiros) {
    const confrontos = [];

    // 8 Melhores terceiros ordenados de 1º a 8º
    // Pareamos invertido: 1A contra o 8º melhor terceiro, 1B contra o 7º, etc.
    const terceirosIds = melhoresTerceiros.map(t => t.id);

    // Jogos 1 a 8: Primeiros de A-H vs 8 Melhores Terceiros
    const gruposPrimeiros = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    gruposPrimeiros.forEach((grupoId, index) => {
        const mandante = classificacoesGrupos[grupoId][0].id;
        const visitante = terceirosIds[7 - index]; // Invertido
        confrontos.push({
            id: `R32_${index + 1}`,
            fase: 'R32',
            mandante,
            visitante
        });
    });

    // Jogos 9 a 12: Primeiros de I-L vs Segundos de A-D
    const gruposRestantes = ['I', 'J', 'K', 'L'];
    const segundosAD = ['A', 'B', 'C', 'D'];
    gruposRestantes.forEach((grupoId, index) => {
        const mandante = classificacoesGrupos[grupoId][0].id;
        const visitante = classificacoesGrupos[segundosAD[index]][1].id;
        confrontos.push({
            id: `R32_${index + 9}`,
            fase: 'R32',
            mandante,
            visitante
        });
    });

    // Jogos 13 a 16: Segundos de E-L se enfrentando
    const segundosRestantes = [
        { m: 'E', v: 'G' }, // 2E vs 2G
        { m: 'F', v: 'H' }, // 2F vs 2H
        { m: 'I', v: 'K' }, // 2I vs 2K
        { m: 'J', v: 'L' }  // 2J vs 2L
    ];
    segundosRestantes.forEach((par, index) => {
        const mandante = classificacoesGrupos[par.m][1].id;
        const visitante = classificacoesGrupos[par.v][1].id;
        confrontos.push({
            id: `R32_${index + 13}`,
            fase: 'R32',
            mandante,
            visitante
        });
    });

    return confrontos;
}

/**
 * Simula uma rodada completa de mata-mata e gera o chaveamento para a rodada seguinte.
 *
 * @param {Array} confrontosFase - Confrontos da fase corrente
 * @param {Object} resultadosAcumulados - Objeto onde os resultados são salvos
 * @param {string} proximaFasePrefixo - Prefixo para a próxima fase (ex: OIT, QUA, SEM, FIN)
 * @returns {Array} Confrontos gerados para a próxima fase
 */
export function simularFaseEliminatoria(confrontosFase, resultadosAcumulados, proximaFasePrefixo) {
    const vencedores = [];
    const perdedores = [];

    // Simula cada jogo da fase eliminatória corrente
    for (const conf of confrontosFase) {
        const res = simularPartidaMataMata(conf.mandante, conf.visitante);
        resultadosAcumulados[conf.id] = res;
        vencedores.push(res.vencedor);
        perdedores.push(res.perdedor);
    }

    // Se formos para a Final, gera também a disputa de 3º lugar
    if (proximaFasePrefixo === 'FIN') {
        const disputa3o = [
            {
                id: 'TERC_1',
                fase: 'TERC',
                mandante: perdedores[0],
                visitante: perdedores[1]
            }
        ];
        const final = [
            {
                id: 'FIN_1',
                fase: 'FIN',
                mandante: vencedores[0],
                visitante: vencedores[1]
            }
        ];
        return { final, disputa3o };
    }

    // Se acabamos de simular a Final ou Disputa de 3º, não há próxima fase
    if (proximaFasePrefixo === 'FIM') {
        return null;
    }

    // Gera os confrontos da próxima rodada emparelhando os vencedores sequencialmente
    const proximosConfrontos = [];
    const numConfrontosProximos = vencedores.length / 2;

    for (let i = 0; i < numConfrontosProximos; i++) {
        proximosConfrontos.push({
            id: `${proximaFasePrefixo}_${i + 1}`,
            fase: proximaFasePrefixo,
            mandante: vencedores[i * 2],
            visitante: vencedores[i * 2 + 1]
        });
    }

    return proximosConfrontos;
}
