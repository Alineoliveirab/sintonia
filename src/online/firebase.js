// Conexão com o Firebase. Só é carregado quando alguém abre o modo de salas.
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth'
import { connectDatabaseEmulator, getDatabase } from 'firebase/database'
import { firebaseConfig } from './config.js'

// Em desenvolvimento usa o simulador (firebase emulators:start). `?eu=2` simula
// outro aparelho no mesmo navegador, para testar uma sala sozinha. Com
// `npm run dev -- --mode real` vai direto no banco de verdade.
const dev = import.meta.env.DEV && import.meta.env.MODE !== 'real'
const who = import.meta.env.DEV ? new URLSearchParams(location.search).get('eu') : null
const config = dev
  ? { apiKey: 'demo', projectId: 'demo-sintonia', databaseURL: 'http://localhost:9000?ns=demo-sintonia-default-rtdb' }
  : firebaseConfig

const app = who ? initializeApp(config, `eu-${who}`) : initializeApp(config)
const auth = getAuth(app)
export const db = getDatabase(app)

if (dev) {
  connectAuthEmulator(auth, `http://${location.hostname}:9099`, { disableWarnings: true })
  connectDatabaseEmulator(db, location.hostname, 9000)
}

// Login anônimo: ninguém precisa de cadastro, e o mesmo navegador mantém o uid.
let signing = null
export function signIn() {
  signing ??= auth
    .authStateReady()
    .then(() => auth.currentUser ?? signInAnonymously(auth).then((c) => c.user))
    .then((u) => u.uid)
    .catch((e) => {
      signing = null
      throw e
    })
  return signing
}
