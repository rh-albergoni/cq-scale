# ETAPA 09 — Leitura estável, monitor e ações da balança

**Objetivo:** o que o PDV mais usa: `readStable` (esperar o peso parar), `watch` (monitor), preço/kg, tara, zero, display e `listPorts` para o select de porta do cadastro.

**Depende de:** 08.

## Ler antes

- `DOSSIE/08-blueprint-ts-cq.md` §9 (regras do `readStable` e do `watch`), §10.
- `DOSSIE/02-fluxo-leitura.md` §5 (laços da origem: o que **não** copiar) e §8 (preço/kg).
- `DOSSIE/modelos/toledo.md` §5 e §6, `DOSSIE/modelos/ramuza.md` (só `EnviarPrecoKg`).

## Arquivos a criar ou mexer

| Arquivo | O que tem |
|---|---|
| `src/Facade/ScaleSession.ts` | `readStable({ samples, timeoutMs, signal })`, `watch(cb, { intervalMs })` → `stop()`, `sendPricePerKg(price)`, `tare()`, `zero()`, `display()`, `status()` com `alive` e `lastReadingAt` |
| `src/Facade/StablePolicy.ts` | puro: decide continuar ou parar a cada leitura (regras abaixo). Fácil de testar sem porta |
| `src/Facade/ScaleLib.ts` | `listPorts({ deps })` → `[{ path, manufacturer, vendorId, productId, friendlyName }]` pelo `SerialPort.list()`, **sem abrir porta** |

Testes: `tests/Unit/Facade/StablePolicy.test.ts`, `tests/Features/Session/{ReadStable,Watch,Actions,ListPorts}.test.ts`.

## Regras que mais pegam

`readStable` termina em (nessa ordem de prioridade):

| Situação | Resultado |
|---|---|
| `samples` leituras `ok` iguais seguidas (mesmo `kgText`) | devolve a **última** (nunca média) |
| `negative` ou `overload` | devolve na hora (o operador tem que agir) |
| `no-response` duas vezes seguidas | devolve `no-response` (balança desligada) |
| `unstable`, `not-ready`, `ok` com 0 | continua até o tempo |
| tempo total estourou | devolve a última leitura |
| `signal` abortado | `CANCELLED` |

- `samples: 1` = primeira leitura estável. Os modelos `retry-unstable` e `retry-until-positive` da origem viram este laço.
- `watch`: modelo contínuo só escuta. Sob demanda pede a cada `intervalMs`. Pausa enquanto há leitura na fila. `stop()` para de verdade (a origem religava o timer, BUG-02). Callback que lança não para o monitor.
- `sendPricePerKg`: Toledo e Ramuza. Outros = `NOT_SUPPORTED`. Devolve `true` se chegou ACK no tempo. Sem ACK = `false`, não exceção. Preço grande corta como a origem no `compat` (o FIX-04 recusa no `recommended`).
- Tara, zero, display: sem purge e sem ler resposta. Só nos modelos com `features`.
- `listPorts` não abre porta (regra do cq-devices: abrir rouba a COM de outro programa).

## Não fazer

- Detecção automática de modelo ou velocidade (fora da v1).
- Decidir mesmo peso repetido, mínimo do INMETRO, 0 como venda (é do PDV).

## Testes

```
npx vitest run tests/Unit/Facade tests/Features/Session tests/Features/Golden.test.ts tests/Architecture
```

## Pronto quando

- [ ] Cada linha da tabela do `readStable` tem teste.
- [ ] `watch` com `stop()` não deixa timer vivo (teste com fake timers).
- [ ] Golden 55/55.

## Relatório

Linha 09 do `STATUS.md`. Marcar `(não verificado em hardware)`: ACK do preço/kg, tara, zero, display, `listPorts` no Windows.
