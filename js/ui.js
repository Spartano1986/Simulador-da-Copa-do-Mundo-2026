/**
 * Camada de Interface de Usuário — Copa do Mundo FIFA 2026
 *
 * Responsável pela renderização de todos os componentes visuais,
 * manipulação do DOM, e gestão de eventos de interação do usuário.
 *
 * Componentes:
 * - Painel Central de Grupos (12 cards)
 * - Tabelas de Classificação Dinâmicas
 * - Painel de Consolidação de Terceiros Colocados
 * - Painel de Probabilidades (Monte Carlo)
 * - Área de Controle Global
 */

import { SELECOES, GRUPOS, CONFRONTOS } from './dados.js';
import { simularPartida, simularMonteCarloGrupo, simularFairPlayPartida } from './simulacao.js';
import { calcularClassificacaoGrupo, ordenarGrupo, calcularClassificacaoGeral } from './classificacao.js';
import { classificarTerceirosColocados } from './terceiros.js';
import { criarChaveamentoRodada32, simularFaseEliminatoria, simularPartidaMataMata } from './matamata.js';

/** Chave de armazenamento no LocalStorage */
const CHAVE_STORAGE = 'simulador_copa_2026_resultados';
const CHAVE_STORAGE_MATAMATA = 'simulador_copa_2026_matamata';
const CHAVE_STORAGE_CHAVES = 'simulador_copa_2026_chaves';

/** Estado global da aplicação */
const estado = {
    resultados: {},
    classificacoes: {},
    terceirosColocados: [],
    probabilidades: {},
    resultadosMataMata: {},
    chaves: { R32: [], OIT: [], QUA: [], SEM: [], TERC: [], FIN: [] }
};

/** Mapeamento de códigos de 3 letras (FIFA) para códigos de 2 letras (FlagCDN) */
const MAPA_BANDEIRAS = {
    MEX: 'mx', ZAF: 'za', KOR: 'kr', CZE: 'cz', CAN: 'ca', BIH: 'ba', QAT: 'qa', SUI: 'ch',
    BRA: 'br', MAR: 'ma', HAI: 'ht', SCO: 'gb-sct', USA: 'us', PAR: 'py', AUS: 'au', TUR: 'tr',
    GER: 'de', CUR: 'cw', CIV: 'ci', ECU: 'ec', NED: 'nl', JPN: 'jp', SWE: 'se', TUN: 'tn',
    BEL: 'be', EGY: 'eg', IRN: 'ir', NZL: 'nz', ESP: 'es', CPV: 'cv', KSA: 'sa', URU: 'uy',
    FRA: 'fr', SEN: 'sn', IRQ: 'iq', NOR: 'no', ARG: 'ar', ALG: 'dz', AUT: 'at', JOR: 'jo',
    POR: 'pt', COD: 'cd', UZB: 'uz', COL: 'co', ENG: 'gb-eng', CRO: 'hr', GHA: 'gh', PAN: 'pa'
};

/**
 * Gera a tag <img> correspondente à bandeira da seleção a partir da FlagCDN.
 *
 * @param {string} selecaoId - Código da seleção (Ex: BRA, USA)
 * @param {string} nomeSelecao - Nome da seleção para acessibilidade (alt)
 * @returns {string} String HTML contendo a tag img
 */
function obterHTMLBandeira(selecaoId, nomeSelecao) {
    const codigoFlag = MAPA_BANDEIRAS[selecaoId];
    if (!codigoFlag) return '';
    return `<img src="https://flagcdn.com/w40/${codigoFlag}.png" 
                 srcset="https://flagcdn.com/w80/${codigoFlag}.png 2x"
                 width="20" 
                 height="14" 
                 alt="Bandeira do ${nomeSelecao}" 
                 class="selecao-bandeira-img" 
                 loading="lazy">`;
}

/**
 * Obtém os confrontos filtrados de um grupo específico.
 *
 * @param {string} grupoId - Letra do grupo (A-L)
 * @returns {Array} Confrontos daquele grupo
 */
function obterConfrontosDoGrupo(grupoId) {
    return CONFRONTOS.filter((c) => c.grupo === grupoId);
}

/**
 * Renderiza o card completo de um grupo incluindo partidas e tabela.
 *
 * @param {string} grupoId - Letra do grupo
 * @returns {HTMLElement} Elemento do card
 */
function renderizarCardGrupo(grupoId) {
    const idsSelecoes = GRUPOS[grupoId];
    const confrontos = obterConfrontosDoGrupo(grupoId);

    const card = document.createElement('div');
    card.className = 'grupo-card animacao-fade-in';
    card.id = `grupo-${grupoId}`;

    // Título do grupo
    const titulo = document.createElement('h2');
    titulo.className = 'grupo-card__titulo';
    titulo.textContent = `Grupo ${grupoId}`;
    card.appendChild(titulo);

    // Container de partidas agrupadas por rodada
    const partidasContainer = document.createElement('div');
    partidasContainer.className = 'grupo-card__partidas';

    const rodadas = [1, 2, 3];
    for (const rodada of rodadas) {
        const confrontosRodada = confrontos.filter((c) => c.rodada === rodada);

        const rodadaLabel = document.createElement('div');
        rodadaLabel.className = 'partida__rodada-label';
        rodadaLabel.textContent = `${rodada}ª Rodada`;
        partidasContainer.appendChild(rodadaLabel);

        for (const confronto of confrontosRodada) {
            const partidaEl = renderizarPartida(confronto);
            partidasContainer.appendChild(partidaEl);
        }
    }

    card.appendChild(partidasContainer);

    // Tabela de classificação
    const classificacaoContainer = document.createElement('div');
    classificacaoContainer.className = 'classificacao';
    classificacaoContainer.id = `classificacao-${grupoId}`;
    classificacaoContainer.appendChild(renderizarTabelaClassificacao(grupoId));
    card.appendChild(classificacaoContainer);

    // Painel de probabilidades do grupo
    const probabilidadesContainer = document.createElement('div');
    probabilidadesContainer.className = 'probabilidades-grupo';
    probabilidadesContainer.id = `probabilidades-${grupoId}`;
    card.appendChild(probabilidadesContainer);

    return card;
}

/**
 * Renderiza uma linha de partida com inputs de placar e botão simular.
 *
 * @param {Object} confronto - Dados do confronto
 * @returns {HTMLElement} Elemento da partida
 */
function renderizarPartida(confronto) {
    const mandante = SELECOES[confronto.mandante];
    const visitante = SELECOES[confronto.visitante];

    const partida = document.createElement('div');
    partida.className = 'partida';
    partida.id = `partida-${confronto.id}`;

    // Container dos times
    const timesContainer = document.createElement('div');
    timesContainer.className = 'partida__times';

    // Linha do mandante
    const linhaMandante = document.createElement('div');
    linhaMandante.className = 'partida__linha-time partida__linha-time--mandante';

    const infoMandante = document.createElement('div');
    infoMandante.className = 'partida__time-info';
    infoMandante.innerHTML = `
        <span class="partida__bandeira">${obterHTMLBandeira(mandante.id, mandante.nome)}</span>
        <span class="partida__nome" title="${mandante.nome}">${mandante.nome}</span>
    `;

    const inputMandante = document.createElement('input');
    inputMandante.type = 'number';
    inputMandante.className = 'partida__input';
    inputMandante.id = `input-mandante-${confronto.id}`;
    inputMandante.min = '0';
    inputMandante.max = '20';
    inputMandante.placeholder = '-';
    inputMandante.setAttribute('aria-label', `Gols ${mandante.nome}`);

    const resultado = estado.resultados[confronto.id];
    if (resultado != null) {
        inputMandante.value = resultado.golsMandante;
    }

    linhaMandante.appendChild(infoMandante);
    linhaMandante.appendChild(inputMandante);

    // Linha do visitante
    const linhaVisitante = document.createElement('div');
    linhaVisitante.className = 'partida__linha-time partida__linha-time--visitante';

    const infoVisitante = document.createElement('div');
    infoVisitante.className = 'partida__time-info';
    infoVisitante.innerHTML = `
        <span class="partida__bandeira">${obterHTMLBandeira(visitante.id, visitante.nome)}</span>
        <span class="partida__nome" title="${visitante.nome}">${visitante.nome}</span>
    `;

    const inputVisitante = document.createElement('input');
    inputVisitante.type = 'number';
    inputVisitante.className = 'partida__input';
    inputVisitante.id = `input-visitante-${confronto.id}`;
    inputVisitante.min = '0';
    inputVisitante.max = '20';
    inputVisitante.placeholder = '-';
    inputVisitante.setAttribute('aria-label', `Gols ${visitante.nome}`);

    if (resultado != null) {
        inputVisitante.value = resultado.golsVisitante;
    }

    linhaVisitante.appendChild(infoVisitante);
    linhaVisitante.appendChild(inputVisitante);

    timesContainer.appendChild(linhaMandante);
    timesContainer.appendChild(linhaVisitante);
    partida.appendChild(timesContainer);

    // Container do rodapé da partida (Meta)
    const metaContainer = document.createElement('div');
    metaContainer.className = 'partida__meta';

    // Info do jogo (data + estádio)
    const info = document.createElement('div');
    info.className = 'partida__info';
    info.textContent = `${confronto.data} • ${confronto.estadio}`;

    // Botão simular individual
    const botaoSimular = document.createElement('button');
    botaoSimular.className = 'botao botao--simular';
    botaoSimular.textContent = '⚡';
    botaoSimular.title = 'Simular partida';
    botaoSimular.setAttribute('aria-label', `Simular ${mandante.nome} vs ${visitante.nome}`);
    botaoSimular.addEventListener('click', () => {
        simularPartidaIndividual(confronto);
    });

    metaContainer.appendChild(info);
    metaContainer.appendChild(botaoSimular);
    partida.appendChild(metaContainer);

    // Event listeners para inputs manuais
    inputMandante.addEventListener('change', () => {
        registrarResultadoManual(confronto);
    });
    inputVisitante.addEventListener('change', () => {
        registrarResultadoManual(confronto);
    });

    return partida;
}

/**
 * Renderiza a tabela de classificação de um grupo.
 *
 * @param {string} grupoId - Letra do grupo
 * @returns {HTMLElement} Tabela HTML
 */
function renderizarTabelaClassificacao(grupoId) {
    const idsSelecoes = GRUPOS[grupoId];
    const confrontos = obterConfrontosDoGrupo(grupoId);
    const classificacao = calcularClassificacaoGrupo(idsSelecoes, confrontos, estado.resultados);

    // Armazena no estado
    estado.classificacoes[grupoId] = classificacao;

    const tabela = document.createElement('table');
    tabela.className = 'classificacao__tabela';

    // Cabeçalho
    const cabecalho = document.createElement('thead');
    cabecalho.className = 'classificacao__cabecalho';
    cabecalho.innerHTML = `
        <tr>
            <th class="classificacao__celula classificacao__celula--pos">#</th>
            <th class="classificacao__celula classificacao__celula--selecao">Seleção</th>
            <th class="classificacao__celula">P</th>
            <th class="classificacao__celula">J</th>
            <th class="classificacao__celula">V</th>
            <th class="classificacao__celula">E</th>
            <th class="classificacao__celula">D</th>
            <th class="classificacao__celula">GP</th>
            <th class="classificacao__celula">GC</th>
            <th class="classificacao__celula">SG</th>
        </tr>
    `;
    tabela.appendChild(cabecalho);

    // Corpo
    const corpo = document.createElement('tbody');
    const classesLinha = [
        'classificacao__linha--primeiro',
        'classificacao__linha--segundo',
        'classificacao__linha--terceiro',
        'classificacao__linha--quarto',
    ];

    for (let i = 0; i < classificacao.length; i++) {
        const estatistica = classificacao[i];
        const selecao = SELECOES[estatistica.id];
        const linha = document.createElement('tr');
        linha.className = `classificacao__linha ${classesLinha[i] || ''}`;

        let posBadgeClass = '';
        if (i < 2) posBadgeClass = 'pos-badge pos-badge--classificado';
        else if (i === 2) posBadgeClass = 'pos-badge pos-badge--repescagem';
        else posBadgeClass = 'pos-badge pos-badge--eliminado';

        linha.innerHTML = `
            <td class="classificacao__celula classificacao__celula--pos">
                <span class="${posBadgeClass}">${i + 1}</span>
            </td>
            <td class="classificacao__celula classificacao__celula--selecao">
                <span class="partida__bandeira">${obterHTMLBandeira(estatistica.id, selecao.nome)}</span>
                <span class="classificacao__nome-selecao">${selecao.nome}</span>
            </td>
            <td class="classificacao__celula classificacao__celula--destaque">${estatistica.pontos}</td>
            <td class="classificacao__celula">${estatistica.jogos}</td>
            <td class="classificacao__celula">${estatistica.vitorias}</td>
            <td class="classificacao__celula">${estatistica.empates}</td>
            <td class="classificacao__celula">${estatistica.derrotas}</td>
            <td class="classificacao__celula">${estatistica.golsPro}</td>
            <td class="classificacao__celula">${estatistica.golsContra}</td>
            <td class="classificacao__celula">${estatistica.saldoGols > 0 ? '+' : ''}${estatistica.saldoGols}</td>
        `;

        corpo.appendChild(linha);
    }

    tabela.appendChild(corpo);
    return tabela;
}

/**
 * Renderiza o painel consolidado dos terceiros colocados.
 */
function renderizarTerceirosColocados() {
    const container = document.getElementById('terceiros-colocados');
    if (!container) return;

    const gruposComClassificacao = Object.keys(estado.classificacoes).length;
    if (gruposComClassificacao === 0) {
        container.innerHTML = `
            <h2 class="terceiros-painel__titulo">🏆 Repescagem dos 3ºs Colocados</h2>
            <p class="terceiros-painel__vazio">Simule os jogos para ver a classificação dos terceiros colocados</p>
        `;
        return;
    }

    const terceiros = classificarTerceirosColocados(estado.classificacoes);
    estado.terceirosColocados = terceiros;

    let html = `
        <h2 class="terceiros-painel__titulo">🏆 Repescagem dos 3ºs Colocados</h2>
        <p class="terceiros-painel__descricao">Os 8 melhores terceiros colocados avançam para os 32 avos de final</p>
        <table class="terceiros-painel__tabela">
            <thead class="classificacao__cabecalho">
                <tr>
                    <th class="classificacao__celula classificacao__celula--pos">#</th>
                    <th class="classificacao__celula">Grupo</th>
                    <th class="classificacao__celula classificacao__celula--selecao">Seleção</th>
                    <th class="classificacao__celula">P</th>
                    <th class="classificacao__celula">J</th>
                    <th class="classificacao__celula">V</th>
                    <th class="classificacao__celula">E</th>
                    <th class="classificacao__celula">D</th>
                    <th class="classificacao__celula">GP</th>
                    <th class="classificacao__celula">GC</th>
                    <th class="classificacao__celula">SG</th>
                    <th class="classificacao__celula">Status</th>
                </tr>
            </thead>
            <tbody>
    `;

    for (const terceiro of terceiros) {
        const selecao = SELECOES[terceiro.id];
        if (!selecao) continue;

        const classeStatus = terceiro.classificado
            ? 'terceiros__linha--classificado'
            : 'terceiros__linha--eliminado';

        const statusTexto = terceiro.classificado ? '✅ Avança' : '❌ Eliminado';

        const posBadgeClass = terceiro.classificado
            ? 'pos-badge pos-badge--classificado'
            : 'pos-badge pos-badge--eliminado';

        html += `
            <tr class="classificacao__linha ${classeStatus}">
                <td class="classificacao__celula classificacao__celula--pos">
                    <span class="${posBadgeClass}">${terceiro.posicaoGeral}</span>
                </td>
                <td class="classificacao__celula classificacao__celula--grupo font-bold">${terceiro.grupo}</td>
                <td class="classificacao__celula classificacao__celula--selecao">
                    <span class="partida__bandeira">${obterHTMLBandeira(terceiro.id, selecao.nome)}</span>
                    <span class="classificacao__nome-selecao">${selecao.nome}</span>
                </td>
                <td class="classificacao__celula classificacao__celula--destaque">${terceiro.pontos}</td>
                <td class="classificacao__celula">${terceiro.jogos}</td>
                <td class="classificacao__celula">${terceiro.vitorias}</td>
                <td class="classificacao__celula">${terceiro.empates}</td>
                <td class="classificacao__celula">${terceiro.derrotas}</td>
                <td class="classificacao__celula">${terceiro.golsPro}</td>
                <td class="classificacao__celula">${terceiro.golsContra}</td>
                <td class="classificacao__celula">${terceiro.saldoGols > 0 ? '+' : ''}${terceiro.saldoGols}</td>
                <td class="classificacao__celula classificacao__celula--status">${statusTexto}</td>
            </tr>
        `;
    }

    html += '</tbody></table>';
    container.innerHTML = html;
}

/**
 * Simula uma partida individual e atualiza os inputs e classificação.
 *
 * @param {Object} confronto - Dados do confronto
 */
/**
 * Aplica um flash visual tridimensional nos inputs de placar de uma partida.
 *
 * @param {HTMLInputElement} inputMandante - Input do mandante
 * @param {HTMLInputElement} inputVisitante - Input do visitante
 */
function aplicarFlashInput(inputMandante, inputVisitante) {
    if (!inputMandante || !inputVisitante) return;
    inputMandante.classList.remove('animacao-input-flash');
    inputVisitante.classList.remove('animacao-input-flash');
    // Força reflow para reiniciar animação
    void inputMandante.offsetWidth;
    void inputVisitante.offsetWidth;

    inputMandante.classList.add('animacao-input-flash');
    inputVisitante.classList.add('animacao-input-flash');

    setTimeout(() => {
        inputMandante.classList.remove('animacao-input-flash');
        inputVisitante.classList.remove('animacao-input-flash');
    }, 800);
}

function simularPartidaIndividual(confronto) {
    const resultado = simularPartida(confronto.mandante, confronto.visitante);

    // Atualiza inputs
    const inputMandante = document.getElementById(`input-mandante-${confronto.id}`);
    const inputVisitante = document.getElementById(`input-visitante-${confronto.id}`);

    if (inputMandante && inputVisitante) {
        inputMandante.value = resultado.golsMandante;
        inputVisitante.value = resultado.golsVisitante;

        // Animação de destaque
        aplicarFlashInput(inputMandante, inputVisitante);
    }

    // Registra resultado no estado
    estado.resultados[confronto.id] = {
        golsMandante: resultado.golsMandante,
        golsVisitante: resultado.golsVisitante,
        fairPlayMandante: resultado.fairPlayMandante,
        fairPlayVisitante: resultado.fairPlayVisitante,
    };

    atualizarEstadoGlobal(confronto.grupo);
    salvarEstadoLocal();
}

/**
 * Registra um resultado digitado manualmente pelo usuário.
 *
 * @param {Object} confronto - Dados do confronto
 */
function registrarResultadoManual(confronto) {
    const inputMandante = document.getElementById(`input-mandante-${confronto.id}`);
    const inputVisitante = document.getElementById(`input-visitante-${confronto.id}`);

    if (!inputMandante || !inputVisitante) return;

    const golsMandante = parseInt(inputMandante.value, 10);
    const golsVisitante = parseInt(inputVisitante.value, 10);

    if (isNaN(golsMandante) || isNaN(golsVisitante)) {
        // Remove resultado se input estiver vazio
        delete estado.resultados[confronto.id];
    } else {
        const resultadoAnterior = estado.resultados[confronto.id];
        const fpMandante = resultadoAnterior && resultadoAnterior.fairPlayMandante != null
            ? resultadoAnterior.fairPlayMandante
            : simularFairPlayPartida();
        const fpVisitante = resultadoAnterior && resultadoAnterior.fairPlayVisitante != null
            ? resultadoAnterior.fairPlayVisitante
            : simularFairPlayPartida();

        estado.resultados[confronto.id] = {
            golsMandante: Math.max(0, golsMandante),
            golsVisitante: Math.max(0, golsVisitante),
            fairPlayMandante: fpMandante,
            fairPlayVisitante: fpVisitante,
        };
    }

    atualizarEstadoGlobal(confronto.grupo);
    salvarEstadoLocal();
}

/**
 * Atualiza a classificação de um grupo e recalcula a tabela de terceiros.
 *
 * @param {string} grupoId - Letra do grupo que foi alterado
 */
function atualizarEstadoGlobal(grupoId) {
    // Recalcula classificação do grupo alterado
    atualizarTabelaClassificacao(grupoId);

    // Recalcula probabilidades do grupo alterado
    calcularProbabilidadesGrupo(grupoId);

    // Recalcula terceiros colocados
    renderizarTerceirosColocados();
}

/**
 * Atualiza a tabela de classificação visual de um grupo.
 *
 * @param {string} grupoId - Letra do grupo
 */
function atualizarTabelaClassificacao(grupoId) {
    const container = document.getElementById(`classificacao-${grupoId}`);
    if (!container) return;

    container.innerHTML = '';
    container.appendChild(renderizarTabelaClassificacao(grupoId));
}

/**
 * Simula todas as 72 partidas da fase de grupos de uma vez.
 */
export function simularTodasPartidas() {
    for (const confronto of CONFRONTOS) {
        const resultado = simularPartida(confronto.mandante, confronto.visitante);
        estado.resultados[confronto.id] = {
            golsMandante: resultado.golsMandante,
            golsVisitante: resultado.golsVisitante,
            fairPlayMandante: resultado.fairPlayMandante,
            fairPlayVisitante: resultado.fairPlayVisitante,
        };

        // Atualiza inputs
        const inputMandante = document.getElementById(`input-mandante-${confronto.id}`);
        const inputVisitante = document.getElementById(`input-visitante-${confronto.id}`);
        if (inputMandante) inputMandante.value = resultado.golsMandante;
        if (inputVisitante) inputVisitante.value = resultado.golsVisitante;

        // Aplica o flash visual
        aplicarFlashInput(inputMandante, inputVisitante);
    }

    // Calcula todas as classificações dos grupos
    Object.keys(GRUPOS).forEach((grupoId) => {
        estado.classificacoes[grupoId] = calcularClassificacaoGrupo(GRUPOS[grupoId], obterConfrontosDoGrupo(grupoId), estado.resultados);
    });

    // Faz a classificação da repescagem de 3o lugar
    estado.terceirosColocados = classificarTerceirosColocados(estado.classificacoes);
    const terceirosClassificados = estado.terceirosColocados.filter(t => t.classificado);

    // Reseta e simula o mata-mata em cascata
    estado.resultadosMataMata = {};

    // 1. Rodada de 32
    estado.chaves.R32 = criarChaveamentoRodada32(estado.classificacoes, terceirosClassificados);
    // 2. Oitavas
    estado.chaves.OIT = simularFaseEliminatoria(estado.chaves.R32, estado.resultadosMataMata, 'OIT');
    // 3. Quartas
    estado.chaves.QUA = simularFaseEliminatoria(estado.chaves.OIT, estado.resultadosMataMata, 'QUA');
    // 4. Semifinais
    estado.chaves.SEM = simularFaseEliminatoria(estado.chaves.QUA, estado.resultadosMataMata, 'SEM');
    // 5. Final & 3o Lugar
    const { final, disputa3o } = simularFaseEliminatoria(estado.chaves.SEM, estado.resultadosMataMata, 'FIN');
    estado.chaves.FIN = final;
    estado.chaves.TERC = disputa3o;

    // Simula a disputa de 3o Lugar e a Final
    simularFaseEliminatoria(estado.chaves.TERC, estado.resultadosMataMata, 'FIM');
    simularFaseEliminatoria(estado.chaves.FIN, estado.resultadosMataMata, 'FIM');

    // Recalcula tabelas visuais e probabilidades assincronamente
    Object.keys(GRUPOS).forEach((grupoId, index) => {
        atualizarTabelaClassificacao(grupoId);
        setTimeout(() => {
            calcularProbabilidadesGrupo(grupoId);
        }, index * 25);
    });

    renderizarTerceirosColocados();
    atualizarMataMataUI();
    atualizarClassificacaoGeralUI();

    salvarEstadoLocal();
}

export function resetarTudo() {
    estado.resultados = {};
    estado.classificacoes = {};
    estado.terceirosColocados = [];
    estado.probabilidades = {};
    estado.resultadosMataMata = {};
    estado.chaves = { R32: [], OIT: [], QUA: [], SEM: [], TERC: [], FIN: [] };

    // Limpa inputs
    for (const confronto of CONFRONTOS) {
        const inputMandante = document.getElementById(`input-mandante-${confronto.id}`);
        const inputVisitante = document.getElementById(`input-visitante-${confronto.id}`);
        if (inputMandante) inputMandante.value = '';
        if (inputVisitante) inputVisitante.value = '';
    }

    // Recalcula classificações e probabilidades (zerando resultados)
    Object.keys(GRUPOS).forEach((grupoId, index) => {
        atualizarTabelaClassificacao(grupoId);
        setTimeout(() => {
            calcularProbabilidadesGrupo(grupoId);
        }, index * 25);
    });

    renderizarTerceirosColocados();
    atualizarMataMataUI();
    atualizarClassificacaoGeralUI();
    limparEstadoLocal();
}

function salvarEstadoLocal() {
    try {
        localStorage.setItem(CHAVE_STORAGE, JSON.stringify(estado.resultados));
        localStorage.setItem(CHAVE_STORAGE_MATAMATA, JSON.stringify(estado.resultadosMataMata));
        localStorage.setItem(CHAVE_STORAGE_CHAVES, JSON.stringify(estado.chaves));
    } catch (erro) {
        console.warn('Não foi possível salvar no LocalStorage:', erro.message);
    }
}

export function carregarEstadoLocal() {
    try {
        const dadosGrupos = localStorage.getItem(CHAVE_STORAGE);
        const dadosMataMata = localStorage.getItem(CHAVE_STORAGE_MATAMATA);
        const dadosChaves = localStorage.getItem(CHAVE_STORAGE_CHAVES);

        if (dadosGrupos) {
            estado.resultados = JSON.parse(dadosGrupos);
        }
        if (dadosMataMata) {
            estado.resultadosMataMata = JSON.parse(dadosMataMata);
        }
        if (dadosChaves) {
            estado.chaves = JSON.parse(dadosChaves);
        }

        return !!dadosGrupos;
    } catch (erro) {
        console.warn('Não foi possível carregar do LocalStorage:', erro.message);
    }
    return false;
}

function limparEstadoLocal() {
    try {
        localStorage.removeItem(CHAVE_STORAGE);
        localStorage.removeItem(CHAVE_STORAGE_MATAMATA);
        localStorage.removeItem(CHAVE_STORAGE_CHAVES);
    } catch (erro) {
        console.warn('Não foi possível limpar o LocalStorage:', erro.message);
    }
}

/**
 * Executa Monte Carlo para um grupo específico e exibe probabilidades.
 *
 * @param {string} grupoId - Letra do grupo
 */
export function calcularProbabilidadesGrupo(grupoId) {
    const idsSelecoes = GRUPOS[grupoId];
    const confrontos = obterConfrontosDoGrupo(grupoId);

    const t0 = performance.now();
    const probabilidades = simularMonteCarloGrupo(
        idsSelecoes,
        confrontos,
        ordenarGrupo,
        10_000
    );
    const t1 = performance.now();
    console.log(`⚽ [Grupo ${grupoId}] 10.000 iterações de Monte Carlo calculadas em ${(t1 - t0).toFixed(1)}ms`);

    estado.probabilidades[grupoId] = probabilidades;
    renderizarProbabilidadesGrupo(grupoId, probabilidades);
}

/**
 * Renderiza barras de probabilidade de classificação para um grupo.
 *
 * @param {string} grupoId - Letra do grupo
 * @param {Object} probabilidades - Mapa de id → percentuais
 */
function renderizarProbabilidadesGrupo(grupoId, probabilidades) {
    const container = document.getElementById(`probabilidades-${grupoId}`);
    if (!container) return;

    let html = '<h3 class="probabilidades__titulo">📊 Probabilidades</h3>';

    for (const id of GRUPOS[grupoId]) {
        const selecao = SELECOES[id];
        const prob = probabilidades[id];
        if (!prob) continue;

        const percentualClassificacao = (
            parseFloat(prob.primeiro) + parseFloat(prob.segundo)
        ).toFixed(1);

        html += `
            <div class="probabilidade-item">
                <div class="probabilidade-item__selecao">
                    <span class="partida__bandeira">${obterHTMLBandeira(id, selecao.nome)}</span>
                    <span>${selecao.nome}</span>
                </div>
                <div class="probabilidade-barra">
                    <div class="probabilidade-barra__preenchimento probabilidade-barra__preenchimento--primeiro"
                         style="width: ${prob.primeiro}%">
                    </div>
                    <div class="probabilidade-barra__preenchimento probabilidade-barra__preenchimento--segundo"
                         style="width: ${prob.segundo}%">
                    </div>
                    <div class="probabilidade-barra__preenchimento probabilidade-barra__preenchimento--terceiro"
                         style="width: ${prob.terceiro}%">
                    </div>
                </div>
                <div class="probabilidade-item__valores">
                    <span class="texto-classificado">${percentualClassificacao}%</span>
                </div>
            </div>
        `;
    }

    html += `
        <div class="probabilidades__legenda">
            <span class="legenda-item legenda-item--primeiro">1º</span>
            <span class="legenda-item legenda-item--segundo">2º</span>
            <span class="legenda-item legenda-item--terceiro">3º</span>
        </div>
    `;

    container.innerHTML = html;
}

/**
 * Configura os ouvintes de evento para a barra de navegação por abas.
 */
export function configurarAbas() {
    const botoes = document.querySelectorAll('.aba-botao');
    const conteudos = document.querySelectorAll('.aba-conteudo');

    botoes.forEach(botao => {
        botao.addEventListener('click', () => {
            const tabTarget = botao.getAttribute('data-tab');

            botoes.forEach(b => b.classList.remove('active'));
            conteudos.forEach(c => c.classList.remove('active'));

            botao.classList.add('active');
            const targetContainer = document.getElementById(tabTarget);
            if (targetContainer) {
                targetContainer.classList.add('active');
            }

            // Atualiza dados dinâmicos ao alternar abas
            if (tabTarget === 'tab-matamata') {
                atualizarMataMataUI();
            } else if (tabTarget === 'tab-classificacao') {
                atualizarClassificacaoGeralUI();
            }
        });
    });
}

/**
 * Renderiza um card de jogo do mata-mata (fase eliminatória).
 *
 * @param {Object} confronto - Dados básicos do confronto
 * @returns {HTMLElement} Card renderizado
 */
function renderizarJogoMataMata(confronto) {
    const mandante = SELECOES[confronto.mandante];
    const visitante = SELECOES[confronto.visitante];
    const resultado = estado.resultadosMataMata[confronto.id];

    const card = document.createElement('div');
    card.className = 'jogo-eliminatorio-card animacao-fade-in';

    let htmlTimes = '';
    let detalheHtml = '';

    if (mandante && visitante) {
        const venceuMandante = resultado ? resultado.vencedor === mandante.id : false;
        const venceuVisitante = resultado ? resultado.vencedor === visitante.id : false;

        const classeMandante = venceuMandante ? 'jogo-eliminatorio-card__time jogo-eliminatorio-card__time--vencedor' : 'jogo-eliminatorio-card__time';
        const classeVisitante = venceuVisitante ? 'jogo-eliminatorio-card__time jogo-eliminatorio-card__time--vencedor' : 'jogo-eliminatorio-card__time';

        const golsMandante = resultado ? resultado.golsMandanteTotal : '-';
        const golsVisitante = resultado ? resultado.golsVisitanteTotal : '-';

        let penMandante = '';
        let penVisitante = '';
        if (resultado && resultado.penaltis) {
            penMandante = `<span class="jogo-eliminatorio-card__penaltis">(${resultado.penaltisMandante})</span>`;
            penVisitante = `<span class="jogo-eliminatorio-card__penaltis">(${resultado.penaltisVisitante})</span>`;
        }

        htmlTimes = `
            <div class="${classeMandante}">
                <div class="jogo-eliminatorio-card__time-info">
                    <span class="partida__bandeira">${obterHTMLBandeira(mandante.id, mandante.nome)}</span>
                    <span class="jogo-eliminatorio-card__nome" title="${mandante.nome}">${mandante.nome}</span>
                </div>
                <div class="jogo-eliminatorio-card__placar-container">
                    ${penMandante}
                    <span class="jogo-eliminatorio-card__gols">${golsMandante}</span>
                </div>
            </div>
            <div class="${classeVisitante}">
                <div class="jogo-eliminatorio-card__time-info">
                    <span class="partida__bandeira">${obterHTMLBandeira(visitante.id, visitante.nome)}</span>
                    <span class="jogo-eliminatorio-card__nome" title="${visitante.nome}">${visitante.nome}</span>
                </div>
                <div class="jogo-eliminatorio-card__placar-container">
                    ${penVisitante}
                    <span class="jogo-eliminatorio-card__gols">${golsVisitante}</span>
                </div>
            </div>
        `;

        if (resultado) {
            if (resultado.penaltis) {
                detalheHtml = `<div class="jogo-eliminatorio-card__detalhes jogo-eliminatorio-card__detalhes--penaltis">Pênaltis</div>`;
            } else if (resultado.prorrogacao) {
                detalheHtml = `<div class="jogo-eliminatorio-card__detalhes jogo-eliminatorio-card__detalhes--prorrogacao">Prorrogação</div>`;
            }
        }
    } else {
        htmlTimes = `
            <div class="jogo-eliminatorio-card__time">
                <div class="jogo-eliminatorio-card__time-info">
                    <span class="partida__bandeira">❓</span>
                    <span class="jogo-eliminatorio-card__nome opacity-50">A definir</span>
                </div>
                <span class="jogo-eliminatorio-card__gols opacity-50">-</span>
            </div>
            <div class="jogo-eliminatorio-card__time">
                <div class="jogo-eliminatorio-card__time-info">
                    <span class="partida__bandeira">❓</span>
                    <span class="jogo-eliminatorio-card__nome opacity-50">A definir</span>
                </div>
                <span class="jogo-eliminatorio-card__gols opacity-50">-</span>
            </div>
        `;
    }

    let numJogo = confronto.id.split('_')[1];
    let faseNome = '';
    switch (confronto.fase) {
        case 'R32': faseNome = `Jogo R32 #${numJogo}`; break;
        case 'OIT': faseNome = `Oitavas #${numJogo}`; break;
        case 'QUA': faseNome = `Quartas #${numJogo}`; break;
        case 'SEM': faseNome = `Semifinal #${numJogo}`; break;
        case 'TERC': faseNome = `Disputa 3º Lugar`; break;
        case 'FIN': faseNome = `Final`; break;
    }

    card.innerHTML = `
        <div class="jogo-eliminatorio-card__fase">${faseNome}</div>
        <div class="jogo-eliminatorio-card__times">
            ${htmlTimes}
        </div>
        ${detalheHtml}
    `;

    return card;
}

/**
 * Atualiza visualmente o chaveamento do mata-mata no DOM.
 */
export function atualizarMataMataUI() {
    const container = document.getElementById('matamata-container');
    if (!container) return;

    container.innerHTML = '';

    if (!estado.chaves || !estado.chaves.R32 || estado.chaves.R32.length === 0) {
        container.innerHTML = `
            <div class="painel-vazio">
                <div class="painel-vazio__icone">🏆</div>
                <h3 class="painel-vazio__titulo">Chaveamento do Mata-Mata</h3>
                <p class="painel-vazio__descricao">
                    Simule todas as partidas da Fase de Grupos para gerar automaticamente os confrontos do mata-mata.
                </p>
            </div>
        `;
        return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'matamata-chaves-container';

    const fases = [
        { chave: 'R32', nome: 'Rodada de 32' },
        { chave: 'OIT', nome: 'Oitavas de Final' },
        { chave: 'QUA', nome: 'Quartas de Final' },
        { chave: 'SEM', nome: 'Semifinais' },
        { chave: 'FINAIS', nome: 'Finais' }
    ];

    fases.forEach(fase => {
        const coluna = document.createElement('div');
        coluna.className = 'matamata-coluna';

        const titulo = document.createElement('h3');
        titulo.className = 'matamata-coluna__titulo';
        titulo.textContent = fase.nome;
        coluna.appendChild(titulo);

        if (fase.chave === 'FINAIS') {
            const jogo3o = estado.chaves.TERC ? estado.chaves.TERC[0] : null;
            const jogoFin = estado.chaves.FIN ? estado.chaves.FIN[0] : null;

            if (jogo3o) {
                coluna.appendChild(renderizarJogoMataMata(jogo3o));
            }
            if (jogoFin) {
                coluna.appendChild(renderizarJogoMataMata(jogoFin));
            }
        } else {
            const confrontos = estado.chaves[fase.chave] || [];
            confrontos.forEach(conf => {
                coluna.appendChild(renderizarJogoMataMata(conf));
            });
        }

        wrapper.appendChild(coluna);
    });

    container.appendChild(wrapper);
}

/**
 * Atualiza visualmente o pódio 3D e a tabela de classificação geral no DOM.
 */
export function atualizarClassificacaoGeralUI() {
    const podioContainer = document.getElementById('podio-container');
    const geralContainer = document.getElementById('geral-container');

    if (!podioContainer || !geralContainer) return;

    podioContainer.innerHTML = '';
    geralContainer.innerHTML = '';

    const finalJogo = estado.resultadosMataMata['FIN_1'];
    const tercJogo = estado.resultadosMataMata['TERC_1'];

    if (!finalJogo || !finalJogo.vencedor) {
        podioContainer.innerHTML = `
            <div class="painel-vazio">
                <div class="painel-vazio__icone">🥇</div>
                <h3 class="painel-vazio__titulo">Pódio da Copa</h3>
                <p class="painel-vazio__descricao">
                    Simule todo o torneio para conhecer o Campeão, Vice e o 3º colocado no pódio 3D.
                </p>
            </div>
        `;

        const classGeralProvisoria = calcularClassificacaoGeral(estado.classificacoes, estado.resultadosMataMata);
        gerarTabelaClassificacaoGeral(geralContainer, classGeralProvisoria);
        return;
    }

    const idCampeao = finalJogo.vencedor;
    const idVice = finalJogo.perdedor;
    const idTerceiro = tercJogo ? tercJogo.vencedor : null;

    const campeao = SELECOES[idCampeao];
    const vice = SELECOES[idVice];
    const terceiro = idTerceiro ? SELECOES[idTerceiro] : null;

    const podioHtml = `
        <h2 class="geral-painel__titulo" style="border:none; margin-bottom:0;">🏆 Grande Final e Pódio</h2>
        <div class="podio-container">
            <!-- 2º Lugar -->
            <div class="podio-pedestal-wrapper podio-pedestal-wrapper--segundo">
                <div class="podio-selecao">
                    <div class="podio-medala-badge">🥈</div>
                    <div class="podio-bandeira">${obterHTMLBandeira(vice.id, vice.nome)}</div>
                    <div class="podio-nome">${vice.nome}</div>
                </div>
                <div class="podio-pedestal">
                    <span class="podio-posicao">2º</span>
                </div>
            </div>
            
            <!-- 1º Lugar -->
            <div class="podio-pedestal-wrapper podio-pedestal-wrapper--primeiro">
                <div class="podio-selecao">
                    <div class="podio-medala-badge">👑</div>
                    <div class="podio-bandeira">${obterHTMLBandeira(campeao.id, campeao.nome)}</div>
                    <div class="podio-nome" style="color: var(--cor-accent); font-weight: 800;">${campeao.nome}</div>
                </div>
                <div class="podio-pedestal">
                    <span class="podio-posicao">1º</span>
                </div>
            </div>
            
            <!-- 3º Lugar -->
            ${terceiro ? `
            <div class="podio-pedestal-wrapper podio-pedestal-wrapper--terceiro">
                <div class="podio-selecao">
                    <div class="podio-medala-badge">🥉</div>
                    <div class="podio-bandeira">${obterHTMLBandeira(terceiro.id, terceiro.nome)}</div>
                    <div class="podio-nome">${terceiro.nome}</div>
                </div>
                <div class="podio-pedestal">
                    <span class="podio-posicao">3º</span>
                </div>
            </div>
            ` : ''}
        </div>
    `;
    podioContainer.innerHTML = podioHtml;

    const classGeral = calcularClassificacaoGeral(estado.classificacoes, estado.resultadosMataMata);
    gerarTabelaClassificacaoGeral(geralContainer, classGeral);
}

/**
 * Cria a tabela HTML com a classificação geral de 1 a 48.
 *
 * @param {HTMLElement} container - Div container
 * @param {Array} listaEquipes - Array ordenado de estatísticas das seleções
 */
function gerarTabelaClassificacaoGeral(container, listaEquipes) {
    let html = `
        <h2 class="geral-painel__titulo">🥇 Classificação Geral da Copa (1º ao 48º)</h2>
        <div class="geral-tabela-container">
            <table class="classificacao__tabela">
                <thead class="classificacao__cabecalho">
                    <tr>
                        <th class="classificacao__celula classificacao__celula--pos">#</th>
                        <th class="classificacao__celula classificacao__celula--selecao">Seleção</th>
                        <th class="classificacao__celula">Fase Eliminada</th>
                        <th class="classificacao__celula">P</th>
                        <th class="classificacao__celula">J</th>
                        <th class="classificacao__celula">V</th>
                        <th class="classificacao__celula">E</th>
                        <th class="classificacao__celula">D</th>
                        <th class="classificacao__celula">GP</th>
                        <th class="classificacao__celula">GC</th>
                        <th class="classificacao__celula">SG</th>
                    </tr>
                </thead>
                <tbody>
    `;

    listaEquipes.forEach((equipe, index) => {
        const selecao = SELECOES[equipe.id];
        if (!selecao) return;

        let classeLinha = '';
        if (equipe.faseEliminacao === 'CAMPEAO') classeLinha = 'classificacao__linha--geral-campeao';
        else if (equipe.faseEliminacao === 'VICE') classeLinha = 'classificacao__linha--geral-vice';
        else if (equipe.faseEliminacao === '3_LUGAR') classeLinha = 'classificacao__linha--geral-terceiro';

        let tagFaseClass = '';
        let tagFaseNome = '';
        switch (equipe.faseEliminacao) {
            case 'CAMPEAO': tagFaseClass = 'classificacao__fase-tag--campeao'; tagFaseNome = 'Campeão'; break;
            case 'VICE': tagFaseClass = 'classificacao__fase-tag--vice'; tagFaseNome = 'Vice-campeão'; break;
            case '3_LUGAR': tagFaseClass = 'classificacao__fase-tag--3_lugar'; tagFaseNome = '3º Lugar'; break;
            case '4_LUGAR': tagFaseClass = 'classificacao__fase-tag--4_lugar'; tagFaseNome = '4º Lugar'; break;
            case 'QUARTAS': tagFaseClass = 'classificacao__fase-tag--quartas'; tagFaseNome = 'Quartas de Final'; break;
            case 'OITAVAS': tagFaseClass = 'classificacao__fase-tag--oitavas'; tagFaseNome = 'Oitavas de Final'; break;
            case 'R32': tagFaseClass = 'classificacao__fase-tag--r32'; tagFaseNome = 'Rodada de 32'; break;
            case 'GRUPOS': tagFaseClass = 'classificacao__fase-tag--grupos'; tagFaseNome = 'Fase de Grupos'; break;
        }

        const posBadgeClass = (index === 0) 
            ? 'pos-badge pos-badge--classificado' 
            : ((index === 1) ? 'pos-badge pos-badge--repescagem' : 'pos-badge pos-badge--eliminado');

        html += `
            <tr class="classificacao__linha ${classeLinha}">
                <td class="classificacao__celula classificacao__celula--pos">
                    <span class="${posBadgeClass}">${index + 1}</span>
                </td>
                <td class="classificacao__celula classificacao__celula--selecao">
                    <span class="partida__bandeira">${obterHTMLBandeira(equipe.id, selecao.nome)}</span>
                    <span class="classificacao__nome-selecao">${selecao.nome}</span>
                </td>
                <td class="classificacao__celula">
                    <span class="classificacao__fase-tag ${tagFaseClass}">${tagFaseNome}</span>
                </td>
                <td class="classificacao__celula classificacao__celula--destaque">${equipe.pontos}</td>
                <td class="classificacao__celula">${equipe.jogos}</td>
                <td class="classificacao__celula">${equipe.vitorias}</td>
                <td class="classificacao__celula">${equipe.empates}</td>
                <td class="classificacao__celula">${equipe.derrotas}</td>
                <td class="classificacao__celula">${equipe.golsPro}</td>
                <td class="classificacao__celula">${equipe.golsContra}</td>
                <td class="classificacao__celula">${equipe.saldoGols > 0 ? '+' : ''}${equipe.saldoGols}</td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
        </div>
    `;

    container.innerHTML = html;
}

/**
 * Inicializa toda a interface do simulador.
 */
export function inicializarInterface() {
    const gruposGrid = document.getElementById('grupos-grid');
    if (!gruposGrid) {
        console.error('Elemento #grupos-grid não encontrado');
        return;
    }

    // Carrega estado salvo
    const estadoCarregado = carregarEstadoLocal();

    // Renderiza os 12 grupos
    for (const grupoId of Object.keys(GRUPOS)) {
        const card = renderizarCardGrupo(grupoId);
        gruposGrid.appendChild(card);
    }

    // Se havia estado salvo, restaura os resultados nos inputs
    if (estadoCarregado) {
        for (const [confrontoId, resultado] of Object.entries(estado.resultados)) {
            const inputMandante = document.getElementById(`input-mandante-${confrontoId}`);
            const inputVisitante = document.getElementById(`input-visitante-${confrontoId}`);
            if (inputMandante && resultado.golsMandante != null) {
                inputMandante.value = resultado.golsMandante;
            }
            if (inputVisitante && resultado.golsVisitante != null) {
                inputVisitante.value = resultado.golsVisitante;
            }
        }

        // Recalcula classificações
        for (const grupoId of Object.keys(GRUPOS)) {
            atualizarTabelaClassificacao(grupoId);
        }

        renderizarTerceirosColocados();
        atualizarMataMataUI();
        atualizarClassificacaoGeralUI();
    }

    // Configura navegação por abas
    configurarAbas();

    // Calcula probabilidades iniciais para cada grupo de forma assíncrona
    Object.keys(GRUPOS).forEach((grupoId, index) => {
        setTimeout(() => {
            calcularProbabilidadesGrupo(grupoId);
        }, index * 25);
    });
}
