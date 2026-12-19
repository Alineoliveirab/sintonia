import { useEffect, useState } from 'react'
import { ArrowLeft, DoorOpen, LogIn, Plus, RotateCcw } from 'lucide-react'
import { IconButton, Key, MuteButton } from '../components/ui.jsx'
import { DEFAULT_TEAM_GOAL, TEAM_GOALS, defaultTeamName } from '../game/engine.js'
import { CODE_LENGTH, cleanCode } from '../game/online.js'
import { RoomError, createRoom, goOffline, joinRoom, leaveRoom } from './room.js'
import { codeFromUrl, rememberRoom, savedRoom, setUrlRoom } from './session.js'
import { useRoom } from './useRoom.js'
import Lobby from './Lobby.jsx'
import OnlineGame from './OnlineGame.jsx'

export default function OnlineApp({ themes, settings, setSettings, onToggleMute, onExit }) {
  // Recarregou a página dentro da sala: volta direto.
  const [code, setCode] = useState(() => (codeFromUrl() && codeFromUrl() === savedRoom() ? savedRoom() : null))
  const [notice, setNotice] = useState('')

  const enter = (c) => {
    rememberRoom(c)
    setUrlRoom(c)
    setNotice('')
    setCode(c)
  }
  const exit = (message = '', forget = true) => {
    if (forget) rememberRoom(null)
    setUrlRoom(null)
    setNotice(message)
    setCode(null)
  }

  if (code) {
    return <Room key={code} code={code} themes={themes} settings={settings} setSettings={setSettings} onToggleMute={onToggleMute} onExit={exit} />
  }
  return (
    <Entrance
      notice={notice}
      settings={settings}
      setSettings={setSettings}
      onToggleMute={onToggleMute}
      onEnter={enter}
      onBack={() => {
        setUrlRoom(null)
        onExit()
      }}
    />
  )
}

function errorText(e) {
  if (e instanceof RoomError) return e.message
  console.error(e)
  return 'Não consegui conectar. Confira a internet e tente de novo.'
}

function Entrance({ notice, settings, setSettings, onToggleMute, onEnter, onBack }) {
  const [invited] = useState(codeFromUrl)
  const [code, setCode] = useState(invited)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const last = savedRoom()
  const name = settings.myName ?? ''
  const ready = name.trim().length > 0 && !busy

  const run = async (fn) => {
    setBusy(true)
    setError('')
    try {
      onEnter(await fn())
    } catch (e) {
      setError(errorText(e))
      setBusy(false)
    }
  }
  const create = () =>
    run(() =>
      createRoom(name.trim(), {
        mode: 'group',
        goal: TEAM_GOALS.includes(settings.teamGoal) ? settings.teamGoal : DEFAULT_TEAM_GOAL,
        teamNames: [defaultTeamName(0), defaultTeamName(1)],
      }),
    )
  const join = (c) => run(() => joinRoom(c, name.trim()))

  return (
    <div className="h-full w-full overflow-y-auto p-3 sm:p-5">
      <div className="mx-auto max-w-3xl flex flex-col gap-3">
        <header className="flex items-center gap-3">
          <IconButton label="Voltar" onClick={onBack}>
            <ArrowLeft size={18} />
          </IconButton>
          <h1 className="font-display text-xl font-black tracking-widest text-amber-dial">SALAS</h1>
          <div className="ml-auto">
            <MuteButton muted={settings.muted} onToggle={onToggleMute} />
          </div>
        </header>

        {(error || notice) && (
          <p role="alert" className="rounded-lg border border-coral-dial bg-coral-dial/15 px-3 py-2 text-sm">
            {error || notice}
          </p>
        )}

        <label className="plate rounded-2xl p-3 flex items-center gap-3">
          <span className="font-display text-xs tracking-widest text-cream-400 shrink-0">SEU NOME</span>
          <input
            value={name}
            onChange={(e) => setSettings((s) => ({ ...s, myName: e.target.value }))}
            maxLength={16}
            placeholder="Como te chamam?"
            className="lcd w-full rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-amber-dial placeholder:text-[#9fe3b0]/40"
          />
        </label>

        <div className="grid gap-3 landscape:grid-cols-2 sm:grid-cols-2">
          <form
            className={`plate rounded-2xl p-3 flex flex-col gap-3 ${invited ? 'ring-1 ring-amber-dial' : ''}`}
            onSubmit={(e) => {
              e.preventDefault()
              if (ready && code.length === CODE_LENGTH) join(code)
            }}
          >
            <h2 className="font-display text-xs tracking-widest text-cream-400">ENTRAR EM UMA SALA</h2>
            <input
              value={code}
              onChange={(e) => setCode(cleanCode(e.target.value))}
              placeholder="CÓDIGO"
              aria-label="Código da sala"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className="lcd w-full rounded-lg px-3 py-2 text-center text-2xl font-black tracking-[0.4em] outline-none focus:ring-1 focus:ring-amber-dial placeholder:text-[#9fe3b0]/30"
            />
            <Key type="submit" variant="teal" disabled={!ready || code.length !== CODE_LENGTH} className="w-full mt-auto">
              <LogIn size={18} /> Entrar
            </Key>
          </form>

          <section className="plate rounded-2xl p-3 flex flex-col gap-3">
            <h2 className="font-display text-xs tracking-widest text-cream-400">CRIAR UMA SALA</h2>
            <p className="text-sm text-cream-200 leading-snug">
              Você recebe um código para mandar às amigas e escolhe o modo e os temas enquanto elas entram.
            </p>
            <Key variant="primary" onClick={create} disabled={!ready} className="w-full mt-auto">
              <Plus size={18} /> Criar sala
            </Key>
          </section>
        </div>
        {!name.trim() && <p className="text-xs text-cream-400 text-center">Escreva seu nome para continuar.</p>}
        {last && last !== invited && (
          <Key variant="ghost" onClick={() => join(last)} disabled={!ready} className="w-full">
            <RotateCcw size={16} /> Voltar para a sala {last}
          </Key>
        )}
      </div>
    </div>
  )
}

function Room({ code, onExit, ...props }) {
  const room = useRoom(code)
  const { uid, members, meta, gone, config, state } = room
  const [leaving, setLeaving] = useState(false)
  // Saiu da lista: foi removida por alguém ou a sala deixou de existir.
  const out = gone || meta === null || (uid && members && !members.some((m) => m.uid === uid))

  useEffect(() => {
    if (out && !leaving) onExit('Você não está mais nessa sala.')
  }, [out, leaving]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!uid || !members || !config || state === undefined || out) {
    return (
      <div className="h-full grid place-items-center text-center p-6">
        <div className="flex flex-col items-center gap-4">
          <p className="font-display text-cream-200 animate-blink">Sintonizando a sala {code}…</p>
          <Key variant="ghost" onClick={() => onExit('', false)}>
            <DoorOpen size={16} /> Voltar
          </Key>
        </div>
      </div>
    )
  }

  const leave = async () => {
    setLeaving(true)
    await leaveRoom(code, uid)
    onExit()
  }
  // No meio da partida só sai da tela: dá para voltar com os pontos guardados.
  const pause = async () => {
    setLeaving(true)
    await goOffline(code, uid)
    onExit('', false)
  }

  return (
    <div className="h-full w-full relative">
      {room.game ? <OnlineGame room={room} onPause={pause} {...props} /> : <Lobby room={room} onLeave={leave} {...props} />}
      {!room.connected && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 rounded-full bg-coral-dial text-walnut-950 font-bold text-xs px-3 py-1">
          Sem conexão, tentando voltar…
        </div>
      )}
    </div>
  )
}
