# Sintonia

Jogo de adivinhação de espectro para jogar com amigas, num celular só ou cada uma no seu.
**Jogar: https://alineoliveirab.github.io/sintonia/**

A narradora sorteia um alvo escondido na roleta e dá uma dica; as outras pessoas
posicionam seus ponteiros tentando acertar onde ele está.

Feito com React, Tailwind CSS e Lucide Icons. Os sons são gerados com a Web Audio API.

## Onde jogar

- **Uma única tela**: todo mundo no mesmo aparelho, passando de mão em mão.
- **Criar / entrar em sala**: cada pessoa no próprio aparelho, com um código de 4 letras
  ou o link do convite. Todas palpitam ao mesmo tempo, a narradora pode escrever a dica, e
  quem cair volta com os pontos guardados.

## Modos

- **Dupla**: 2 pessoas, sem fim. Quem adivinha pontua; a narradora alterna a cada rodada.
- **Grupo**: 3 a 8 pessoas, até 20 pontos. Cada pessoa posiciona o próprio ponteiro
  colorido sem ver os palpites das outras. A narradora ganha +1 se a maioria pontuar, ou
  +3 se a maioria acertar o 4 (maioria = mais da metade de quem adivinhou).
- **Times**: 2 a 5 times, até 20, 25 ou 30 pontos. Uma pessoa do time dá a dica e o resto
  entra em acordo sobre o palpite. A volta termina antes de sair quem venceu.

Esqueceu o alvo? Puxe a alça "Rever alvo" e a tampa abre acompanhando o dedo; ao soltar,
ela fecha. Numa tela só, funciona até o
primeiro palpite ser confirmado; na sala, a narradora pode rever até a roleta abrir.

Pontuação: 4 no centro do alvo, 3 e 2 nas faixas ao lado, 0 fora.

Há 7 temas de cartas (o +18 começa desmarcado), o **Espectro Livre** para escrever ou
falar os lados na hora, e um editor para criar temas e criar, excluir ou restaurar cartas (salvo no navegador).

## Rodar

```bash
npm install
npm run dev
```

Para jogar no celular, conecte-o no mesmo Wi-Fi do computador e abra o endereço
"Network" que o comando mostra.

## Salas (Firebase)

As salas usam o Realtime Database e o login anônimo do Firebase, no plano gratuito.
O alvo e os palpites ficam protegidos pelas regras em `database.rules.json`: ninguém
consegue ler antes de a roleta abrir.

```bash
npm run emulators            # simulador local (precisa de Java), usado pelo npm run dev
npm test                     # regras da partida online
npm run test:rules           # regras de segurança, com o simulador ligado
npm run dev -- --mode real   # desenvolvimento usando o banco de verdade
```

Em desenvolvimento, `?eu=1`, `?eu=2`… simulam aparelhos diferentes no mesmo navegador.
Depois de mudar as regras: `npx firebase-tools deploy --only database --project sintonia-jogo-32658`.

## Estrutura

- `src/game/` — lógica do jogo pura, sem interface (`engine.js`) e cartas (`themes.js`).
  `online.js` adapta a engine para as salas. Ver `src/game/README.md`.
- `src/online/` — salas: conexão com o Firebase e telas.
- `src/audio/` — efeitos sonoros.
- `src/storage/` — salvamento local.
- `src/components/` e `src/screens/` — interface.
