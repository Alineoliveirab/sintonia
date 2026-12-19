// ─────────────────────────────────────────────────────────────────────────────
// ENGINE DO JOGO — lógica pura, sem React, sem DOM, sem áudio.
//
// Tudo é feito por ações serializáveis ({ type, ...payload }) aplicadas por
// `reduce(state, action)`. A aleatoriedade vem de `state.seed`, então o reducer
// é determinístico. Para multiplayer basta guardar `state` num banco e aplicar
// as ações de cada cliente com `reduce`. Ver src/game/README.md.
// ─────────────────────────────────────────────────────────────────────────────

import { nextRandom, shuffle } from './rng.js'

// Dial: 0° = extremo esquerdo, 180° = extremo direito.
export const DIAL_MIN = 0
export const DIAL_MAX = 180

// Faixas de pontuação: cada faixa tem 7° de largura → alvo total de 35°.
export const BAND_WIDTH = 7
export const SCORE_BANDS = [
  { points: 4, halfWidth: BAND_WIDTH / 2 },
  { points: 3, halfWidth: BAND_WIDTH * 1.5 },
  { points: 2, halfWidth: BAND_WIDTH * 2.5 },
]
const TARGET_MARGIN = SCORE_BANDS[SCORE_BANDS.length - 1].halfWidth

export const WIN_SCORE = 20
export const MIN_GROUP = 3
export const MAX_GROUP = 8

// Modo times: quantidade de times e metas que dá para escolher.
export const MIN_TEAMS = 2
export const MAX_TEAMS = 5
export const TEAM_GOALS = [20, 25, 30]
export const DEFAULT_TEAM_GOAL = 30

// Pontos da narradora no modo grupo (não se somam: vale o maior).
export const NARRATOR_POINTS = { majorityHit: 1, majorityBullseye: 3 }

// Cor do ponteiro de cada pessoa (na ordem de cadastro).
export const PLAYER_COLORS = ['#d63b2a', '#7b4fe0', '#2b7de9', '#e04fa0', '#2fa85a', '#f08a1c', '#00a5b8', '#8a6a55']
export const TEAM_COLORS = ['#d63b2a', '#2b7de9', '#2fa85a', '#f08a1c', '#7b4fe0']

export const PHASES = {
  READY: 'ready', //         carta na mesa, tampa fechada → "Girar e Abrir"
  SPINNING: 'spinning', //   roda girando (animação na UI)
  PSYCHIC: 'psychic', //     tampa aberta, narradora vê o alvo → "Fechar Roleta"
  GUESSING: 'guessing', //   tampa fechada, cada pessoa posiciona seu ponteiro
  REVEAL: 'reveal', //       tampa aberta, pontos somados → "Próxima Rodada"
  GAME_OVER: 'gameover',
}

// duo   = 2 pessoas, infinito, pontos individuais
// group = 3+ pessoas, cada uma com seu ponteiro, até 20 pontos
// teams = 2 a 5 times, um ponteiro por vez, até a meta escolhida (20/25/30)
export const MODES = { DUO: 'duo', GROUP: 'group', TEAMS: 'teams' }

export function usesPlayers(state) {
  return state.mode === MODES.DUO || state.mode === MODES.GROUP
}

// ── Pontuação ───────────────────────────────────────────────────────────────
export function scoreFor(guess, target) {
  const d = Math.abs(guess - target)
  for (const band of SCORE_BANDS) if (d <= band.halfWidth) return band.points
  return 0
}

// Maioria = mais da metade de quem adivinhou.
export function narratorPoints(results) {
  const majority = (n) => n > results.length / 2
  if (majority(results.filter((r) => r.points === 4).length)) return NARRATOR_POINTS.majorityBullseye
  if (majority(results.filter((r) => r.points > 0).length)) return NARRATOR_POINTS.majorityHit
  return 0
}

export const defaultTeamName = (i) => `Time ${String.fromCharCode(65 + i)}`

export function clampAngle(a) {
  return Math.min(DIAL_MAX, Math.max(DIAL_MIN, a))
}

// ── Estado inicial ──────────────────────────────────────────────────────────
/**
 * @param {object} config
 * @param {'duo'|'group'|'teams'} config.mode
 * @param {string[]} config.names  nomes das pessoas (duo/grupo) ou dos times (2 a 5)
 * @param {{left:string,right:string,themeId:string}[]} config.cards
 * @param {number} config.seed
 * @param {number} [config.winScore]  meta do modo times (uma de TEAM_GOALS)
 */
export function createGame({ mode, names, cards, seed, winScore }) {
  const [deck, s1] = shuffle(cards, seed)
  const base = {
    version: 2,
    mode,
    phase: PHASES.READY,
    seed: s1,
    deck,
    deckIndex: 0,
    card: deck[0] ?? blankCard(),
    target: 90,
    guess: 90,
    round: 1,
    result: null,
    history: [],
    winner: null,
    winScore: goalFor(mode, winScore),
  }

  if (mode === MODES.TEAMS) {
    return {
      ...base,
      teams: names.slice(0, MAX_TEAMS).map((n, i) => ({ name: n?.trim() || defaultTeamName(i), score: 0 })),
      activeTeam: 0,
    }
  }

  const players = names.map((n, i) => ({
    name: n?.trim() || `Pessoa ${i + 1}`,
    score: 0,
    color: PLAYER_COLORS[i % PLAYER_COLORS.length],
  }))
  return { ...base, players, narrator: 0, guessStep: 0, guesses: {} }
}

function goalFor(mode, winScore) {
  if (mode === MODES.DUO) return null
  if (mode === MODES.GROUP) return WIN_SCORE
  return TEAM_GOALS.includes(winScore) ? winScore : DEFAULT_TEAM_GOAL
}

export function blankCard() {
  return { left: '', right: '', themeId: 'livre', blank: true }
}

// Quem adivinha nesta rodada, na ordem (começa por quem vem depois da narradora).
export function guessOrder(state) {
  if (!usesPlayers(state)) return []
  const n = state.players.length
  return Array.from({ length: n - 1 }, (_, i) => (state.narrator + 1 + i) % n)
}

export function currentGuesser(state) {
  return guessOrder(state)[state.guessStep] ?? null
}

// ── Reducer ─────────────────────────────────────────────────────────────────
export function reduce(state, action) {
  switch (action.type) {
    case 'SPIN': {
      if (state.phase !== PHASES.READY) return state
      const [v, seed] = nextRandom(state.seed)
      const target = TARGET_MARGIN + v * (DIAL_MAX - 2 * TARGET_MARGIN)
      return { ...state, seed, target: round1(target), phase: PHASES.SPINNING }
    }

    case 'SPIN_DONE':
      if (state.phase !== PHASES.SPINNING) return state
      return { ...state, phase: PHASES.PSYCHIC }

    case 'CLOSE_COVER':
      if (state.phase !== PHASES.PSYCHIC) return state
      return { ...state, phase: PHASES.GUESSING, guess: 90, guessStep: 0, guesses: {} }

    case 'SET_GUESS':
      if (state.phase !== PHASES.GUESSING) return state
      return { ...state, guess: round1(clampAngle(action.angle)) }

    case 'CONFIRM_GUESS': {
      if (state.phase !== PHASES.GUESSING) return state
      if (!usesPlayers(state)) return resolveTeams(state)
      const who = currentGuesser(state)
      const guesses = { ...state.guesses, [who]: state.guess }
      const next = { ...state, guesses }
      if (state.guessStep + 1 < guessOrder(state).length) {
        return { ...next, guessStep: state.guessStep + 1, guess: 90 }
      }
      return resolvePlayers(next)
    }

    // Salas online: todas palpitam ao mesmo tempo e o resultado chega de uma vez.
    // guesses = { [índice da pessoa]: ângulo } (dupla/grupo) ou angle (times).
    case 'REVEAL': {
      if (state.phase !== PHASES.GUESSING) return state
      const base = { ...state, target: action.target }
      if (!usesPlayers(state)) return resolveTeams({ ...base, guess: action.angle })
      return resolvePlayers({ ...base, guesses: action.guesses })
    }

    // Pula a vez sem pontuar (ex.: a narradora caiu da sala).
    case 'SKIP_TURN': {
      if (state.phase === PHASES.REVEAL || state.phase === PHASES.GAME_OVER) return state
      if (!usesPlayers(state) && state.activeTeam === state.teams.length - 1) {
        const winner = checkWinner(state.teams, state.winScore)
        if (winner != null) return { ...state, winner, result: null, phase: PHASES.GAME_OVER }
      }
      return advanceRound(state)
    }

    case 'NEXT_ROUND': {
      if (state.phase !== PHASES.REVEAL) return state
      if (state.winner != null) return { ...state, phase: PHASES.GAME_OVER }
      return advanceRound(state)
    }

    // Troca a carta antes de girar ou enquanto a narradora pensa.
    case 'SKIP_CARD':
      if (!canEditCard(state)) return state
      return { ...state, ...drawCard(state) }

    // Espectro livre / em branco / carta escrita na hora.
    case 'SET_CARD': {
      if (!canEditCard(state)) return state
      const left = (action.left ?? '').trim()
      const right = (action.right ?? '').trim()
      return { ...state, card: { left, right, themeId: 'livre', blank: !left && !right } }
    }

    case 'END_GAME':
      return { ...state, phase: PHASES.GAME_OVER }

    default:
      return state
  }
}

export function canEditCard(state) {
  return state.phase === PHASES.READY || state.phase === PHASES.PSYCHIC
}

// A narradora pode reabrir a roleta para rever o alvo até o primeiro palpite
// ser confirmado. Espiar é só visual: não muda o estado da partida.
export function canPeek(state) {
  return state.phase === PHASES.GUESSING && (!usesPlayers(state) || state.guessStep === 0)
}

// Alguém já bateu a meta, mas ainda há times para jogar nesta volta.
export function isLastLap(state) {
  if (state.mode !== MODES.TEAMS || state.winner != null) return false
  const played = state.phase === PHASES.REVEAL ? state.activeTeam + 1 : state.activeTeam
  const midLap = played > 0 && played < state.teams.length
  return midLap && state.teams.some((t) => t.score >= state.winScore)
}

// ── Internos ────────────────────────────────────────────────────────────────
function resolvePlayers(state) {
  // Quem não chegou a palpitar (caiu da sala) fica de fora da conta.
  const answered = guessOrder(state).filter((i) => state.guesses[i] != null)
  const results = answered.map((i) => {
    const angle = state.guesses[i]
    return { player: i, angle, points: scoreFor(angle, state.target) }
  })
  const bonus = state.mode === MODES.GROUP ? narratorPoints(results) : null
  const players = state.players.map((p, i) => {
    const r = results.find((x) => x.player === i)
    return { ...p, score: p.score + (r ? r.points : i === state.narrator ? bonus ?? 0 : 0) }
  })
  const winner = checkWinner(players, state.winScore)
  return {
    ...state,
    phase: PHASES.REVEAL,
    players,
    winner,
    result: { guesses: results, best: Math.max(0, ...results.map((r) => r.points)), narratorPoints: bonus, winner },
    history: [
      ...state.history,
      { round: state.round, card: state.card, target: state.target, narrator: state.narrator, narratorPoints: bonus, guesses: results },
    ],
  }
}

function resolveTeams(state) {
  const points = scoreFor(state.guess, state.target)
  const teams = state.teams.map((t, i) => (i === state.activeTeam ? { ...t, score: t.score + points } : t))
  // Só decide no fim da volta, para todos os times jogarem o mesmo número de vezes.
  const lapOver = state.activeTeam === teams.length - 1
  const winner = lapOver ? checkWinner(teams, state.winScore) : null
  const results = [{ team: state.activeTeam, angle: state.guess, points }]
  return {
    ...state,
    phase: PHASES.REVEAL,
    teams,
    winner,
    result: { guesses: results, best: points, winner },
    history: [...state.history, { round: state.round, card: state.card, target: state.target, guesses: results }],
  }
}

// Vence quem tiver mais pontos entre quem passou da meta; empate → segue o jogo.
function checkWinner(list, winScore) {
  if (!winScore) return null
  const top = Math.max(...list.map((x) => x.score))
  if (top < winScore) return null
  const leaders = list.map((x, i) => (x.score === top ? i : -1)).filter((i) => i >= 0)
  return leaders.length === 1 ? leaders[0] : null
}

function advanceRound(state) {
  const base = {
    ...state,
    ...drawCard(state),
    phase: PHASES.READY,
    round: state.round + 1,
    guess: 90,
    result: null,
  }
  if (usesPlayers(state)) {
    return { ...base, narrator: (state.narrator + 1) % state.players.length, guessStep: 0, guesses: {} }
  }
  return { ...base, activeTeam: (state.activeTeam + 1) % state.teams.length }
}

function drawCard(state) {
  if (state.deck.length === 0) return { card: blankCard() }
  let { deck, deckIndex, seed } = state
  deckIndex += 1
  if (deckIndex >= deck.length) {
    ;[deck, seed] = shuffle(deck, seed)
    deckIndex = 0
  }
  return { deck, deckIndex, seed, card: deck[deckIndex] }
}

function round1(n) {
  return Math.round(n * 10) / 10
}

// ── Seletores úteis para a UI ───────────────────────────────────────────────
export function isCoverOpen(phase) {
  return phase === PHASES.PSYCHIC || phase === PHASES.REVEAL || phase === PHASES.GAME_OVER
}

export function roundsPlayed(state) {
  return state.history.length
}

// Ranking (pessoas ou times) do maior para o menor.
export function standings(state) {
  const list = usesPlayers(state) ? state.players : state.teams
  return list.map((x, i) => ({ ...x, index: i })).sort((a, b) => b.score - a.score)
}
