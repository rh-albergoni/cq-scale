# ETAPA 08 — Transportes e sessão

**Objetivo:** tirar o pacote do papel. Resolver a porta, abrir serial ou TCP, pedir, juntar os bytes até o quadro do modelo ficar completo e devolver um `WeightReading`. Uma leitura por vez por porta. A fachada `ScaleLib.make()` passa a existir.

**Depende de:** 07.

## Ler antes

- `DOSSIE/08-blueprint-ts-cq.md` §3 (regra de ouro), §7.3 (opções novas), §8 (erros), §9 (API), §10 (fila, tempo, cancelamento), §11 (transportes).
- `DOSSIE/05-transporte-serial.md` §1 (porta), §2 (defaults reais), §5 (equivalente `serialport`), §6.
- `DOSSIE/02-fluxo-leitura.md` §2 (ativar), §3 (pedido), §4 (leitura).
- Como molde, só olhar: `cq-posprinter/src/Adapters/Base/Shared/Support/{PosPortResolver,PosPortQueue,PosOptionalDeps}.ts`.

## Arquivos a criar

| Arquivo | O que tem |
|---|---|
| `src/Adapters/Base/ScaleTransport.ts` | interface: `id`, `open()`, `write(bytes)`, `onData(cb)`, `flush()`, `close()`, `isOpen` |
| `src/Adapters/PortResolver.ts` | puro. `COMn`, `\\.\COMn`, `/dev/tty*`, `TCP:host:porta` (IPv6 com colchetes), `SIM:<modelo>`. Devolve `{ kind, path, id }`. O `id` normalizado é a chave da fila |
| `src/Adapters/PortQueue.ts` | cadeia de promessas por `id`, estado em `globalThis[Symbol.for('cq-scale.port-queues')]` (ESM e CJS juntos) |
| `src/Adapters/OptionalDeps.ts` | `import('serialport')` memoizado. Ausente = `DEPENDENCY_MISSING`, binário quebrado = `DEPENDENCY_LOAD_FAILED`. `deps.serialport` injetado tem prioridade |
| `src/Adapters/Serial/SerialTransport.ts` | `serialport` com a serial do bridge. `handshake: 'dtr-dsr'` = `set({ dtr: true })` depois de abrir. Porta ocupada = `PORT_BUSY`, inexistente = `PORT_NOT_FOUND`. Detecta `close` inesperado (cabo puxado) |
| `src/Adapters/Tcp/TcpTransport.ts` | `node:net`, conexão mantida, timeout de conexão |
| `src/Adapters/Memory/MemoryTransport.ts` | roteiro de respostas por pedido (para teste e para o app), grava o que foi escrito |
| `src/Facade/BridgeValidator.ts` | `parseBridge`: modelo conhecido, baud 1200–115200, bits 7/8, paridade, stop, handshake, `profile` (`compat` \| `recommended`), tempos (nunca 0), `divisor`, `position`, `minKg`. Defaults do modelo preenchem o que faltar. Erro = `INVALID_CONFIG` com a lista de problemas |
| `src/Facade/ScaleSession.ts` | `open()` (idempotente, purge), `read({ signal })`, `close()`, `status()`. Leitura: fila → purge (se o modelo pede) → pedido → junta bytes até o `frame()` dizer completo ou `readMs` estourar → `ReadingFactory`. Modelo contínuo: não manda pedido, espera o próximo quadro completo. `lines:N`: junta N quadros. Espera extra do modelo (Urano POP 600 ms) |
| `src/Facade/ScaleLib.ts` | `make(bridge)` → `ScaleSession`, `models()` |

Testes novos: `tests/Unit/Adapters/{PortResolver,PortQueue,BridgeValidator}.test.ts`, `tests/Features/Session/{Read,Queue,Cancel,Reopen}.test.ts`, `tests/Features/Transports/{Serial,Tcp,Memory}.test.ts`, `tests/Support/FakeTcpScale.ts` (servidor `net` na porta 0: responde, mudo, fecha no meio, manda em pedaços).

Dev: `npm install -D serialport@^13 @serialport/binding-mock@^10`.

## Regras que mais pegam

- **A lib lê e classifica, o app decide.** Nunca tentar outra porta, outro modelo ou outra velocidade.
- **Nenhuma porta abre no `make()`.** Só em `open()` ou na primeira leitura. Teste: `make()` não chama `open` do transporte.
- **Leitura que falha não é exceção.** Silêncio = `no-response` com `alive: false`. Chegou byte e não fechou quadro = `invalid` com `alive: true` e `raw`. Exceção só para porta e config.
- No perfil `compat`, o `interpret` recebe o que chegou até o quadro fechar ou o tempo acabar. No `recommended` o FIX-01 (etapa 11) exige quadro completo.
- Contínua: buffer circular de 4 KB, guarda só o último quadro completo, descarta o resto.
- `AbortSignal` em tudo. Cancelar na fila = `CANCELLED`. Cancelar no meio deixa a porta aberta e libera a fila.
- Porta caiu: `status().open = false`, a próxima leitura reabre **uma** vez. Falhou de novo = exceção de porta.
- Fila: mesma porta em série, portas diferentes em paralelo, erro de uma leitura não trava a próxima.
- `SIM:` é resolvido aqui mas lança `NOT_SUPPORTED` até a etapa 10.
- `divisor` e `minKg` aplicados no `ReadingFactory` (`belowMin: true` só informa).
- `logger(level, msg, data)` opcional: `read.start`, `read.done` com status e hex. Logger que lança não derruba a leitura.
- `@serialport/binding-mock`: `MockBinding.createPort('COM9', { echo: false })` e `port.port.emitData(buffer)`.

## Não fazer

- `readStable`, `watch`, preço/kg, tara, zero, display, `listPorts` (etapa 09).
- Simulador (etapa 10). FIX (etapas 11 e 12).
- Ler `process.env` ou `process.platform` fora do `BridgeValidator`.

## Testes

- `PortResolver`: uma linha por formato, inválidos com `PORT_INVALID`.
- `Read` (mock serial e memória): golden 04 resposta a resposta pela porta = mesmo `compatCode` do golden. Quadro em 3 pedaços. Dois grudados. Silêncio. Lixo.
- `Queue`: duas leituras ao mesmo tempo na mesma porta saem em série, sem misturar bytes.
- `Cancel`: abort na fila e no meio da espera.
- `Reopen`: porta fecha sozinha, próxima leitura reabre.
- `Tcp`: resposta, mudo (`no-response`), fecha no meio, pedaços.

```
npx vitest run tests/Unit/Adapters tests/Features/Session tests/Features/Transports tests/Features/Golden.test.ts tests/Architecture
```

## Pronto quando

- [ ] Testes acima verdes, golden 55/55.
- [ ] `dist/protocol.*` continua sem `node:` (arquitetura verde).

## Relatório

Linha 08 do `STATUS.md`. Marcar `(não verificado em hardware)`: serial real, modelos de N linhas, porta ocupada no Windows.
