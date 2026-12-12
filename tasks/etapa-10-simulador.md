# ETAPA 10 — Simulador e "testar modelos parecidos"

**Objetivo:** testar sem balança. Um gerador de respostas para os 40 modelos (o inverso do parser), um transporte `SIM:<modelo>` e uma função pura que diz quais modelos entendem uma resposta crua (para descobrir o protocolo no balcão).

**Depende de:** 09.

## Ler antes

- `DOSSIE/08-blueprint-ts-cq.md` §12 (simulador).
- `DOSSIE/08c-demo.md` §2 (só o item "Testar modelos parecidos") e §3.
- `DOSSIE/12-melhorias.md` FEAT-05 e FEAT-06.
- Os `modelos/*.md` só para conferir o formato de cada resposta (onde o formato é inferido, o doc marca).

## Arquivos a criar

| Arquivo | O que tem |
|---|---|
| `src/Protocol/Simulator/ScaleResponder.ts` | `ScaleResponder.for(model).respond(scenario)` → `Uint8Array`. Cenários: `{ kg }`, `{ state: 'unstable' \| 'negative' \| 'overload' \| 'not-ready' }`, `{ garbage: true }`, `{ silent: true }` (vazio), `{ partial: true }` (corta o quadro no meio). Puro, na entrada `protocol` |
| `src/Protocol/Simulator/Probe.ts` | `probeModels(raw, { profile })` → lista de `{ model, reading }` dos que dão `ok`. Não manda nada para a balança |
| `src/Adapters/Simulator/SimulatorTransport.ts` | responde ao pedido do modelo com o `ScaleResponder`. Cenário trocável em tempo real (`setScenario`), `{ split: N }` entrega em N pedaços, atraso configurável |
| `src/Adapters/PortResolver.ts` | `SIM:<modelo>` deixa de lançar `NOT_SUPPORTED` |

Testes: `tests/Features/Simulator/{RoundTrip,Scenarios,Probe}.test.ts`.

## Regras que mais pegam

- Ida e volta: `interpret(respond({ kg }))` dá o mesmo `kg` nos 40 modelos, onde o modelo consegue representar o valor (casas e faixa). Modelo que não consegue: listar no teste com o motivo, não pular calado.
- Estados: cada modelo só simula os estados que o seu formato tem (`04` coluna Estados). Pedido de estado que o modelo não tem = `NOT_SUPPORTED`.
- O simulador gera o que a balança **mandaria**, não o que o parser aceita. Onde o formato é inferido, comentar em uma linha.
- `SimulatorTransport` passa pela mesma sessão e fila que a serial. Nada de atalho que pule o `frame()`.
- `probeModels` roda o `interpret` de cada modelo numa instância nova (estado que gruda não vaza).

## Não fazer

- Tela do simulador (etapa 13).

## Testes

```
npx vitest run tests/Features/Simulator tests/Features/Session tests/Features/Golden.test.ts tests/Architecture
```

## Pronto quando

- [ ] Ida e volta dos 40 (com a lista justificada dos que não representam algum valor).
- [ ] `ScaleLib.make({ model: 'toledo', port: 'SIM:toledo' }).readStable()` com instável → estável devolve o estável.
- [ ] `ScaleResponder` alcançável pela entrada `protocol` sem `node:` (arquitetura verde).

## Relatório

Linha 10 do `STATUS.md`.
