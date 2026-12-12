# ETAPA 11 — Perfil `recommended` e correções P1

**Objetivo:** o mecanismo dos FIX e as quatro correções que o PDV precisa desde o primeiro dia. O perfil `compat` não muda um peso (golden 55/55).

**Depende de:** 10.

## Ler antes

- `DOSSIE/12-melhorias.md` §1, §3 e §4.
- `DOSSIE/08-blueprint-ts-cq.md` §7.2.
- `DOSSIE/07-limitacoes-bugs-pegadinhas.md` §2 e §3, só as linhas dos BUG de FIX-01, 03, 05, 09.

## O que entra

| Id | Corrige | Onde | Caso de teste |
|---|---|---|---|
| mecanismo | `ScaleFix` (ids), `resolveFixes(profile, fixes)`, opção `fixes: { 'FIX-05': false }` para ligar ou desligar um a um | `src/Protocol/Fixes/ScaleFixes.ts` | `compat` = nenhum ligado, `recommended` = o conjunto do `12` |
| FIX-01 | quadro pela metade ou grudado | sessão usa o `frame()` como regra: só interpreta quadro completo, lixo = `invalid` | resposta partida, grudada, lixo antes do STX |
| FIX-03 | sinal apagado | `SelfCheckout` e modelos com sinal | golden 05 e 25 no `recommended` = `negative` com `kg` |
| FIX-05 | decimais e status do Toledo, Magellan, 2090N, 9091 | casas pelos bits 2..0 do SWA, por quadro (não grudam), bits de SWB, checksum quando existe | golden 08 e 24 no `recommended`. Quadro com CS errado = `invalid` |
| FIX-09 | número depende da região | `CompatNumber` aceita `.` e `,` | golden 41, 44, 51 no `recommended` |

Arquivos: `src/Protocol/Fixes/ScaleFixes.ts` e um arquivo por fix (`Fix01CompleteFrame.ts`, `Fix03KeepSign.ts`, `Fix05ToledoStatusBits.ts`, `Fix09AnySeparator.ts`), ligados nos pontos indicados. Testes em `tests/Features/Fixes/FIX-NN.test.ts`.

## Regras que mais pegam

- Cada teste de FIX tem **as duas metades**: o caso no `compat` dá o valor do golden, o mesmo caso no `recommended` dá o valor certo.
- Fix desligado não pode deixar rastro: nenhum `if (profile === 'recommended')` solto nos modelos, só `fixes.has('FIX-NN')`.
- Default do `ScaleLib.make` continua `compat`? **Não**: o default é `recommended` (é o que o cq-agent usa). O golden passa `profile: 'compat'` explícito.
- FIX-02 (parser nunca lança) já vale desde a etapa 02. Aqui só ganha o id no `ScaleFix` para documentação.

## Não fazer

- FIX-04, 06, 07, 08, 10 (etapa 12).

## Testes

```
npx vitest run tests/Features/Fixes tests/Features/Golden.test.ts tests/Features/Session tests/Architecture
```

## Pronto quando

- [ ] Cada FIX desta etapa com as duas metades verdes.
- [ ] Golden 55/55 no `compat`, nenhum fixture tocado.

## Relatório

Linha 11 do `STATUS.md`.
