// Regras da partida online, sem Firebase: node tests/online.mjs
import assert from 'node:assert/strict'
import { createOnlineGame, guesserUids, reduceOnline, revealAction, roundId, toPublic } from '../src/game/online.js'

const cards = Array.from({ length: 40 }, (_, i) => ({ left: `e${i}`, right: `d${i}`, themeId: 't' }))
const people = ['Ana', 'Bia', 'Carol', 'Duda'].map((name) => ({ uid: name.toLowerCase(), name }))
const start = (config, members = people) => createOnlineGame({ config, members, cards, gid: 'g', seed: 7 })
const toGuess = (s) => ['SPIN', 'SPIN_DONE', 'CLOSE_COVER'].reduce((x, type) => reduceOnline(x, { type }), s)
const play = (s, target, angles) => {
  const g = toGuess(s)
  const guesses = Object.fromEntries(Object.entries(angles).map(([u, a], t) => [u, { a, rid: roundId(g), t }]))
  return reduceOnline(g, revealAction(g, target, guesses))
}
const scores = (s) => (s.players ?? s.teams).map((p) => p.score)

// Quem não palpitou fica com 0; só a narradora leva o bônus.
let s = play(start({ mode: 'group' }), 90, { bia: 90, carol: 90 })
assert.deepEqual(scores(s), [3, 4, 4, 0])

// Uma só pessoa de três pontuou: sem maioria, sem bônus.
s = play(start({ mode: 'group' }), 90, { bia: 90, carol: 10, duda: 10 })
assert.deepEqual(scores(s), [0, 4, 0, 0])

// Dupla: só quem adivinha pontua, e a narradora alterna.
s = play(start({ mode: 'duo' }, people.slice(0, 2)), 90, { bia: 90 })
assert.deepEqual(scores(s), [0, 4])
s = reduceOnline(s, { type: 'NEXT_ROUND', away: [] })
assert.equal(s.narratorUid, 'bia')

// Times: vale a primeira confirmação, e a volta termina antes da vitória.
s = start({ mode: 'teams', goal: 20, teamNames: ['A', 'B'] })
assert.deepEqual(guesserUids(s), ['carol'])
for (let i = 0; i < 9; i++) s = reduceOnline(play(s, 90, { [guesserUids(s)[0]]: s.activeTeam ? 10 : 90 }), { type: 'NEXT_ROUND', away: [] })
assert.deepEqual(scores(s), [20, 0])
assert.notEqual(s.phase, 'gameover')
s = play(s, 90, { [guesserUids(s)[0]]: 10 })
assert.equal(s.winner, 0)

// O que vai para o banco não revela alvo nem palpites.
const pub = toPublic({ ...toGuess(start({ mode: 'group' })), target: 33 })
assert.equal(pub.target, 90)
assert.ok(!('guesses' in pub) && !('deck' in pub))

console.log('ok')
