# cq-scale

Leitura de peso em balança de checkout (serial ou rede) para Node e Electron.
O app escolhe o modelo e a porta, e o pacote manda o pedido, junta os bytes da resposta
e devolve uma leitura tipada com o peso em kg e uma mensagem pronta para o operador.
São 40 modelos. O perfil `compat` lê o mesmo peso que o sistema antigo, byte a byte.

O que ele não faz: não arredonda, não tira média e não decide nada pelo app.
Uma leitura ruim volta como status (`unstable`, `no-response`, `invalid`...), nunca como erro.

```ts
import { ScaleLib } from 'cq-scale';

const scale = ScaleLib.make({ model: 'toledo', port: 'COM3' }); // 'SIM:toledo' para testar sem balança

const reading = await scale.readStable();
reading.status;  // 'ok'
reading.kgText;  // '1.250'
reading.message; // 'Peso lido.'

await scale.close();
```

**[Guia completo do desenvolvedor →](docs/site/index.html)** (fonte: [`docs/site/src/`](docs/site/src/))

A entrada completa (`cq-scale`) é para Node 20+ e o processo principal do Electron. A entrada `cq-scale/protocol`
só interpreta os bytes e roda em qualquer JavaScript, inclusive no navegador.
Veja a página **Entrada protocol** do guia.

A entrada `cq-scale/web` é para o navegador (Chrome e Edge, Web Serial): a sessão completa (`readStable`, fila, Esc)
com a porta que o app pediu ao usuário.

```ts
import { makeWebSerialScale } from 'cq-scale/web';

const port = await navigator.serial.requestPort(); // precisa de clique do usuário
const scale = makeWebSerialScale(port, { model: 'toledo' }); // serial = padrão do modelo, troque em `serial`
const reading = await scale.readStable();
```

O navegador não tem paridade marca/espaço, 1,5 bit de parada nem XON/XOFF (`INVALID_CONFIG`) e só fala com porta serial
(nada de `TCP:`). Porta presa por outro programa dá `PORT_BUSY`.

---

## Instalação

O pacote não está no npm. Ele é instalado direto do GitHub, por versão:

```bash
gh auth setup-git   # uma vez só, para o npm conseguir ler o repositório privado
npm install github:rh-albergoni/cq-scale#semver:^1.0.0
npm install serialport   # só se for usar porta serial
```

Nenhuma dependência obrigatória. O `serialport` (12 ou 13) é peer opcional e só carrega quando uma porta serial abre.
Balança em rede (`TCP:`) e o simulador (`SIM:`) não precisam dele.
Sem ele, a abertura da serial falha com `DEPENDENCY_MISSING`.

No Electron, o binário do `serialport` precisa ficar fora do `asar` (`asarUnpack: ["**/node_modules/@serialport/**"]`).
Veja a página **Instalação** do guia.

---

## Desenvolvimento

```bash
npm install
npm run dist                     # gera o dist/, que vai comitado
npx vitest run tests/Unit        # testes de uma pasta (a suíte inteira roda no release)
python3 docs/site/build.py       # gera as tabelas e o docs/site/index.html
```

A demo em Electron fica em `tools/demo/` (veja o README dela).

## Release

A versão sai da tag (`v1.0.0`, `v1.0.1`...) e nunca é escrita à mão no `package.json`.
Mudança de byte no perfil `compat` é major. Fix, opção ou transporte novo é minor. O resto é patch.

```bash
bash scripts/release-local.sh --dry-run   # confere tudo e mostra a tag que sairia
bash scripts/release-local.sh [--minor|--major]
```

O script confere branch, identidade do git e árvore limpa, roda `npm ci`, a suíte inteira, o build e a doc,
e confere se o `dist/` e o `docs/site/index.html` comitados são iguais aos gerados.
Depois envia `master`, `production` e a tag num push só.
