# ETAPA 07 — Contínuas e recorte próprio (fecha 55/55)

**Objetivo:** os últimos 11 modelos: balanças contínuas com marcador próprio e os que cortam o peso numa posição fixa. Fecha o golden e tira a lista `goldenDone.ts`.

**Depende de:** 06.

## Ler antes

- `DOSSIE/modelos/continuas.md` e `recorte-proprio.md` inteiros.
- `DOSSIE/03-protocolos.md` §7 (contínuas) e §8 (recorte fixo).
- `DOSSIE/04-matriz-modelos.md` linhas 11, 14, 15, 18, 19, 22, 26, 31, 33, 34, 37.

## Arquivos a criar

| Arquivo | O que tem |
|---|---|
| `src/Protocol/Models/Lider.ts` | SOH..E/I STX, sem pedido, contínua |
| `src/Protocol/Models/Lenke.ts` | STX 7 + MP/MN CR, contínua, default XON/XOFF |
| `src/Protocol/Models/Precision.ts` | status + 6 dígitos CR, default 1200 baud |
| `src/Protocol/Models/Afts.ts` | posições 2–8 invertidas |
| `src/Protocol/Models/Alfa.ts` | posições 5–10, /100 |
| `src/Protocol/Models/Micheletti.ts` | posições 4–10 |
| `src/Protocol/Models/Marel.ts` | último STX + 14 |
| `src/Protocol/Models/Capital.ts` | último E até CR-1 |
| `src/Protocol/Models/Saturno.ts` | até E ou O |
| `src/Protocol/Models/Trentin.ts` | Condec e EL05. O(-10), M(-11) |
| `src/Protocol/Models/WeighTruTest.ts` | pedido `{RW}`, `[peso]` e `[U peso]` |

Testes: libera 43–54. Depois **apaga** `tests/Support/goldenDone.ts` e o `skip` do `Golden.test.ts`. `tests/Unit/Models/Continuous.test.ts` com o `frame()` de cada um. `tests/Unit/Models/AllModels.test.ts`: todo modelo do registro tem classe na fábrica, `frame()` e `interpret` com buffer vazio não lançam.

## Regras que mais pegam

- Casos 44, 51: separador decimal da região (Lenke, Saturno).
- Casos 53 e 54: chamado direto o Weigh TRU-Test dá **0** (usa o texto com colchetes). Vale o golden.
- Caso 52: Trentin lê o pacote direto (sem o caminho comum). Guardar no registro para a sessão.
- Teste "nenhum modelo lança com lixo": para cada um dos 40, `interpret` com 0, 1, 64 bytes aleatórios (semente fixa) não lança.

## Não fazer

- FIX-06 (estados ignorados do Precision, Saturno, Magna) e FIX-10 (Marte) (etapa 12).

## Testes

```
npx vitest run tests/Unit tests/Features/Golden.test.ts tests/Architecture
```

## Pronto quando

- [ ] **Golden 55/55**, nenhum `skip`, `goldenDone.ts` apagado.
- [ ] Os 40 modelos instanciam pela fábrica.
- [ ] Sugerir ao usuário a tag `v0.1.0` (não criar sem pedido).

## Relatório

Linha 07 do `STATUS.md`.
