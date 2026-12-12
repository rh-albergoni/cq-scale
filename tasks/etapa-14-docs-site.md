# ETAPA 14 — Pasta docs (guia do desenvolvedor)

**Objetivo:** documentação de uso para quem vai integrar o pacote (o time do cq-agent primeiro). Um site estático que abre sem internet.

**Depende de:** 13.

## Ler antes

- `cq-posprinter/tasks/etapa-12-docs-site.md` (o roteiro que já deu certo) e a pasta `cq-posprinter/docs/` como molde.
- `/home/ljlim/code/cqnext/cq-cargabal/docs` (padrão original: `build.py`, `template.html`, `tailwind.js`).

## Arquivos a criar

`docs/README.md`, `docs/site/{build.py,template.html,assets/,src/pages/,index.html (gerado),.nojekyll}`. Conteúdo pt-BR, pasta, arquivo, id e âncora em inglês.

Páginas (uma por arquivo em `src/pages/<grupo>/`):

| Grupo | Páginas |
|---|---|
| `getting-started` | o que é, instalação (git + `serialport` + `asarUnpack` no Electron), primeira leitura em 10 linhas |
| `usage` | `read`, `readStable` (tabela de quando para), `watch`, preço/kg e Self-Checkout, simulador, `listPorts`, `probeModels`, cancelar com `AbortSignal` |
| `configuration` | bridge completo, perfis `compat` × `recommended`, FIX um a um (tabela gerada de `ScaleFixes.ts`), `divisor`, `position`, `minKg`, tempos |
| `reference` | os 40 modelos (tabela gerada do registro: nome, rótulo, serial padrão, recursos), `WeightReading`, status e mensagens, códigos de erro, portas aceitas, "comparar erro por `code`, não por `instanceof`", entrada `protocol` |
| `troubleshooting` | porta ocupada, nada chega (cabo, velocidade, contínua × sob demanda), lixo (velocidade ou paridade), `DEPENDENCY_MISSING` no Electron |

`scripts/gen-docs-tables.mjs`: gera as tabelas de modelos, mensagens, erros e FIX a partir de `dist/` (nada digitado à mão que possa divergir do código).

## Regras que mais pegam

- Palavra proibida vale em `docs/` (o teste de arquitetura já lê a pasta).
- Exemplos de código copiáveis e que rodam (testar os do "primeira leitura" com o simulador).
- Texto ao leitor sem `;`. Explicar o porquê das regras (por que não abrir porta no boot, por que não tirar média).

## Testes

```
npx vitest run tests/Architecture
python3 docs/site/build.py
```

## Pronto quando

- [ ] `docs/site/index.html` gerado e abre sem internet.
- [ ] Tabelas geradas batem com o registro e com `ScaleFixes.ts`.

## Relatório

Linha 14 do `STATUS.md`.
