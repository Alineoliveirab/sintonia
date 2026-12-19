import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as room from './room.js'
import { PHASES } from '../game/engine.js'
import { everyoneGuessed, fromPublic, isNarrator, roundId } from '../game/online.js'

const EMPTY = { meta: undefined, config: null, members: null, state: undefined, deck: null, done: {}, open: null, live: null, connected: true }

// Estado da sala + ações. `uid` null enquanto entra.
export function useRoom(code) {
  const [uid, setUid] = useState(null)
  const [data, setData] = useState(EMPTY)
  const [gone, setGone] = useState(false)
  const [secret, setSecret] = useState(null)
  const [myGuess, setMyGuess] = useState(null)

  useEffect(() => {
    let off = () => {}
    let dead = false
    room.signIn().then((id) => {
      if (dead) return
      setUid(id)
      off = room.watchRoom(code, id, (patch) => setData((d) => ({ ...d, ...patch })), () => setGone(true))
    }, () => setGone(true))
    return () => {
      dead = true
      off()
    }
  }, [code])

  // Não deixa a tela apagar: celular bloqueado cai da sala.
  useEffect(() => {
    let lock = null
    const ask = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock?.request('screen')
      } catch {
        /* navegador recusou */
      }
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      document.removeEventListener('visibilitychange', ask)
      lock?.release?.().catch(() => {})
    }
  }, [])

  const game = useMemo(() => (data.state ? fromPublic(data.state, data.deck) : null), [data.state, data.deck])
  const rid = game ? roundId(game) : null
  const narrating = !!game && !!uid && isNarrator(game, uid)

  useEffect(() => {
    setSecret(null)
    if (!narrating) return
    return room.watchSecret(code, setSecret)
  }, [code, rid, narrating])

  useEffect(() => {
    if (!uid) return
    return room.watchMyGuess(code, uid, setMyGuess)
  }, [code, uid])

  const doneUids = useMemo(() => Object.keys(data.done).filter((u) => data.done[u] === rid), [data.done, rid])
  const guessing = game?.phase === PHASES.GUESSING

  useEffect(() => {
    if (guessing && data.open !== rid && everyoneGuessed(game, doneUids)) room.openRound(code, rid).catch(() => {})
  }, [code, guessing, data.open, rid, doneUids, game])

  // Rodada liberada: conclui (com nova tentativa se a rede falhar).
  useEffect(() => {
    if (!guessing || data.open !== rid) return
    const go = () => room.reveal(code, game.deck, game).catch(() => {})
    go()
    const t = setInterval(go, 2500)
    return () => clearInterval(t)
  }, [code, guessing, data.open, rid, game])

  const away = useMemo(() => {
    const online = new Set((data.members ?? []).filter((m) => m.online).map((m) => m.uid))
    return { has: (u) => !online.has(u) }
  }, [data.members])

  // Se quem criou a sala sair, a primeira pessoa conectada assume.
  const hostUid = useMemo(() => {
    const on = (data.members ?? []).filter((m) => m.online)
    return on.some((m) => m.uid === data.meta?.host) ? data.meta.host : on[0]?.uid
  }, [data.members, data.meta])

  const gameRef = useRef(game)
  gameRef.current = game
  const dispatch = useCallback(
    (action) => {
      const g = gameRef.current
      if (!g) return
      if (action.type === 'SPIN') return room.spin(code, g.deck, g).catch(() => {})
      return room.act(code, g.deck, roundId(g), action).catch(() => {})
    },
    [code],
  )

  return {
    code,
    uid,
    ...data,
    game,
    rid,
    gone,
    narrating,
    target: secret?.rid === rid ? secret.a : null,
    myGuess: myGuess?.rid === rid ? myGuess.a : null,
    doneUids,
    away,
    hostUid,
    isHost: !!uid && hostUid === uid,
    dispatch,
  }
}
