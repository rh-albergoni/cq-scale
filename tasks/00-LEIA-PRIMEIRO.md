# 00 — Leia primeiro

Regras que valem para **toda** etapa de construção do pacote `cq-scale`. Ler este arquivo inteiro antes de abrir qualquer `etapa-NN-*.md`.
Molde de organização: `/home/ljlim/code/cqnext/cq-posprinter` (já pronto e em produção no cq-agent). **Copiar o desenho, não o código.**

## 1. O que é o pacote

Pacote TypeScript que pede o peso a uma balança de checkout (serial ou TCP), junta os bytes da resposta, interpreta o quadro de cada um dos 40 modelos e devolve um `WeightReading` tipado (`ok`, `unstable`, `negative`, `overload`, `not-ready`, `no-response`, `invalid`) com o peso em kg e uma mensagem pt-BR para o operador.

- Instalado direto do git (`"cq-scale": "github:rh-albergoni/cq-scale#semver:^1.0.0"`), `dist/` comitado.
- **Não conhece nenhum app.** Nada de Electron, `process.env`, arquivo de config ou regra de PDV.
- Meta da v1: **o mesmo peso do componente de origem** para a mesma resposta, provado pelos **55 golden** no perfil `compat`. Mais o que o PDV precisa e a origem não tem: status tipado, leitura estável, sessão com porta aberta, fila por porta e simulador.

### Quem consome (análise feita em 2026-12-10)

| Projeto | Usa o pacote? | Como |
|---|---|---|
| **cq-agent** (main do Electron, Node) | **sim, é o único consumidor direto na v1** | `require('cq-scale')` + `serialport`. Abre a COM, lê e expõe por IPC (`window.albsysAgent.scale`) |
| **cq-app** (Vue, navegador ou janela do agente) | **não instala** | chama o agente por IPC. Navegador não abre COM. O PDV online e o offline rodam dentro do agente, os dois usam o mesmo IPC |
| **cq-api** (PHP) | **não instala** | só cadastra o dispositivo tipo 3 e guarda a lista fixa de modelos (nome estável, ex.: `toledo`) |

Por isso existe a entrada pura `cq-scale/protocol`: deixa a porta aberta para um PDV no navegador com Web Serial no futuro (`DOSSIE/12` FEAT-09), sem precisar do cq-agent. Na v1 ninguém usa essa entrada fora dos testes. Integração no cq-agent, cq-api e cq-app **não faz parte destas etapas** (ver §8).

### Duas entradas, por causa de plataforma

| Entrada | O que exporta | Onde roda |
|---|---|---|
| `cq-scale` | tudo: fachada `ScaleLib`, `ScaleSession`, transportes (serial, TCP, memória, simulador), `listPorts`, mais o que a outra entrada tem | Node 20+ e main do Electron |
| `cq-scale/protocol` | só a parte pura: modelos e registro, pedido, leitor de quadro, intérprete, preço/kg, `ScaleResponder` (simulador de respostas), status, mensagens, erros, tipos | qualquer JavaScript: navegador, worker, celular |

### Costuras que não podem ser removidas

| Costura | O que garante | Onde nasce |
|---|---|---|
| Entrada `cq-scale/protocol` sem nada de Node | interpretar peso em qualquer plataforma | etapa 01 |
| `bridge.transport` (transporte próprio do app) | Bluetooth, Web Serial, SDK, sem fork | etapa 08 |
| `deps` injetado (`serialport` carregado pelo app) | Electron empacota o binário nativo do jeito dele | etapa 08 |
| Um adapter por pasta em `src/Adapters/<Nome>/` | transporte novo = pasta nova + um `case` no resolvedor | etapa 08 |

## 2. Dossiê (fonte de estudo)

`DOSSIE` = `/home/ljlim/code/cqnext/cq-api/tasks/ACBrBal`

| Doc | Para quê |
|---|---|
| `08-blueprint-ts-cq.md` | **desenho do pacote**: identidade (§1), entradas (§2), regra de ouro (§3), modelos (§4), resultado (§5), árvore (§6), perfis (§7), erros (§8), API (§9), fila e tempo (§10), transportes (§11), simulador (§12), testes (§13) |
| `01-api-delphi.md` | ordinais, `ModeloStr`, defaults reais, códigos de retorno, mensagens |
| `02-fluxo-leitura.md` | pedido, leitura, laços, parser genérico, separador decimal, preço/kg, achados F1–F8 |
| `03-protocolos.md` | famílias de quadro, casas decimais, checksum |
| `04-matriz-modelos.md` + `modelos/*.md` | uma linha por modelo e o parser passo a passo |
| `05-transporte-serial.md` | porta, serial por fabricante, equivalente `serialport` |
| `07-limitacoes-bugs-pegadinhas.md` | BUG-01..36 e a revisão cruzada contra o golden (§6) |
| `08c-demo.md` | demo Electron |
| `09-exemplos-golden.md` + `golden/README.md` | contrato e tabela dos 55 casos |
| `12-melhorias.md` | FIX-01..10 e FEAT-01..11 |

Cada etapa diz **quais seções** ler. Não ler o dossiê inteiro. Buscar o termo antes de ler a seção.
`08b-integracao-cq-agent.md` só é lido na etapa 15 (para saber o que o README precisa dizer a um consumidor Electron).

## 3. Regras fixas

1. **O golden manda.** `expected.json` e `request.bin` são a verdade. Se um doc disser outra coisa, vale o golden (o `DOSSIE/07` §6 já lista onde a leitura do fonte errou). Nunca editar nada em `tests/Fixtures/golden/`.
2. **Não inventar protocolo.** Se o dossiê não diz e o golden não cobre, não implementar por chute. Anotar no `STATUS.md` como `(não verificado)` e seguir.
3. **Palavra proibida.** A sigla do componente de origem (a que aparece no nome da pasta do dossiê) não pode aparecer em `src/`, `tests/` (fora de `tests/Fixtures/`), `scripts/`, `tools/`, `docs/`, `README.md`, nome de arquivo, nome de símbolo ou comentário. O teste de arquitetura falha se achar. Usar o de-para do §4.
4. **Comentário de código:** só o porquê que o código não mostra, em uma linha. Sem citar a origem, sem `l. 1234`, sem nome de unit `.pas`, sem nome de classe Delphi (`T...`).
5. **Árvore e nomes** = `DOSSIE/08` §6, com o de-para do §4. Cada etapa lista os arquivos que cria. Fora da lista, não criar.
6. **Protocolo puro:** `src/Protocol/**` é síncrono e não importa `node:*`. Tudo que `src/protocol.ts` alcança (seguindo os imports) não usa `node:*`, `Buffer`, `process`, `require` nem `serialport`. Só `Uint8Array`, `TextDecoder` e JavaScript padrão. Nenhum arquivo de `src/` importa `electron` nem lê `process.env`.
7. **Zero dependência de produção.** `serialport` é peer opcional carregado com `import()` só na hora do uso, ou injetado em `deps`.
8. **Sem `enum` do TypeScript.** Objeto `as const` + tipo derivado. `ScaleModels` guarda o **ordinal** igual ao dossiê (`04`), mas o valor usado e salvo é o nome estável (`'toledo'`), nunca o número.
9. **Parser nunca lança.** O que era exceção na origem vira `invalid` + `compatError` (nome da classe que escapou, ex.: `'EStringListError'`). Exceção só para configuração e porta (`08` §8).
10. **Nunca arredondar, nunca tirar média, nunca "estabilizar" número.** `kgText` guarda o decimal como veio. A lib lê e classifica, o app decide (`08` §3).
11. **Testes:** rodar só os da etapa e o golden. Nunca `npm test` puro, nunca `tsc` no projeto todo sem pedido. Golden que já estava verde não pode voltar a vermelho.
12. **Textos ao usuário** (mensagens, README, demo, docs): pt-BR, frases curtas, sem ponto e vírgula.
13. **Código 100% em inglês.** Variável, função, classe, tipo, arquivo, pasta, `describe`/`it`: inglês. Comentário pode ser pt-BR. Ficam em português só os dados (nomes que vêm do `input.json` do golden) e os textos que o operador lê (`ScaleMessages`).
14. **Git:** identidade `RH Albergoni <314819085+rh-albergoni@users.noreply.github.com>`, branch `master`. Commit, push e tag só quando o usuário pedir. Sem coautor.
15. **Uma etapa por vez.** Não adiantar arquivo de etapa futura, mesmo que pareça fácil.
16. **Índices 1-based num helper** (`copy(s, i, n)`, `pos`, `posLast`), nunca `slice` solto num modelo. **Número só pelo `CompatNumber`**, nunca `parseFloat` direto num modelo.
17. **Estado por instância** (decimais que grudam no Toledo e no Magellan), nunca global.
18. **Nenhuma porta aberta no `import`.** A sessão só abre a porta quando o app pede (`open()` ou a primeira leitura).

## 4. De-para de nomes (dossiê → pacote)

| No dossiê (`08`) | No pacote |
|---|---|
| perfil `'acbr'` | `'compat'` |
| campo `acbr` do `WeightReading` | `compatCode` |
| `acbrError` | `compatError` |
| `acbrName` (`balToledo`) / `acbrModeloStr` (`Toledo`) no registro | `compatName` / `compatLabel` |
| `fromAcbr('balToledo')` | `fromCompatName('balToledo')` |
| `acbrDecimalSeparator` | `compatDecimalSeparator` |
| `AcbrNumber.ts` | `CompatNumber.ts` |
| `PosIni` / `PosFim` | `position: { start, length }` (o de-para da semântica fica em `GenericParser`) |
| `LePeso`, `UltimoPesoLido`, `EnviarPrecoKg` | `read`, `lastReading`, `sendPricePerKg` |
| comentários `TACBr...`, `ACBrBAL*.pas l. N` | não copiar |

Os nomes Delphi que vêm **como dado** no `input.json` do golden (`balToledo`, `PosIni`, `EnviarPrecoKg`, `Respostas`) só são lidos em `tests/Support/compatCase.ts` e no mapa `compatName` do registro.

## 5. Régua de tamanho de etapa

| | Limite |
|---|---|
| Mínimo | 6 arquivos com lógica, ou ~500 linhas de código + teste, ou 10 golden novos verdes |
| Máximo | ~20 arquivos com lógica ou ~1800 linhas, um tema só, no máximo 3 docs do dossiê de leitura obrigatória (mais os `modelos/*.md` da etapa) |

Arquivo de tipo, constante ou exceção de poucas linhas não conta como "arquivo com lógica".
Estourou o máximo no meio: parar, registrar no `STATUS.md` o que ficou pronto e abrir `etapa-NNb-*.md` com o resto. Não espremer.

## 6. Como o golden é controlado

- `tests/Fixtures/golden/` é cópia de `DOSSIE/golden/cases` (55 pastas, feita na etapa 01).
- `tests/Features/Golden.test.ts` (criado na etapa 02) roda **sempre os 55**. Para cada caso:
  1. monta o modelo pelo `Modelo` do `input.json` (e `PosIni`/`PosFim` depois do modelo, como a origem),
  2. confere `request()` (+ preço/kg se pedido) contra `request.bin` byte a byte,
  3. chama `interpret` em sequência **no mesmo objeto** para cada resposta e confere o `Peso` (`compatCode`) ou o `Erro` (`compatError` = classe antes do `:`),
  4. confere `compatLabel` contra `ModeloStr`.
  Falha mostra caso, índice da resposta, hex da resposta, esperado e obtido.
- Até a etapa 07 existe `tests/Support/goldenDone.ts` com os casos liberados por etapa (os outros ficam em `skip`). Ela sai quando os 55 fecham.
- Comando: `npx vitest run tests/Features/Golden.test.ts`

## 7. Pontos em que o dossiê se contradiz ou foi ajustado (já decididos)

| Ponto | Vale |
|---|---|
| `08` §14 põe `release-local.sh --dry-run` na etapa 01 | release só na **etapa 15**, como no cq-posprinter |
| `08` §14 etapa 06 junta os casos 31–55 (23 modelos, passa do máximo do §5) | dividido em **06** (ST/US/OL, Weightech, Urano, ticket) e **07** (contínuas e recorte próprio) |
| `08` §14 etapa 10 com os 10 FIX juntos | dividido em **11** (mecanismo + P1) e **12** (P2 e P3) |
| `modelos/*.md` previa outro valor que o golden (Muller, Siciliano IP10, Libratek, Toledo `Erro`, Weigh TRU-Test) | o **golden** (`07` §6) |
| `08` §2 script de build | `dist`, nunca `build` (o npm rodaria install completo no clone). Lição do cq-posprinter |
| Leitura com laço (`retry-unstable`, `retry-until-positive`) | `read()` faz uma leitura só (e `lines:N` quando o modelo exige N linhas). Os laços são do `readStable()` (etapa 09) |
| FIX-02 (parser nunca lança) marcado como opt-in no `12` | vale desde a etapa 02 em todos os perfis (é a regra 9) |

## 8. Fora da v1 (nenhuma etapa faz)

`BTH:`, Web Serial em uso real (a entrada `protocol` fica pronta), detecção automática de modelo e de velocidade (FEAT-11), balança USB HID, unidades lb/oz e FEAT-10 (`unit`), etiquetadora (`cq-cargabal`), `FILE:`. Integração no cq-agent (`DOSSIE/08b`), no cq-api (tipo 3) e no cq-app (fluxo do pesável): são tarefas desses projetos, depois da v1.0.0.

## 9. Ordem das etapas

| # | Arquivo | Golden que fecha |
|---|---|---|
| 01 | `etapa-01-fundacao.md` | — |
| 02 | `etapa-02-nucleo-do-protocolo.md` | 01, 02, 03, 27, 28 |
| 03 | `etapa-03-toledo-e-self-checkout.md` | 04–13 |
| 04 | `etapa-04-familia-toledo.md` | 14–20 |
| 05 | `etapa-05-filizola-digitron-magellan-ramuza-muller.md` | 21–26, 29, 30 |
| 06 | `etapa-06-indicadores-urano-e-ticket.md` | 31–42, 55 |
| 07 | `etapa-07-continuas-e-recorte-proprio.md` | 43–54 (fecha 55/55) |
| 08 | `etapa-08-transportes-e-sessao.md` | — |
| 09 | `etapa-09-leitura-estavel-e-acoes.md` | — |
| 10 | `etapa-10-simulador.md` | — |
| 11 | `etapa-11-perfil-recommended-p1.md` | casos próprios dos FIX |
| 12 | `etapa-12-fixes-p2-p3.md` | casos próprios dos FIX |
| 13 | `etapa-13-demo-electron.md` | — |
| 14 | `etapa-14-docs-site.md` | — |
| 15 | `etapa-15-readme-release-v1.md` | — |

## 10. Ao terminar uma etapa

1. Rodar os comandos do "Pronto quando" da etapa.
2. Atualizar a linha da etapa no `STATUS.md` (estado, golden verdes, data, o que ficou `(não verificado)`).
3. Dizer ao usuário o que foi feito, o que não foi conferido e o risco, em poucas linhas.
