# ETAPA 01 — Fundação

**Objetivo:** deixar o pacote instalável e testável vazio, com as duas entradas, os tipos de base (modelos e registro, status, mensagens, erros) e o teste de arquitetura que protege as regras do `00`.

**Depende de:** nada.

## Ler antes

- `tasks/00-LEIA-PRIMEIRO.md` inteiro.
- `DOSSIE/08-blueprint-ts-cq.md` §1 (identidade), §2 (entradas e tsup), §4 (modelos), §5 (tipos e mensagens), §8 (erros).
- `DOSSIE/04-matriz-modelos.md` (só as colunas #, Enum, `ModeloStr`, Pedido, Leitura, Preço/kg) e `DOSSIE/05-transporte-serial.md` §4 (serial default por fabricante).
- Como molde, só olhar (não copiar): `cq-posprinter/package.json`, `tsup.config.ts`, `tests/Architecture/*.test.ts`.

## Arquivos a criar

Raiz:

| Arquivo | O que tem |
|---|---|
| `package.json` | `08` §1 e §2: `private`, `type: module`, `sideEffects: false`, `license: UNLICENSED`, versão `0.0.0`, `exports` dual **com duas entradas** (`.` e `./protocol`, cada uma com `import`/`require` e seus `types`), `files: ["dist","README.md"]`, `engines.node >=20`, peer opcional `serialport ^12 \|\| ^13`. Scripts: `dist` (tsup) e `test` (vitest run). **Nunca** `build`, `prepare` ou `postinstall` |
| `tsconfig.json` | `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `target ES2022`, `moduleResolution Bundler`, `noEmit` |
| `tsup.config.ts` | o de `08` §2 (dois blocos: `index` em `platform: node` com `external: ['serialport']`, `protocol` em `platform: neutral`) |
| `vitest.config.ts` | `environment: 'node'`, `include: tests/**/*.test.ts` |
| `.gitattributes` | `dist/** linguist-generated=true -diff` |
| `.gitignore` | `node_modules` (o `dist/` **não** é ignorado) |
| `src/index.ts` | entrada Node. Reexporta tudo de `src/protocol.ts`. Nas etapas seguintes, fachada e transportes |
| `src/protocol.ts` | entrada pura. Nesta etapa: modelos, status, mensagens, exceções, tipos |

`src/Protocol/`:

| Arquivo | O que tem |
|---|---|
| `ScaleModel.ts` | objeto `ScaleModel` de `08` §4 (40 nomes estáveis) + tipo. `ScaleModels`: registro por modelo com `ordinal` (0–39), `compatName` (`balToledo`), `compatLabel` (`Toledo`, com os repetidos `Generica` e `Urano`), `label` (pt-BR para select), `request` (bytes), `continuous`, `serialDefaults`, `features` (`pricePerKg`, `tare`, `zero`, `display`), `reads` (`single` \| `retry-unstable` \| `retry-until-positive` \| `lines:N`). Funções `fromCompatName`, `fromOrdinal`, `listModels()` |
| `WeightStatus.ts` | `08` §5 |
| `WeightReading.ts` | tipo de `08` §5 com o de-para (`compatCode`, `compatError?`, `belowMin?`) |
| `ScaleMessages.ts` | texto pt-BR por status (tabela de `08` §5) e por código de exceção, troca de `:param` |
| `ScaleErrorCode.ts` | códigos estáveis de `08` §8 |

`src/Exceptions/`: `ScaleException` (raiz com `code`, `params`, `cause`), `ScaleConfigException`, `ScalePortException`, `ScaleDependencyException`, `ScaleNotSupportedException`, `ScaleCancelledException`. Mensagem sai do `ScaleMessages`.

Testes:

| Arquivo | Prova |
|---|---|
| `tests/Architecture/Architecture.test.ts` | lê `src/**`, `tests/**` (menos `tests/Fixtures/`), `scripts/**`, `tools/**` (menos `node_modules`) e falha se achar: a palavra proibida (regra 3, regex sem diferenciar maiúsculas, montada sem escrever a palavra inteira no próprio arquivo), `from 'electron'`, `process.env`, `node:` dentro de `src/Protocol/`. Falha se algum código de `ScaleErrorCode` ou status de `WeightStatus` não tiver texto em `ScaleMessages`. Falha se alguma mensagem tiver `;` |
| `tests/Architecture/ProtocolEntry.test.ts` | parte de `src/protocol.ts`, segue os `import` relativos e falha se algum arquivo alcançado tiver `node:`, `Buffer`, `process.`, `require(` ou import de `serialport` |
| `tests/Unit/ScaleModel.test.ts` | 40 modelos, ordinais 0..39 sem buraco, `compatName` único, `fromCompatName('balToledo') = 'toledo'`, `fromOrdinal(39) = 'ramuza'`, nome desconhecido = `undefined` (não lança). Pedido de cada modelo bate com a coluna Pedido do `04` |
| `tests/Fixtures/golden/` | **cópia** de `DOSSIE/golden/cases` (as 55 pastas, sem mexer em nada) |

## Passos que não são código

1. Conferir `git config user.name` / `user.email` do repo = `RH Albergoni` (regra 14). Branch `master` já existe.
2. `node -v` tem de ser 20 ou mais.
3. `npm install -D typescript@~5.9 tsup vitest @types/node`. (`serialport` e `binding-mock` entram na etapa 08.)

## Regras que mais pegam

- O `request` do registro é a verdade dos bytes do pedido (`05`, `57`, `50`, `04`, `05 44 30 35`, `7B 52 57 7D`, vazio). O golden confere a partir da etapa 02.
- `compatLabel` repetido é proposital (`Generica` em `none` e `generic`, `Urano` em `urano` e `urano-pop`). Não "corrigir".
- `serialDefaults` só onde o `05` §4 ou o `modelos/` dizem (Filizola 2400, Precision 1200, Lenke XON/XOFF). O resto 9600 8N1 sem fluxo.
- Sem `splitting` no tsup, cada entrada tem a sua cópia do código. Erro se compara por `error.code`, nunca `instanceof` entre entradas. Anotar para a etapa 14 documentar.
- Mensagens sem `;` e dizendo o que fazer (REQ-05).

## Não fazer

- `CompatNumber`, parser, modelos (etapa 02 em diante).
- `Golden.test.ts` (etapa 02).
- Transportes, sessão, `serialport` (etapa 08).
- `scripts/release-local.sh`, README, commit do `dist/` (etapa 15).

## Testes

```
npx vitest run tests/Architecture tests/Unit
```

## Pronto quando

- [ ] `npm run dist` gera `dist/index.{js,cjs,d.ts,d.cts}` e `dist/protocol.{js,cjs,d.ts,d.cts}`.
- [ ] `grep -c "node:" dist/protocol.js dist/protocol.cjs` dá 0 nos dois.
- [ ] `node -e "require('./dist/index.cjs')"` e `node --input-type=module -e "await import('./dist/protocol.js')"` rodam e enxergam `ScaleModel`.
- [ ] Testes acima verdes.
- [ ] `ls tests/Fixtures/golden | wc -l` = 55.

## Relatório

Linha 01 do `STATUS.md`: estado, data, versão de Node.
