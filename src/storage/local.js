// Persistência local. Isolada aqui para trocar por um banco remoto depois.

const KEYS = {
  custom: 'sintonia.custom.v1',
  settings: 'sintonia.settings.v1',
  game: 'sintonia.game.v1',
}

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* armazenamento cheio ou bloqueado: ignora */
  }
}

// { themes: [{id,name,cards:[{id,left,right}]}], extraCards: { [builtinId]: [{id,left,right}] },
//   removed: [cardKey] — cartas originais excluídas }
export const loadCustom = () => read(KEYS.custom, { themes: [], extraCards: {} })
export const saveCustom = (data) => write(KEYS.custom, data)

export const loadSettings = () =>
  read(KEYS.settings, { muted: false, mode: 'duo', names: ['', ''], groupNames: ['', '', ''], teamNames: ['', ''], teamGoal: 30, themes: null })
export const saveSettings = (s) => write(KEYS.settings, s)

// Partida em andamento (para retomar após recarregar a página).
export const loadGame = () => read(KEYS.game, null)
export const saveGame = (state) => write(KEYS.game, state)

export function uid() {
  return Math.random().toString(36).slice(2, 10)
}
