# ETAPA 15 — README, release e prova de instalação (v1.0.0)

**Objetivo:** deixar o pacote pronto para o cq-agent instalar do git. Prova de que ESM e CJS das duas entradas funcionam num consumidor de verdade.

**Depende de:** 14.

## Ler antes

- `cq-posprinter/tasks/etapa-13-readme-release-v1.md` e `cq-posprinter/scripts/release-local.sh` (molde, inclusive as correções da "Revisão contra o plano" no `cq-posprinter/tasks/STATUS.md`).
- `DOSSIE/08b-integracao-cq-agent.md` §3 (só para saber o que um consumidor Electron precisa ler no README). **Não** mexer no cq-agent.

## Arquivos a criar

| Arquivo | O que tem |
|---|---|
| `README.md` | curto, no molde do `cq-posprinter/README.md`: o que é, exemplo de 10 linhas, link para `docs/site/index.html`, plataformas, instalação com `#semver:^1.0.0` e `serialport` como peer, desenvolvimento (`npm run dist`, testes por pasta) |
| `scripts/release-local.sh` | adaptado do cq-posprinter: barra script `build`/`prepare`/`postinstall`, `npm ci`, testes, `npm run dist`, confere que o `dist/` comitado é igual ao gerado, tag `vX.Y.Z`, um push só (`--atomic`). Aceita `--dry-run`, `--minor`, `--major` |
| `dist/` | saída do `npm run dist`, **comitada** |
| `tests/Features/PackageInstall.test.ts` | `npm pack` numa pasta temporária, instala o `.tgz` num projeto vazio e roda `require` e `import` de `cq-scale` e `cq-scale/protocol`. Sem `serialport` instalado: `make()` funciona e a leitura serial dá `DEPENDENCY_MISSING` (não quebra no `import`) |

## Regras que mais pegam

- README em pt-BR, frases curtas, sem `;`. Não duplicar tabela que já está em `docs/`.
- O `release-local.sh` roda a suíte inteira (é a única vez, e é o script que pede). Fora dele, testes só da etapa.
- Commit, tag e push **só com pedido do usuário**. O `--dry-run` pode rodar.

## Testes

```
npx vitest run tests/Features/PackageInstall.test.ts tests/Architecture
bash scripts/release-local.sh --dry-run
```

## Pronto quando

- [ ] `--dry-run` passa do começo ao fim.
- [ ] Instalação pelo `.tgz` funciona em ESM e CJS das duas entradas.
- [ ] Usuário avisado de que a tag `v1.0.0` está pronta para criar (não criar sem pedido).

## Relatório

Linha 15 do `STATUS.md`. Próximo passo (fora destas etapas): integração no cq-agent, cq-api e cq-app pelo `DOSSIE/08b` §9.
