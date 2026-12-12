# ETAPA 12 — Correções P2 e P3

**Objetivo:** fechar os FIX que faltam, cada um atrás do seu id. São correções de modelos menos usados. O `compat` continua igual.

**Depende de:** 11.

## Ler antes

- `DOSSIE/12-melhorias.md` §1 (linhas FIX-04, 06, 07, 08, 10) e §4.
- `DOSSIE/07-limitacoes-bugs-pegadinhas.md` §3, só as linhas dos BUG desses FIX.

## O que entra

| Id | Corrige | Default | Caso de teste |
|---|---|---|---|
| FIX-04 | preço/kg acima de 9.999,99 | `recommended` | preço 12345,67 = `INVALID_CONFIG` com mensagem clara. Golden 13 no `compat` continua cortando |
| FIX-06 | estados ignorados (2090 `x`, Precision, Saturno `O`, Magna `I`, WT27R líquido, Digitron UL contadora) | `recommended` | um caso por modelo, montado a partir do `modelos/*.md` |
| FIX-07 | Muller com ponto, Libratek com espaço depois do sinal | `recommended` | golden 29 e 55 no `recommended` |
| FIX-08 | WT1000 e WT3000_ABS com quadro único, `US` instável | `recommended` | golden 34 e 35 no `recommended` |
| FIX-10 | Marte manda só `D05` | **desligado** (nem no `recommended`) | pedido do golden 27 com o fix ligado à mão |

Arquivos: um por fix em `src/Protocol/Fixes/`, testes em `tests/Features/Fixes/FIX-NN.test.ts`.

## Regras que mais pegam

- Caso de teste que **não** vem do golden: montar a resposta pelo formato documentado e comentar em uma linha de onde saiu. Onde o doc diz "(não verificado)", o teste diz o mesmo no nome.
- Se passar do máximo do `00` §5, abrir `etapa-12b`.

## Testes

```
npx vitest run tests/Features/Fixes tests/Features/Golden.test.ts tests/Architecture
```

## Pronto quando

- [ ] Os 10 FIX com as duas metades verdes. Golden 55/55 no `compat`.
- [ ] Tabela dos FIX com default e caso pronta para a etapa 14 documentar (gerar de `ScaleFixes.ts`, não digitar à mão).

## Relatório

Linha 12 do `STATUS.md`.
