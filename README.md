# Sintonia

Jogo de adivinhação de espectro para jogar com amigas num celular só, na horizontal.
A narradora sorteia um alvo escondido na roleta e dá uma dica; as outras pessoas
posicionam seus ponteiros tentando acertar onde ele está.

Feito com React, Tailwind CSS e Lucide Icons. Os sons são gerados com a Web Audio API.

## Modos

- **Dupla**: 2 pessoas, sem fim. Quem adivinha pontua; a narradora alterna a cada rodada.
- **Grupo**: 3 a 8 pessoas, até 20 pontos. Cada pessoa posiciona o próprio ponteiro
  colorido sem ver os palpites das outras; a narradora não pontua.
- **Times**: 2 times, até 20 pontos.

Pontuação: 4 no centro do alvo, 3 e 2 nas faixas ao lado, 0 fora.

Há 7 temas de cartas (o +18 começa desmarcado), o **Espectro Livre** para escrever ou
falar os lados na hora, e um editor para criar temas e cartas (salvos no navegador).

## Rodar

```bash
npm install
npm run dev
```

Para jogar no celular, conecte-o no mesmo Wi-Fi do computador e abra o endereço
"Network" que o comando mostra.

## Estrutura

- `src/game/` — lógica do jogo pura, sem interface (`engine.js`) e cartas (`themes.js`).
  Ver `src/game/README.md` para ligar num banco multiplayer.
- `src/audio/` — efeitos sonoros.
- `src/storage/` — salvamento local.
- `src/components/` e `src/screens/` — interface.
