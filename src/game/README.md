# Engine do jogo (lógica pura)

`engine.js` não conhece React, DOM nem áudio. Toda a partida é um objeto JSON
(`state`) transformado por ações serializáveis via `reduce(state, action)`.
A aleatoriedade (posição do alvo, embaralhar cartas) sai de `state.seed`, então
o mesmo estado + mesma ação dá sempre o mesmo resultado.

## Ações
| Ação | Fase exigida | Efeito |
|---|---|---|
| `SPIN` | ready | sorteia o alvo → spinning |
| `SPIN_DONE` | spinning | fim da animação → psychic (tampa aberta) |
| `CLOSE_COVER` | psychic | fecha tampa → guessing |
| `SET_GUESS {angle}` | guessing | move o ponteiro (0–180) |
| `CONFIRM_GUESS` | guessing | passa para a próxima pessoa; no último palpite (ou no do time) → reveal |
| `NEXT_ROUND` | reveal | nova carta, alterna narradora/time |
| `SKIP_CARD` | ready/psychic | troca a carta |
| `SET_CARD {left,right}` | ready/psychic | espectro livre (vazio = em branco) |
| `REVEAL {target, guesses \| angle}` | guessing | online: fecha a rodada com todos os palpites |
| `SKIP_TURN` | antes do reveal | online: pula a vez sem pontuar |
| `END_GAME` | qualquer | → gameover |

## Regras de pontuação
- Grupo: `narratorPoints(results)` dá +1 se a maioria pontuou e +3 se a maioria acertou o 4.
- Times: `winScore` é 20, 25 ou 30, e a vitória só é checada no fim da volta.
- `canPeek(state)` diz quando a narradora pode reabrir a tampa (só visual, sem ação).

## Salas online
`online.js` liga os usuários (`uid`) à engine, também sem conhecer o Firebase:
- cada rodada tem um `rid` (`gid-rodada`); alvo, palpites e confirmações só valem para ele;
- `toPublic` tira do estado o baralho, o alvo e os palpites antes de gravar;
- quando todas confirmam, qualquer aparelho lê o alvo e os palpites e aplica `REVEAL`;
- `SKIP_TURN` pula a vez sem pontuar (a narradora caiu).

A gravação no banco fica em `src/online/room.js`.
