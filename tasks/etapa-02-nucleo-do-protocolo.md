# ETAPA 02 — Núcleo do protocolo

**Objetivo:** a base que todo modelo usa: conversão de número igual à origem, helpers 1-based, parser genérico por posição, classe base de protocolo, a fábrica que transforma o código numérico em `WeightReading` e o teste golden rodando. Fecha Genérica, Nenhum e Marte.

**Depende de:** 01.

## Ler antes

- `DOSSIE/02-fluxo-leitura.md` §6 (parser genérico), §7 (separador decimal), §10 (achados).
- `DOSSIE/01-api-delphi.md` §8 (classe base, métodos virtuais) e §9 (códigos de retorno).
- `DOSSIE/08-blueprint-ts-cq.md` §5 (mapeamento código → status) e §7.1 (regras do `StrToFloat`/`StrToInt`).
- `DOSSIE/modelos/generica.md` inteiro. `DOSSIE/golden/README.md` (contrato do `input.json`/`expected.json`).

## Arquivos a criar

`src/Protocol/Base/`:

| Arquivo | O que tem |
|---|---|
| `CompatNumber.ts` | `strToFloat(s, sep)`, `strToFloatDef`, `strToInt` (aceita `$` hexa), `trim`, `copy(s, i, n)` 1-based (aceita i ≤ 0 como a origem), `pos`, `posLast`, `padLeft` que **corta**, `onlyNumber`. Separador padrão `,`. Devolve `null` onde a origem lançaria (quem chama decide se é `invalid`) |
| `ScaleProtocolBase.ts` | classe abstrata: `request(): Uint8Array`, `frame(buf): { frame, rest } \| null` (padrão: tudo que chegou é quadro), `interpret(frame): Interpretation`, `pricePerKgRequest(price)` (lança `NOT_SUPPORTED` por padrão), estado por instância. `Interpretation = { code: number, kgText: string \| null, error?: string }` |
| `GenericParser.ts` | o parser da base por `position` (I N S, inteiro /1000, decimal), igual ao `generica.md`. Sem posição = 0 |
| `ReadingFactory.ts` | `Interpretation` + bytes + `alive` → `WeightReading`, com a tabela de `08` §5 (`0` = ok com 0, `-9` = `no-response` se nada chegou e `invalid` se chegou byte, peso negativo real = `negative` com `kg`) e a `message` do `ScaleMessages` |
| `ProtocolFactory.ts` | `createProtocol(model, options)` → instância do modelo. `position` aplicado **depois** do modelo (como a origem) |

`src/Protocol/Models/Generic.ts` (serve `none`, `generic` e `marte`, com o pedido `05 44 30 35` do Marte).

Testes:

| Arquivo | Prova |
|---|---|
| `tests/Support/compatCase.ts` | lê um caso do golden: `Modelo` → `fromCompatName`, `PosIni`/`PosFim` → `position`, `Respostas` hex → bytes |
| `tests/Support/goldenDone.ts` | lista dos casos liberados (nesta etapa: 01, 02, 03, 27, 28) |
| `tests/Features/Golden.test.ts` | o roteiro do `00` §6, roda os 55 (os fora da lista em `skip`) |
| `tests/Unit/Base/CompatNumber.test.ts` | cada caso de borda do `08` §7.1: espaço nas pontas, sinal, expoente, `$FF`, vírgula × ponto, vazio, só sinal |
| `tests/Unit/Base/ReadingFactory.test.ts` | uma linha por código (-1, -2, -9 com e sem byte, -10, -11, -12, 0, positivo, negativo real, erro) |
| `tests/Unit/Base/Copy.test.ts` | `copy` com índice 0, negativo, além do fim. `padLeft` que corta pela esquerda |

## Regras que mais pegam

- **`CompatNumber` primeiro**, com teste, antes de qualquer parser. Nenhum modelo usa `parseFloat` ou `Number()` direto.
- A origem roda em Windows pt-BR: `,` é o separador e `.` **não** é aceito pelo `StrToFloat`. Opção `compatDecimalSeparator: '.'` existe mas fica `(não verificado)`.
- Comparação do golden é exata (`toBe`). A origem calcula em `Extended` (80 bits) e grava em `Double`. Se um caso diferir só no último dígito, parar, anotar no `STATUS.md` e decidir com o usuário. Não "ajustar" com `toFixed`.
- `UltimoPesoLido` no `expected.json` é sempre 0: o teste ignora esse campo.
- Exceção que a origem deixaria escapar vira `{ code: -9, error: 'NomeDaClasse' }`, nunca `throw` (regra 9).
- `frame()` padrão desta etapa só devolve o buffer inteiro. Os modelos com formato definem o seu nas etapas 03–07.

## Não fazer

- Toledo e Self-Checkout (etapa 03).
- Perfil `recommended` e qualquer FIX além do "parser nunca lança" (etapas 11 e 12).

## Testes

```
npx vitest run tests/Unit tests/Features/Golden.test.ts tests/Architecture
```

## Pronto quando

- [ ] Golden 01, 02, 03, 27, 28 verdes. Os outros 50 em `skip`, nenhum vermelho.
- [ ] Arquitetura verde (nada de `node:` em `src/Protocol/`).

## Relatório

Linha 02 do `STATUS.md`.
