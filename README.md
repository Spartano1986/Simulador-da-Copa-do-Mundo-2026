# ⚽ Simulador da Copa do Mundo FIFA 2026

Um simulador interativo, responsivo e esteticamente premium para a Copa do Mundo FIFA 2026 (México, Canadá e Estados Unidos). O simulador cobre desde a fase de grupos expandida de 48 seleções até as chaves completas do mata-mata (a partir da rodada de 32) e a coroação do campeão no pódio tridimensional.

👉 **Veja o site no ar:** [Link do GitHub Pages após ativação]

---

## 🎨 Características Visuais (Pitch Precision Design System)
O simulador foi desenhado seguindo princípios modernos de design system e UI/UX:
*   **Tema Refletor de Estádio:** Gradientes verdes profundos combinados com o dourado *Trophy Gold* para simular a iluminação de um estádio da Copa do Mundo em modo escuro.
*   **Glassmorphism Premium:** Cards translúcidos com efeito de desfoque (*backdrop-filter*) e borda superior dourada de prestígio.
*   **Pódio 3D Interativo:** Pedestais em alturas tridimensionais (Ouro, Prata, Bronze) para celebrar os medalhistas ao fim do torneio.
*   **Design Responsivo por Abas:** Divisão inteligente em abas (*Fase de Grupos*, *Mata-Mata* e *Pódio & Tabela Geral*) para evitar rolagem excessiva no celular ou no desktop.

---

## ⚡ Motor de Simulação Matemática
As partidas são simuladas usando algoritmos estatísticos calibrados com o futebol real:
*   **Distribuição de Poisson Bivariada:** Calcula a probabilidade de gols de cada equipe com base nos parâmetros individuais de força de ataque ($\alpha$) e fraqueza de defesa ($\beta$) das 48 seleções participantes (calibrados com elencos reais e ranking da FIFA).
*   **Correção de Dixon-Coles:** Ajusta a probabilidade de empates de baixa pontuação (0x0, 1x1) para refletir de forma realista o comportamento do futebol real.
*   **Simulação de Monte Carlo:** Executa 10.000 iterações assincronamente por grupo para calcular em tempo real as probabilidades estatísticas de classificação de cada equipe em 1º, 2º ou 3º lugar.
*   **Prorrogação e Pênaltis:** No mata-mata, empates são resolvidos com uma prorrogação de 30 minutos (com expectativa de gol reduzida a 1/3) e, caso persista, disputa por pênaltis alternados (com 75% de taxa de conversão padrão) até que haja um vencedor.

---

## 🏆 Critérios de Classificação FIFA
O simulador respeita rigorosamente as regras oficiais da FIFA para desempates:
1.  Pontos totais acumulados.
2.  Saldo de gols geral.
3.  Gols marcados (GP).
4.  Pontos obtidos no confronto direto entre as equipes empatadas.
5.  Saldo de gols no confronto direto.
6.  Gols marcados no confronto direto.
7.  Critério de Fair Play (pontuação baseada em cartões amarelos e vermelhos simulados).
8.  Sorteio virtual.

Para a **repescagem dos terceiros colocados**, o algoritmo consolida os 12 terceiros de grupo e classifica os 8 melhores usando critérios equivalentes acumulados para avançar à Rodada de 32.

---

## 🧪 Estrutura de Testes Automatizados
O projeto conta com uma suíte de testes de regressão nativa do Node.js (`node --test`):
*   `tests/simulacao.test.js`: Valida o motor matemático e Poisson.
*   `tests/classificacao.test.js`: Valida a classificação de grupos e desempates da FIFA.
*   `tests/terceiros.test.js`: Valida o ranking unificado da repescagem de 3º lugar.
*   `tests/matamata.test.js`: Valida o chaveamento do mata-mata, desempates extras e tabela geral de 1 a 48.

---

## 🚀 Como Executar Localmente

1.  Clone este repositório:
    ```bash
    git clone https://github.com/Spartano1986/Simulador-da-Copa-do-Mundo-2026.git
    ```
2.  Navegue até a pasta do projeto:
    ```bash
    cd Simulador-da-Copa-do-Mundo-2026
    ```
3.  Inicie um servidor HTTP local simples. Exemplo com Python:
    ```bash
    python -m http.server 8080
    ```
4.  Abra o navegador no endereço `http://localhost:8080`.
