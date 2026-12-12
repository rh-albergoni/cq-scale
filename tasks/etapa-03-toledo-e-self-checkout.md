# ETAPA 03 — Toledo e Self-Checkout

**Objetivo:** o modelo mais importante e mais complexo. Os protocolos A, B, C, P03 e Ethernet, a detecção entre eles, o Self-Checkout (correção do texto, tara, zero, display) e o preço/kg. É a balança do mercadinho do piloto.

**Depende de:** 02.

## Ler antes

- `DOSSIE/modelos/toledo.md` **inteiro** (é a referência desta etapa).
- `DOSSIE/03-protocolos.md` §2 (família A), §3 (família B), §9 (casas decimais), §10 (checksum).
- `DOSSIE/01-api-delphi.md` §8, só a parte `TACBrBALSelfCheckout`. `DOSSIE/02-fluxo-leitura.md` §8 (preço/kg).
- `DOSSIE/07-limitacoes-bugs-pegadinhas.md` §3, só as linhas dos BUG citados em `toledo.md` §8.

## Arquivos a criar

| Arquivo | O que tem |
|---|---|
| `src/Protocol/Base/SelfCheckout.ts` | base de Toledo e Ramuza: correção do texto da resposta (o sinal some, como a origem), comandos de tara, zero e display (sem purge e sem ler resposta), `pricePerKgRequest` com o `padLeft` que corta |
| `src/Protocol/Models/Toledo.ts` | detecção do protocolo pelo quadro (`toledo.md` §2), os cinco formatos (§3), conversão e estados I N S C E, decimais que **grudam** entre leituras no A e no P03 (estado da instância), último STX quando chegam dois quadros |
| `src/Protocol/Base/FrameReaders.ts` | leitores de quadro reutilizáveis e puros: `stxEtx`, `untilCr`, `fixedLength(n)`, `lastComplete` (pega o último quadro inteiro do buffer). Usados pelo `frame()` dos modelos |

Testes:

| Arquivo | Prova |
|---|---|
| `tests/Features/Golden.test.ts` | libera 04–13 em `goldenDone.ts` |
| `tests/Unit/Models/Toledo.test.ts` | `frame()`: quadro inteiro, pela metade (devolve `null`), dois grudados (devolve o último e o `rest`), lixo antes do STX. Comandos de tara, zero e display em bytes |
| `tests/Unit/Base/FrameReaders.test.ts` | cada leitor com inteiro, partido em 1 byte por vez, grudado e lixo |

## Regras que mais pegam

- Caso 05: o `-` some no Self-Checkout. No `compat` é assim (bug imitado). Correção só no FIX-03 (etapa 11).
- Caso 08: o bit 3 do S2 muda decimais e **gruda** para a próxima resposta no mesmo objeto. Por isso o golden roda as respostas em sequência.
- Caso 11: `Erro` no texto vira **-12** (o `E`), não 0. Vale o golden (`07` §6).
- Casos 12 e 13: preço 12,99 → `02 30 30 31 32 39 39 03` depois do `05`. Preço 12345,67 → o `padLeft` corta para 6 dígitos. O retorno `False` do golden vem da porta `FILE:` sem ACK: o teste confere só os bytes.
- `frame()` é usado pela sessão (etapa 08) e pelo FIX-01 (etapa 11). No `compat` o `interpret` continua recebendo o que chegou, como a origem.

## Não fazer

- Família Toledo (2090, 2180, 9091, BCS21) (etapa 04). Ramuza (etapa 05, reaproveita o `SelfCheckout`).
- Ler o ACK do preço/kg (precisa de porta, etapa 09).
- Conferir checksum ou bits de status além do que a origem faz (FIX-05, etapa 11).

## Testes

```
npx vitest run tests/Unit/Models tests/Unit/Base tests/Features/Golden.test.ts tests/Architecture
```

## Pronto quando

- [ ] Golden 01–13, 27, 28 verdes (15).
- [ ] Testes de `frame()` verdes.

## Relatório

Linha 03 do `STATUS.md`. Marcar `(não verificado em hardware)`: tara, zero, display.
