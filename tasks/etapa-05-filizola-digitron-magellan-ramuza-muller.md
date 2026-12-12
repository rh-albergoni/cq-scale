# ETAPA 05 — Filizola, Digitron, Magellan, Ramuza, Muller e Rinnert

**Objetivo:** as balanças comuns de checkout e açougue fora da Toledo. Filizola e Ramuza são P1 de hardware (`04` resumo).

**Depende de:** 04.

## Ler antes

- `DOSSIE/modelos/filizola.md`, `digitron.md`, `magellan.md`, `ramuza.md`, `muller-rinnert.md` inteiros.
- `DOSSIE/04-matriz-modelos.md` linhas 1, 8, 9, 12, 13, 27, 39.
- `DOSSIE/07-limitacoes-bugs-pegadinhas.md` §3 e §6, só as linhas desses modelos.

## Arquivos a criar

| Arquivo | O que tem |
|---|---|
| `src/Protocol/Models/Filizola.ts` | STX..ETX ou CR, I N S |
| `src/Protocol/Models/Digitron.ts` | STX..ETX de 10 bytes, **/100**, vazio = -9 |
| `src/Protocol/Models/DigitronUl.ts` | 8 bytes, tira D E F @, /100 |
| `src/Protocol/Models/Magellan.ts` | pedido `57`, três formatos pelo tamanho e pelo fim, decimais que **grudam** (estado da instância) |
| `src/Protocol/Models/Ramuza.ts` | estende `SelfCheckout`. SOF5A (ETX) e SOF06 (CR), preço/kg |
| `src/Protocol/Models/MullerRinnert.ts` | `+` 7 caracteres ETX, sem dividir. Uma classe, dois registros |

Testes: libera 21–26, 29, 30 em `goldenDone.ts`. `tests/Unit/Models/CheckoutModels.test.ts` com o `frame()` de cada um.

## Regras que mais pegam

- Caso 24: decimais do Magellan grudam como no Toledo.
- Caso 25: o sinal some no Ramuza (Self-Checkout). Imitado no `compat`.
- Caso 26: bytes do preço/kg do Ramuza.
- Caso 29: Muller com `-01.250` dá **0**, não 1250 (o ETX sai antes e o número falha no STX). Vale o golden (`07` §6).
- Filizola tem default serial **2400** no registro (BUG-01: quem configura antes do modelo lê lixo na origem, aqui a config é um objeto só).

## Não fazer

- Correção de sinal, bits de status ou `OnlyNumber` do Muller (FIX-03, 05, 07, etapas 11 e 12).

## Testes

```
npx vitest run tests/Unit/Models tests/Features/Golden.test.ts tests/Architecture
```

## Pronto quando

- [ ] Golden 01–30 verdes (30).

## Relatório

Linha 05 do `STATUS.md`.
