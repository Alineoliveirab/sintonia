import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { useGame } from './hooks/useGame.js'
import { mergeThemes } from './game/themes.js'
import { loadCustom, loadSettings, saveCustom, saveSettings } from './storage/local.js'
import { setMuted, unlockAudio } from './audio/sfx.js'
import { onlineAvailable } from './online/config.js'
import StartScreen from './screens/StartScreen.jsx'
import HomeScreen from './screens/HomeScreen.jsx'
import GameScreen from './screens/GameScreen.jsx'
import ThemeEditor from './screens/ThemeEditor.jsx'

// O Firebase só é baixado por quem abre o modo de salas.
const OnlineApp = lazy(() => import('./online/OnlineApp.jsx'))
const invited = onlineAvailable && new URLSearchParams(location.search).has('sala')

export default function App() {
  const game = useGame()
  const [screen, setScreen] = useState(invited ? 'online' : 'start')
  const [custom, setCustom] = useState(loadCustom)
  const [settings, setSettings] = useState(loadSettings)

  const themes = useMemo(() => mergeThemes(custom), [custom])

  useEffect(() => saveCustom(custom), [custom])
  useEffect(() => {
    saveSettings(settings)
    setMuted(settings.muted)
  }, [settings])

  // Libera o áudio no primeiro toque (exigência dos navegadores móveis)
  useEffect(() => {
    const h = () => unlockAudio()
    window.addEventListener('pointerdown', h, { once: true })
    return () => window.removeEventListener('pointerdown', h)
  }, [])

  const toggleMute = useCallback(() => setSettings((s) => ({ ...s, muted: !s.muted })), [])

  return (
    <div className="panel-bg h-dvh w-full overflow-hidden">
      {screen === 'start' && (
        <StartScreen
          muted={settings.muted}
          onToggleMute={toggleMute}
          onSingle={() => setScreen('home')}
          onOnline={onlineAvailable ? () => setScreen('online') : null}
        />
      )}
      {screen === 'online' && (
        <Suspense fallback={<div className="h-full grid place-items-center font-display text-cream-200 animate-blink">Sintonizando…</div>}>
          <OnlineApp themes={themes} settings={settings} setSettings={setSettings} onToggleMute={toggleMute} onExit={() => setScreen('start')} />
        </Suspense>
      )}
      {screen === 'home' && (
        <HomeScreen
          themes={themes}
          settings={settings}
          setSettings={setSettings}
          savedGame={game.state && game.state.phase !== 'gameover' ? game.state : null}
          onStart={(config) => {
            game.start(config)
            setScreen('game')
          }}
          onResume={() => setScreen('game')}
          onEditor={() => setScreen('editor')}
          onBack={() => setScreen('start')}
          onToggleMute={toggleMute}
        />
      )}
      {screen === 'game' && game.state && (
        <GameScreen
          game={game}
          themes={themes}
          muted={settings.muted}
          onToggleMute={toggleMute}
          onHome={() => setScreen('home')}
          onQuit={() => {
            game.clear()
            setScreen('home')
          }}
        />
      )}
      {screen === 'editor' && <ThemeEditor themes={themes} custom={custom} setCustom={setCustom} onBack={() => setScreen('home')} />}
    </div>
  )
}
