# Demo do cq-scale

Programa para descobrir e testar uma balança no balcão. Escolhe o modelo e a porta, lê o peso e mostra a resposta crua.
Ajuda a achar o modelo de uma balança desconhecida e tem um simulador para usar sem balança.

## Usar

Windows: abra o `cq-scale-demo-<versão>.exe`. Não precisa instalar.
Na primeira vez o Windows mostra o aviso do SmartScreen porque o programa não é assinado. Clique em "Mais informações" e depois em "Executar assim mesmo".

1. Escolha o modelo. A velocidade, os bits, a paridade e o fluxo mudam para o padrão dele. "Voltar ao padrão" refaz isso.
   Genérica e Marte pedem também onde o peso fica no texto ("Início do peso" e "Tamanho", padrão 2 e 5).
2. Escolha a porta na lista (o botão ↻ procura de novo) ou digite.
3. Aperte Enter para ler o peso. "Ler estável" espera o peso parar. "Monitorar" lê sem parar, Esc para.

O status aparece em texto e cor. A mensagem embaixo do peso é a mesma que o PDV vai mostrar.

Portas aceitas:

| Porta | Exemplo |
|---|---|
| Serial no Windows | `COM3` |
| Serial acima da COM9 | `\\.\COM10` (ou só `COM10`) |
| Serial no Linux | `/dev/ttyUSB0` |
| Rede | `TCP:192.168.0.50:4001` |
| Simulador | `SIM:toledo` (na demo é o botão "Simulador") |

### Não sei o modelo da balança

1. Leia o peso com qualquer modelo parecido e a velocidade do manual.
2. Com uma resposta na tela, clique em "Testar modelos parecidos". A demo lê a mesma resposta com os 40 modelos e lista os que entendem. Nada vai para a balança.
3. Clique em "Usar" no modelo certo e leia de novo para conferir.

"Comparar perfis" mostra a mesma resposta lida pelo perfil Compatível (igual ao sistema antigo) e pelo Recomendado (o que o PDV usa).

### Simulador

Uma balança de mentira responde como o modelo escolhido. Dá para mudar o peso, o estado (estável, instável, negativo, sobrecarga, não pronta) e o jeito de responder (quadro pela metade, sem resposta, lixo, em pedaços).
"Vai responder" mostra os bytes que ela vai mandar. Mudar o estado vale na hora, até no meio do "Ler estável".

### Problemas comuns

| O que aparece | O que fazer |
|---|---|
| Porta em uso por outro programa | Feche o outro programa (PDV, outro teste) e tente de novo |
| Sem resposta | Confira o cabo, se a balança está ligada e a velocidade. Balança contínua manda sozinha, balança sob demanda precisa do pedido certo do modelo |
| Inválido ou bytes estranhos | Velocidade ou paridade erradas. Tente "Voltar ao padrão" ou "Testar modelos parecidos" |

A porta fecha quando a demo fecha.

## Desenvolver

```sh
npm run dist       # na raiz do repositório, gera o dist/ que a demo usa
cd tools/demo
npm install
npm start          # abre a demo usando o dist/ do repositório
npm run exe        # gera release/cq-scale-demo-<versão>.exe (roda no Linux, sem wine)
npm run appimage   # gera o AppImage para Linux
```

A demo é um projeto separado. O Electron não entra nas dependências do pacote.
