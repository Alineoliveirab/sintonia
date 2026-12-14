// PRNG determinístico (mulberry32). O estado do gerador vive dentro do estado do
// jogo, então o reducer continua puro: mesma semente + mesmas ações = mesmo jogo.
// Isso facilita sincronizar partidas multiplayer (todos os clientes chegam ao
// mesmo resultado só trocando ações).

export function nextRandom(seed) {
  let t = (seed + 0x6d2b79f5) | 0
  let r = Math.imul(t ^ (t >>> 15), 1 | t)
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
  const value = ((r ^ (r >>> 14)) >>> 0) / 4294967296
  return [value, t]
}

export function randomSeed() {
  return (Math.random() * 2 ** 32) >>> 0
}

// Embaralha uma cópia do array (Fisher-Yates) e devolve [array, novaSemente].
export function shuffle(list, seed) {
  const out = list.slice()
  let s = seed
  for (let i = out.length - 1; i > 0; i--) {
    let v
    ;[v, s] = nextRandom(s)
    const j = Math.floor(v * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return [out, s]
}
