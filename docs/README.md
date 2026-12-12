# docs

- `site/` — a documentação do cq-scale para quem integra o pacote. Abra
  `site/index.html` no navegador (funciona sem internet).

## Editar

```
docs/site/
  index.html          GERADO pelo build, não edite à mão
  build.py            gera as tabelas, valida e monta o index.html
  gen-tables.mjs      tabelas de modelos, mensagens, erros e correções, lidas do src/
  template.html       CSS, topo, menu lateral, índice, busca e o array NAV
  assets/tailwind.js  Tailwind embutido
  src/pages/<grupo>/<id>.html
```

```sh
python3 docs/site/build.py           # gera as tabelas e monta (precisa do node e do npm install)
python3 docs/site/build.py --check   # só valida, não escreve nada
```

- Página nova: o arquivo em `src/pages/<grupo>/<id>.html` e a linha `['<id>', 'Título']`
  no `NAV` do `template.html`. Faltou um dos dois, o build falha.
- Pasta, arquivo, id e âncora em inglês. Texto em pt-BR, frases curtas, sem ponto e
  vírgula (o build recusa `;` fora de código).
- Tabela entre `<!-- gen:nome -->` e `<!-- /gen:nome -->` é gerada. Mude o código, não o HTML.
- Exemplo de código e saída vêm do que o pacote faz de verdade (rode no simulador `SIM:`).
- Todo `<h2>`/`<h3>` com `id`. Link para outra página: `#pagina` ou `#pagina/ancora`.
- Classes disponíveis: `.code` + `pre[data-lang=ts|json|sh|out]`, `.code-out`,
  `.callout note|warn|trap`, `.table-wrap` + `table`. Sem `style=` inline.

Cada assunto em uma subpasta própria, nada de arquivo solto aqui na raiz.
