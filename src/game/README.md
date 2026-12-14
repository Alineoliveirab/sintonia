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
| `CONFIRM_GUESS` | guessing | dupla → reveal; grupo → bonus |
| `BONUS_CALL {side:'left'\|'right'}` | bonus | rival chuta o lado → reveal |
| `NEXT_ROUND` | reveal | nova carta, alterna médium/time |
| `SKIP_CARD` | ready/psychic | troca a carta |
| `SET_CARD {left,right}` | ready/psychic | espectro livre (vazio = em branco) |
| `END_GAME` | qualquer | → gameover |

## Para ligar num banco multiplayer
1. Crie a partida com `createGame(config)` e salve `state` num documento
   (Firestore, Supabase Realtime, etc.).
2. Troque `src/hooks/useGame.js` por um hook que:
   - assina o documento remoto e usa o estado recebido;
   - em `dispatch(action)`, roda `reduce(estadoAtual, action)` numa transação
     (ou numa Edge Function) e grava o resultado.
3. `SET_GUESS` dispara muitas vezes ao arrastar: mande com throttle (~10/s)
   ou só envie o valor final junto do `CONFIRM_GUESS`.
4. O alvo fica em `state.target`: num jogo online com telas separadas, filtre
   esse campo para quem não é o médium até a fase `reveal`.
