// Operações da sala no banco. A lógica do jogo fica em src/game/online.js.
import { get, onDisconnect, onValue, ref, remove, runTransaction, serverTimestamp, set, update } from 'firebase/database'
import { db, signIn } from './firebase.js'
import { PHASES } from '../game/engine.js'
import { MAX_ROOM, createOnlineGame, drawTarget, fromPublic, makeCode, reduceOnline, revealAction, roundId, toPublic } from '../game/online.js'

const at = (code, path = '') => ref(db, `rooms/${code}${path && `/${path}`}`)

export class RoomError extends Error {}

const member = (name) => ({ name, joinedAt: serverTimestamp(), online: true })

export async function createRoom(name, config) {
  const uid = await signIn()
  for (let i = 0; i < 6; i++) {
    const code = makeCode()
    try {
      await set(at(code), {
        meta: { host: uid, createdAt: serverTimestamp() },
        config: JSON.stringify(config),
        members: { [uid]: member(name) },
      })
      return code
    } catch (e) {
      // Código em uso: as regras recusam. Tenta outro.
      if (!/permission/i.test(`${e.code} ${e.message}`)) throw e
    }
  }
  throw new RoomError('Não consegui criar a sala. Tente de novo.')
}

export async function joinRoom(code, name) {
  const uid = await signIn()
  const [meta, members] = await Promise.all([get(at(code, 'meta')), get(at(code, 'members'))])
  if (!meta.exists()) throw new RoomError('Não existe sala com esse código.')
  const all = members.val() ?? {}
  if (all[uid]) await update(at(code, `members/${uid}`), { name, online: true })
  else {
    if (Object.keys(all).length >= MAX_ROOM) throw new RoomError('Essa sala está cheia.')
    await set(at(code, `members/${uid}`), member(name))
  }
  return code
}

// Assina tudo o que é visível para todo mundo. `onChange` recebe pedaços.
export function watchRoom(code, uid, onChange, onGone) {
  const offs = []
  const watch = (path, map) =>
    offs.push(onValue(at(code, path), (s) => onChange(map(s.val())), () => onGone()))

  watch('meta', (meta) => ({ meta }))
  watch('config', (c) => ({ config: c ? JSON.parse(c) : null }))
  watch('members', (m) => ({
    members: Object.entries(m ?? {})
      .map(([id, x]) => ({ uid: id, ...x }))
      .sort((a, b) => a.joinedAt - b.joinedAt || (a.uid < b.uid ? -1 : 1)),
  }))
  watch('state', (s) => ({ state: s ? JSON.parse(s.json) : null }))
  watch('deck', (d) => ({ deck: d ? JSON.parse(d) : null }))
  watch('done', (done) => ({ done: done ?? {} }))
  watch('open', (open) => ({ open }))
  watch('live', (live) => ({ live }))

  // Presença: marca quem está com a sala aberta.
  const me = at(code, `members/${uid}/online`)
  offs.push(
    onValue(ref(db, '.info/connected'), (s) => {
      onChange({ connected: s.val() === true })
      if (s.val() !== true) return
      onDisconnect(me).set(false).catch(() => {})
      set(me, true).catch(() => {})
    }),
  )
  return () => offs.forEach((off) => off())
}

export async function goOffline(code, uid) {
  await onDisconnect(at(code, `members/${uid}/online`)).cancel().catch(() => {})
  await set(at(code, `members/${uid}/online`), false).catch(() => {})
}

export async function leaveRoom(code, uid) {
  await onDisconnect(at(code, `members/${uid}/online`)).cancel().catch(() => {})
  await remove(at(code, `members/${uid}`)).catch(() => {})
}

export const kick = (code, uid) => remove(at(code, `members/${uid}`))
export const setTeam = (code, uid, team) => set(at(code, `members/${uid}/team`), team)
export const setConfig = (code, config) => set(at(code, 'config'), JSON.stringify(config))
export const backToLobby = (code) => remove(at(code, 'state'))

const pack = (s) => ({ json: JSON.stringify(toPublic(s)), narrator: s.narratorUid, rid: roundId(s) })

export async function startGame(code, { config, members, cards, seed }) {
  const gid = Math.random().toString(36).slice(2, 8)
  const game = createOnlineGame({ config, members, cards, gid, seed })
  await set(at(code, 'deck'), JSON.stringify(game.deck))
  await set(at(code, 'state'), pack(game))
}

// Aplica a ação em transação. `rid` evita que um toque atrasado caia na rodada
// seguinte (ex.: duas pessoas apertando "Próxima rodada" juntas).
export function act(code, deck, rid, action) {
  return runTransaction(
    at(code, 'state'),
    (cur) => {
      if (!cur) return cur
      const state = fromPublic(JSON.parse(cur.json), deck)
      if (roundId(state) !== rid) return undefined
      const next = reduceOnline(state, action)
      return next === state ? undefined : pack(next)
    },
    { applyLocally: false },
  )
}

// ── Narradora ───────────────────────────────────────────────────────────────
export async function spin(code, deck, state) {
  await set(at(code, 'secret'), { a: drawTarget(state), rid: roundId(state) })
  return act(code, deck, roundId(state), { type: 'SPIN' })
}

export const watchSecret = (code, onTarget) =>
  onValue(at(code, 'secret'), (s) => onTarget(s.val()), () => onTarget(null))

// ── Palpites ────────────────────────────────────────────────────────────────
export async function sendGuess(code, uid, state, angle) {
  const rid = roundId(state)
  await set(at(code, `guesses/${uid}`), { a: angle, rid, t: serverTimestamp() })
  await set(at(code, `done/${uid}`), rid)
}

export const watchMyGuess = (code, uid, cb) => onValue(at(code, `guesses/${uid}`), (s) => cb(s.val()), () => cb(null))

export const sendLive = (code, uid, rid, angle) => set(at(code, 'live'), { a: angle, rid, by: uid }).catch(() => {})

// Libera a leitura do alvo e dos palpites desta rodada.
export const openRound = (code, rid) => set(at(code, 'open'), rid)

// Qualquer aparelho pode concluir a rodada; o primeiro vence e os outros
// desistem pela fase. Assim não trava se a narradora bloquear o celular.
export async function reveal(code, deck, state) {
  if (state.phase !== PHASES.GUESSING) return
  const [secret, guesses] = await Promise.all([get(at(code, 'secret')), get(at(code, 'guesses'))])
  if (secret.val()?.rid !== roundId(state)) return
  const action = revealAction(state, secret.val().a, guesses.val())
  if (action) await act(code, deck, roundId(state), action)
}

export { signIn }
