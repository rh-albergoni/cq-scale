# ETAPA 06 — Indicadores (ST/US/OL e Weightech), Urano e ticket

**Objetivo:** os indicadores de pesagem (Libratek, Weightech), a família Urano e os modelos que mandam texto de ticket.

**Depende de:** 05.

## Ler antes

- `DOSSIE/modelos/libratek.md`, `weightech.md`, `urano.md`, `ticket.md` inteiros.
- `DOSSIE/03-protocolos.md` §4 (ST/US/OL), §5 (CSV), §6 (ticket).
- `DOSSIE/04-matriz-modelos.md` linhas 5, 6, 7, 10, 17, 21, 23, 28, 30, 35, 36, 38.

## Arquivos a criar

| Arquivo | O que tem |
|---|---|
| `src/Protocol/Models/Libratek.ts` | ST/US/OL, sem pedido. Posição perdida no construtor (BUG-08): sem `position`, dá 0 |
| `src/Protocol/Models/LibratekWt3000ir.ts` | 19 bytes. Número fora de `try` na origem: aqui `invalid` + `compatError` |
| `src/Protocol/Models/WeightFm1Fm2Fm9.ts` | o helper de formatos usado pelo WT3000IR_ABS (não é modelo) |
| `src/Protocol/Models/WeightechWt3000irAbs.ts` | último pacote, inválido = -9 |
| `src/Protocol/Models/WeightechWt3000Abs.ts` | 16 bytes depois do 1º LF |
| `src/Protocol/Models/WeightechWt1000.ts` | CSV depois do 1º LF |
| `src/Protocol/Models/WeightechWt27rEth.ts` | `EB,kg,B:...`, g → /1000 |
| `src/Protocol/Models/Urano.ts` | ESC + `PESO:`. O UranoUdc estende só trocando o pedido (`04`) |
| `src/Protocol/Models/UranoPop.ts` | `PESO L:` ou `kg`. Espera 600 ms registrada no registro (a sessão respeita) |
| `src/Protocol/Models/LucasTec.ts` | ticket `kg B/T/L` (4 linhas na sessão) |
| `src/Protocol/Models/Siciliano.ts` | IP09 (17) e IP10 (26). Exceção da origem vira `invalid` + `compatError` |
| `src/Protocol/Models/Magna.ts` | pedido `50`, TAB..`k`..CR |

Testes: libera 31–42 e 55 em `goldenDone.ts`. `tests/Unit/Models/Indicators.test.ts` com o `frame()` de cada um.

## Regras que mais pegam

- Casos 31 × 55: posição perdida pelo construtor. Sem posição = 0. Com posição configurada depois do modelo = peso.
- Caso 55: `ST,GS,+   0.298` dá **0** no parser da base (vale o golden, `07` §6).
- Caso 41: separador da região faz diferença no Siciliano. Ver `02` §7.
- Caso 37 × 39: `compatLabel` repetido `Urano`.
- Se passar de ~20 arquivos com lógica ou ~1800 linhas, parar e abrir `etapa-06b` com o ticket (`00` §5).

## Não fazer

- Leitura de N linhas e espera de 600 ms (sessão, etapa 08).
- FIX-06, 07, 08 (etapa 12).

## Testes

```
npx vitest run tests/Unit/Models tests/Features/Golden.test.ts tests/Architecture
```

## Pronto quando

- [ ] Golden 01–42 e 55 verdes (43).

## Relatório

Linha 06 do `STATUS.md`.
