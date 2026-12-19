// ─────────────────────────────────────────────────────────────────────────────
// Camada pura das salas online: liga os usuários (uid) à engine, sem Firebase.
// O estado público nunca leva o alvo nem os palpites antes da hora.
// ─────────────────────────────────────────────────────────────────────────────

import { MAX_GROUP, MIN_GROUP, MODES, PHASES, createGame, guessOrder, reduce, usesPlayers } from './engine.js'
import { randomSeed } from './rng.js'

export const MIN_PER_TEAM = 2
export const MAX_ROOM = 20

// Só consoantes: evita formar palavras e confundir O/0 ou I/1.
const CODE_LETTERS = 'BCDFGHJKMNPQRSTVWXZ'
export const CODE_LENGTH = 4
export function makeCode() {
  return Array.from({ length: CODE_LENGTH }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('')
}
export const cleanCode = (t) => t.toUpperCase().replace(/[^A-Z]/g, '').slice(0, CODE_LENGTH)

// members: [{ uid, name, team, online }] em ordem de chegada
export const teamOf = (member, index, teamCount) =>
  Number.isInteger(member.team) && member.team < teamCount ? member.team : index % teamCount

// O que falta para poder começar (null = pode).
export function startProblem(config, members) {
  const n = members.length
  if (config.mode === MODES.DUO) return n === 2 ? null : n < 2 ? 'Falta 1 pessoa para jogar em dupla.' : 'A dupla é só para 2 pessoas. Escolha Grupo ou Times.'
  if (config.mode === MODES.GROUP) {
    if (n < MIN_GROUP) return `O grupo precisa de pelo menos ${MIN_GROUP} pessoas.`
    if (n > MAX_GROUP) return `O grupo vai até ${MAX_GROUP} pessoas. Com mais gente, joguem em times.`
    return null
  }
  const count = config.teamNames.length
  const sizes = Array(count).fill(0)
  members.forEach((m, i) => sizes[teamOf(m, i, count)]++)
  return sizes.every((x) => x >= MIN_PER_TEAM) ? null : `Cada time precisa de pelo menos ${MIN_PER_TEAM} pessoas.`
}

export function createOnlineGame({ config, members, cards, gid, seed }) {
  const teams = config.mode === MODES.TEAMS
  const state = createGame({
    mode: config.mode,
    names: teams ? config.teamNames : members.map((m) => m.name),
    cards,
    seed,
    winScore: config.goal,
  })
  if (teams) {
    state.teams = state.teams.map((t, ti) => ({
      ...t,
      members: members.filter((m, i) => teamOf(m, i, state.teams.length) === ti).map(({ uid, name }) => ({ uid, name })),
    }))
  } else {
    state.players = state.players.map((p, i) => ({ ...p, uid: members[i].uid }))
  }
  return beginTurn({ ...state, gid, hint: '' }, [])
}

// Identifica a rodada: alvo, palpites e confirmações só valem para o seu rid.
export const roundId = (s) => `${s.gid}-${s.round}`

// Escolhe quem narra, pulando quem está fora da sala.
function beginTurn(state, away) {
  if (usesPlayers(state)) {
    const n = state.players.length
    for (let k = 0; k < n; k++) {
      const i = (state.narrator + k) % n
      if (!away.includes(state.players[i].uid)) return { ...state, narrator: i, narratorUid: state.players[i].uid, hint: '' }
    }
    return { ...state, narratorUid: state.players[state.narrator].uid, hint: '' }
  }
  const { members } = state.teams[state.activeTeam]
  const lap = Math.floor((state.round - 1) / state.teams.length)
  const order = members.map((_, k) => members[(lap + k) % members.length])
  const who = order.find((m) => !away.includes(m.uid)) ?? order[0]
  return { ...state, narratorUid: who.uid, hint: '' }
}

// Aplica uma ação da engine e prepara a rodada seguinte quando ela muda.
export function reduceOnline(state, action) {
  if (action.type === 'CLOSE_COVER') {
    const next = reduce(state, action)
    return next === state ? state : { ...next, hint: (action.hint ?? '').trim().slice(0, 80) }
  }
  const next = reduce(state, action)
  return next.round !== state.round ? beginTurn(next, action.away ?? []) : next
}

// O alvo é sorteado no aparelho da narradora, com semente própria: assim não dá
// para prever pelo estado público.
export function drawTarget(state) {
  return reduce({ ...state, seed: randomSeed() }, { type: 'SPIN' }).target
}

export const isNarrator = (s, uid) => s.narratorUid === uid

// Quem pode palpitar nesta rodada.
export function guesserUids(s) {
  if (usesPlayers(s)) return guessOrder(s).map((i) => s.players[i].uid)
  return s.teams[s.activeTeam].members.map((m) => m.uid).filter((u) => u !== s.narratorUid)
}

export const isInGame = (s, uid) =>
  usesPlayers(s) ? s.players.some((p) => p.uid === uid) : s.teams.some((t) => t.members.some((m) => m.uid === uid))

export function personName(s, uid) {
  const all = usesPlayers(s) ? s.players : s.teams.flatMap((t) => t.members)
  return all.find((p) => p.uid === uid)?.name ?? '?'
}

// Todas confirmaram? No modo times basta uma pessoa confirmar pelo time.
export function everyoneGuessed(s, doneUids) {
  const g = guesserUids(s)
  return usesPlayers(s) ? g.every((u) => doneUids.includes(u)) : g.some((u) => doneUids.includes(u))
}

// guesses: { uid: { a, rid, t } } como está no banco
export function revealAction(s, target, guesses) {
  const rid = roundId(s)
  const valid = guesserUids(s).filter((u) => guesses?.[u]?.rid === rid)
  if (!valid.length) return null
  if (usesPlayers(s)) {
    const byIndex = {}
    valid.forEach((u) => (byIndex[s.players.findIndex((p) => p.uid === u)] = guesses[u].a))
    return { type: 'REVEAL', target, guesses: byIndex }
  }
  // Se duas pessoas do time confirmarem juntas, vale a primeira.
  const first = valid.sort((a, b) => guesses[a].t - guesses[b].t)[0]
  return { type: 'REVEAL', target, angle: guesses[first].a }
}

// Versão que vai para o banco: sem baralho, sem alvo e sem palpites escondidos.
export function toPublic(s) {
  const shown = s.phase === PHASES.REVEAL || s.phase === PHASES.GAME_OVER
  const { deck, guesses, ...rest } = s
  return { ...rest, guess: 90, target: shown ? s.target : 90, history: s.history.map(() => 0) }
}

export const fromPublic = (pub, deck) => ({ ...pub, deck: deck ?? [], guesses: {} })
