// Testa as regras do banco no simulador: ninguém espia alvo nem palpite alheio.
// Rode `npm run emulators` em outro terminal e depois `npm run test:rules`.
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth'
import { connectDatabaseEmulator, get, getDatabase, ref, remove, serverTimestamp, set } from 'firebase/database'

async function client(name) {
  const app = initializeApp({ apiKey: 'demo', projectId: 'demo-sintonia', databaseURL: 'http://localhost:9000?ns=demo-sintonia-default-rtdb' }, name)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getDatabase(app)
  connectDatabaseEmulator(db, '127.0.0.1', 9000)
  const u = (await signInAnonymously(auth)).user.uid
  const at = (p) => ref(db, `rooms/${p}`)
  return { u, set: (p, v) => set(at(p), v), get: (p) => get(at(p)), rm: (p) => remove(at(p)) }
}

let bad = 0
const run = async (p) => p.then(() => true, () => false)
const check = async (want, name, p) => {
  const ok = (await run(p)) === want
  if (!ok) bad++
  console.log(ok ? 'ok   ' : 'FALHA', want ? 'permite:' : 'nega:   ', name)
}
const yes = (n, p) => check(true, n, p)
const no = (n, p) => check(false, n, p)

const [h, b, c, x] = await Promise.all(['h', 'b', 'c', 'x'].map(client))
const R = Array.from({ length: 4 }, () => 'BCDFGHJKLMNP'[Math.floor(Math.random() * 12)]).join('')
const person = (n) => ({ name: n, joinedAt: serverTimestamp(), online: true })
const room = (u) => ({ meta: { host: u, createdAt: serverTimestamp() }, config: '{}', members: { [u]: person('H') } })
const guess = (rid) => ({ a: 30, rid, t: serverTimestamp() })

await no('entrar em sala inexistente', b.set(`${R}/members/${b.u}`, person('B')))
await yes('criar sala', h.set(R, room(h.u)))
await no('tomar sala existente', x.set(R, room(x.u)))
await yes('B entrar', b.set(`${R}/members/${b.u}`, person('B')))
await yes('C entrar', c.set(`${R}/members/${c.u}`, person('C')))
await no('nome gigante', c.set(`${R}/members/${c.u}/name`, 'x'.repeat(40)))
await yes('gravar estado', h.set(`${R}/state`, { json: '{}', narrator: h.u, rid: 'g-1' }))
await no('quem é de fora ler o estado', x.get(`${R}/state`))
await no('listar salas', x.get(''))
await no('B gravar alvo', b.set(`${R}/secret`, { a: 1, rid: 'g-1' }))
await yes('narradora gravar alvo', h.set(`${R}/secret`, { a: 40, rid: 'g-1' }))
await yes('narradora ler alvo', h.get(`${R}/secret`))
await no('B espiar alvo', b.get(`${R}/secret`))
await yes('B palpitar', b.set(`${R}/guesses/${b.u}`, guess('g-1')))
await no('C espiar palpite de B', c.get(`${R}/guesses/${b.u}`))
await no('C espiar todos os palpites', c.get(`${R}/guesses`))
await no('C palpitar por B', c.set(`${R}/guesses/${b.u}`, guess('g-1')))
await yes('abrir a rodada', b.set(`${R}/open`, 'g-1'))
await yes('C ler alvo aberto', c.get(`${R}/secret`))
await yes('C ler palpites abertos', c.get(`${R}/guesses`))
await no('quem é de fora ler alvo aberto', x.get(`${R}/secret`))
await yes('passar para a rodada 2', h.set(`${R}/state`, { json: '{}', narrator: b.u, rid: 'g-2' }))
await yes('nova narradora gravar alvo', b.set(`${R}/secret`, { a: 99, rid: 'g-2' }))
await no('C espiar alvo da rodada 2', c.get(`${R}/secret`))
await no('ex-narradora espiar alvo da rodada 2', h.get(`${R}/secret`))
await no('C espiar palpites da rodada 2', c.get(`${R}/guesses`))
await yes('sair da sala', c.rm(`${R}/members/${c.u}`))

console.log(bad ? `\n${bad} falha(s)` : '\nTudo certo')
process.exit(bad ? 1 : 0)
