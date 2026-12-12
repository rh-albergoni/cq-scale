# ETAPA 13 — Demo Electron

**Objetivo:** um `.exe` portátil para descobrir modelo, porta e velocidade no balcão, testar sem hardware com o simulador e servir de referência visual para a tela "Testar balança" do cq-agent.

**Depende de:** 12.

## Ler antes

- `DOSSIE/08c-demo.md` inteiro (tela, regras de UX, simulador, aceite).
- Como molde, só olhar: `cq-posprinter/tools/demo/{package.json,main.cjs,preload.cjs,README.md}` e `renderer/`.

## Arquivos a criar

`tools/demo/`: `package.json` (`cq-scale-demo`, deps `serialport ^13`, dev `electron ^45.6.1` e `electron-builder ^26`, scripts `start`, `exe`, `appimage`), `main.cjs`, `preload.cjs`, `renderer/{index.html,app.js,style.css}`, `README.md`, `electron-builder` com `asarUnpack: ["**/node_modules/@serialport/**"]`.

IPC: `meta`, `ports`, `models`, `run({ action, settings })` → `{ ok, data | error, ms }` e o evento `onReading` do monitor.

## Regras de UX (pensar como quem está no balcão)

- Layout do `08c` §2: conexão e balança à esquerda, peso grande no centro, ações embaixo, resposta crua e histórico à direita.
- Escolher o modelo **preenche** a serial com o default dele. "Voltar ao padrão" refaz.
- Status em texto **e** cor (verde ok, amarelo instável, vermelho negativo, sobrecarga, sem resposta, inválido, cinza não pronta). A mensagem é a `message` do pacote, a mesma que o PDV vai mostrar.
- Peso com 3 casas e vírgula (`0,350 kg`). Nada de `TimeOut` para peso pequeno.
- Ações sem suporte ficam desabilitadas com o motivo ("Este modelo não recebe preço").
- "Testar modelos parecidos" usa o `probeModels` com a última resposta crua. "Comparar perfis" mostra `compat` × `recommended` lado a lado.
- Enter = Ler peso. Esc para o monitor. Botão com estado de carregando durante a leitura. Config salva no `localStorage`.
- `contextIsolation`, `sandbox`, links externos no navegador, a porta fecha ao sair.
- Textos da tela sem `;`, frases curtas.

## Passos

1. `npm run dist` no pacote. Em dev a demo lê `../../dist`. No empacotamento copia `dist/index.cjs` para `lib/`.
2. `npm start` na demo e conferir o simulador.
3. `npm run exe` gera `release/cq-scale-demo-1.0.0.exe`.

## Testes

Sem teste automatizado novo (é ferramenta). Rodar os itens 1–4 e 9 do `08c` §5 com o simulador. Prints num scratchpad com Playwright headless se precisar ver a tela (nunca o navegador do usuário).

## Pronto quando

- [ ] Itens 2, 3 e 4 do `08c` §5 (simulador) ok.
- [ ] `.exe` gerado. Abrir num Windows sem Node fica para o usuário.

## Relatório

Linha 13 do `STATUS.md`. Os itens 1, 5–9 do `08c` §5 vão para "Pendências de hardware real".
