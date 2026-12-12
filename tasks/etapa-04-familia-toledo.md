# ETAPA 04 — Família Toledo

**Objetivo:** os seis modelos Toledo com parser próprio: 2090, 2090N, 2180, Ti420, 9091/8530/8540 e BCS21.

**Depende de:** 03.

## Ler antes

- `DOSSIE/modelos/toledo-2090.md`, `toledo-2180-ti420.md`, `toledo-9091-bcs21.md` inteiros.
- `DOSSIE/04-matriz-modelos.md` linhas 3, 4, 20, 24, 25, 29.
- `DOSSIE/07-limitacoes-bugs-pegadinhas.md` §3, só os BUG citados nesses três arquivos.

## Arquivos a criar

| Arquivo | O que tem |
|---|---|
| `src/Protocol/Models/Toledo2090.ts` | 2ª linha de 16 ou 17 bytes, flag na posição 3. Uma linha só = `invalid` + `compatError: 'EStringListError'` |
| `src/Protocol/Models/Toledo2090N.ts` | STX SWA SWB SWC PESO6 TARA6 CR, estados por SWB |
| `src/Protocol/Models/Toledo2180.ts` | parser de uma linha depois da crase, sem dividir. O Ti420 usa a mesma classe com outro registro |
| `src/Protocol/Models/Toledo9091.ts` | inteiro cru, posição depende do byte 4 |
| `src/Protocol/Models/ToledoBcs21.ts` | `S±` / `D±` até CR |
| `frame()` de cada um | usando `FrameReaders`. 2180 e Ti420: uma linha por quadro (o `lines:5` do registro é tratado pela sessão) |

Testes: libera 14–20 em `goldenDone.ts`. `tests/Unit/Models/ToledoFamily.test.ts` com `frame()` de cada modelo (inteiro, partido, grudado).

## Regras que mais pegam

- Caso 14: o 2090 devolve **-1,5** (peso negativo real). No `ReadingFactory` vira `negative` com `kg = -1.5`, nunca código.
- Caso 15: a exceção escapa na origem. Aqui vira `invalid` + `compatError`, sem `throw`.
- Caso 17: `1500` sem dividir é o comportamento da origem (BUG-22). Não dividir no `compat`. O `divisor` configurável entra na etapa 08.
- 2090 sem purge antes do pedido: guardar isso no registro (`purge: false`) para a sessão respeitar.
- Vazio dá -9 (não 0) no 2090 e no 9091 (`04` resumo).

## Não fazer

- A leitura de 5 linhas e a regra das "3 últimas iguais" do 2180/Ti420 (sessão, etapa 08). Aqui só o parser de uma linha.

## Testes

```
npx vitest run tests/Unit/Models tests/Features/Golden.test.ts tests/Architecture
```

## Pronto quando

- [ ] Golden 01–20, 27, 28 verdes (22).

## Relatório

Linha 04 do `STATUS.md`.
