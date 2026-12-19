// Lembra a última sala deste navegador e mantém o código na URL, para o link
// servir de convite e a página poder ser recarregada no meio da partida.
import { cleanCode } from '../game/online.js'

const params = () => new URLSearchParams(location.search)
const key = () => `sintonia.room.v1${import.meta.env.DEV && params().get('eu') ? `.${params().get('eu')}` : ''}`

export const codeFromUrl = () => cleanCode(params().get('sala') ?? '')

export function savedRoom() {
  try {
    return localStorage.getItem(key())
  } catch {
    return null
  }
}

export function rememberRoom(code) {
  try {
    if (code) localStorage.setItem(key(), code)
    else localStorage.removeItem(key())
  } catch {
    /* armazenamento bloqueado: só perde o atalho de voltar */
  }
}

export function setUrlRoom(code) {
  const u = new URL(location.href)
  if (code) u.searchParams.set('sala', code)
  else u.searchParams.delete('sala')
  history.replaceState(null, '', u)
}

export const inviteLink = (code) => `${location.origin}${location.pathname}?sala=${code}`
