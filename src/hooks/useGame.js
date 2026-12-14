import { useCallback, useEffect, useReducer } from 'react'
import { createGame, reduce } from '../game/engine.js'
import { randomSeed } from '../game/rng.js'
import { loadGame, saveGame } from '../storage/local.js'

// Ponte entre a engine pura e o React. Para multiplayer, troque este hook por
// um que envie `dispatch(action)` ao servidor e escute o estado remoto.

function root(state, action) {
  if (action.type === '__LOAD') return action.state
  if (action.type === '__CLEAR') return null
  if (!state) return state
  return reduce(state, action)
}

export function useGame() {
  const [state, dispatch] = useReducer(root, undefined, () => {
    const saved = loadGame()
    return saved?.version === 2 ? saved : null
  })

  useEffect(() => {
    saveGame(state)
  }, [state])

  const start = useCallback((config) => {
    dispatch({ type: '__LOAD', state: createGame({ ...config, seed: randomSeed() }) })
  }, [])

  const clear = useCallback(() => dispatch({ type: '__CLEAR' }), [])

  return { state, dispatch, start, clear }
}
