/**
 * Módulo de Inicialização — Copa do Mundo FIFA 2026
 *
 * Ponto de entrada da aplicação. Orquestra a inicialização dos módulos
 * de UI, conecta event listeners globais, e gerencia o ciclo de vida
 * da aplicação.
 */

import { inicializarInterface, simularTodasPartidas, resetarTudo } from './ui.js';

/**
 * Inicializa a aplicação quando o DOM estiver pronto.
 */
function inicializar() {
    // Renderiza toda a interface
    inicializarInterface();

    // Conecta botões globais
    conectarControlesGlobais();

    console.log('⚽ Simulador Copa do Mundo FIFA 2026 inicializado com sucesso!');
}

/**
 * Conecta os event listeners dos controles globais.
 */
function conectarControlesGlobais() {
    const botaoSimularTudo = document.getElementById('botao-simular-tudo');
    const botaoResetarTudo = document.getElementById('botao-resetar-tudo');

    if (botaoSimularTudo) {
        botaoSimularTudo.addEventListener('click', () => {
            botaoSimularTudo.disabled = true;
            botaoSimularTudo.textContent = '⏳ Simulando...';

            // Usa requestAnimationFrame para permitir atualização visual
            requestAnimationFrame(() => {
                simularTodasPartidas();
                botaoSimularTudo.disabled = false;
                botaoSimularTudo.textContent = '⚡ Simular Tudo';
            });
        });
    }

    if (botaoResetarTudo) {
        botaoResetarTudo.addEventListener('click', () => {
            const confirmacao = confirm(
                'Tem certeza que deseja resetar todos os resultados? Esta ação não pode ser desfeita.'
            );
            if (confirmacao) {
                resetarTudo();
            }
        });
    }
}

// Inicializa quando o DOM estiver pronto
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
} else {
    inicializar();
}
