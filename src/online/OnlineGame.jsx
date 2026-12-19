import { useEffect, useRef, useState } from 'react'
import { Check, Eye, EyeOff, Hourglass, Lock, MessageCircle, PenLine, RefreshCw, SkipForward, Trophy, WifiOff } from 'lucide-react'
import Dial from '../components/Dial.jsx'
import { Key } from '../components/ui.jsx'
import { CardEditor, GameOver, POINT_STYLE, ResultBox, SpectrumCard, TopBar, colorOf, initial, useGameSounds, visiblePointers } from '../screens/GameScreen.jsx'
import { PHASES, canEditCard, isLastLap, usesPlayers } from '../game/engine.js'
import { guesserUids, isInGame, personName } from '../game/online.js'
import { backToLobby, openRound, sendGuess, sendLive } from './room.js'

const CENTER = 90
const LIVE_MS = 90

export default function OnlineGame({ room, themes, settings, onToggleMute, onPause }) {
  const { code, uid, game: state, rid, narrating, target, myGuess, doneUids, live, isHost, away, dispatch } = room
  const { phase } = state
  const players = usesPlayers(state)
  const guessers = guesserUids(state)
  const guessing = phase === PHASES.GUESSING
  const isGuesser = guessers.includes(uid)
  const confirmed = players ? myGuess != null : guessers.some((u) => doneUids.includes(u))
  const revealed = phase === PHASES.REVEAL || phase === PHASES.GAME_OVER

  // ── Meu ponteiro (no time, é o mesmo para todas) ────────────────────────
  const [mine, setMine] = useState({ rid: null, angle: CENTER })
  const lastSent = useRef(0)
  const pending = useRef(null)
  useEffect(() => () => clearTimeout(pending.current), [rid])
  const liveNow = live?.rid === rid ? live : null
  useEffect(() => {
    if (!players && liveNow && liveNow.by !== uid) setMine({ rid, angle: liveNow.a })
  }, [players, liveNow, rid, uid])
  const angle = players && myGuess != null ? myGuess : mine.rid === rid ? mine.angle : CENTER

  const move = (a) => {
    const value = Math.round(a * 10) / 10
    setMine({ rid, angle: value })
    if (players) return
    clearTimeout(pending.current)
    const wait = LIVE_MS - (Date.now() - lastSent.current)
    const send = () => {
      lastSent.current = Date.now()
      sendLive(code, uid, rid, value)
    }
    if (wait <= 0) send()
    else pending.current = setTimeout(send, wait)
  }

  // ── Roleta ──────────────────────────────────────────────────────────────
  // Guarda o último alvo conhecido: assim a roda não salta enquanto a tampa fecha.
  const known = revealed ? state.target : target
  const lastTarget = useRef(CENTER)
  if (known != null) lastTarget.current = known
  const open = revealed || (narrating && phase === PHASES.PSYCHIC && target != null)
  // A narradora só gira depois de receber o alvo.
  const dialPhase = phase === PHASES.SPINNING && narrating && target == null ? PHASES.READY : phase
  useGameSounds(open, phase, state.result)

  const pointers = revealed
    ? visiblePointers(state)
    : !guessing
      ? []
      : !players
        ? [{ key: 't', angle, color: colorOf(state, state.activeTeam) }]
        : isGuesser
          ? [{ key: 'me', angle, color: state.players.find((p) => p.uid === uid).color, label: initial(personName(state, uid)) }]
          : []

  const theme = themes.find((t) => t.id === state.card.themeId)
  const single = revealed && state.result?.guesses.length === 1 ? state.result.guesses[0] : null

  return (
    <div className="h-full w-full flex flex-col p-2 sm:p-3 gap-2">
      <TopBar
        state={state}
        muted={settings.muted}
        onToggleMute={onToggleMute}
        onHome={onPause}
        onEnd={isHost ? () => window.confirm('Encerrar a partida para todo mundo?') && dispatch({ type: 'END_GAME' }) : null}
      />
      <div className="flex-1 min-h-0 flex flex-col landscape:flex-row md:flex-row gap-2">
        <div className="plate rounded-2xl flex-1 min-h-0 min-w-0 flex flex-col p-2 gap-2 relative">
          {state.hint && (guessing || revealed) && (
            <p className="text-center text-sm sm:text-base font-bold text-amber-dial flex items-center justify-center gap-1.5 shrink-0">
              <MessageCircle size={15} className="shrink-0" /> “{state.hint}”
            </p>
          )}
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <Dial
              phase={dialPhase}
              target={lastTarget.current}
              pointers={pointers}
              coverOpen={open}
              draggable={guessing && isGuesser && !confirmed}
              peekable={guessing && narrating && target != null}
              onGuess={move}
              onSpinDone={() => narrating && dispatch({ type: 'SPIN_DONE' })}
            />
          </div>
          <SpectrumCard card={state.card} theme={theme} />
          {single && phase === PHASES.REVEAL && (
            <div className="absolute top-2 left-3 pointer-events-none">
              <div
                key={rid}
                className={`animate-pop font-display font-black text-4xl sm:text-5xl drop-shadow-[0_3px_0_#000] ${POINT_STYLE[single.points]}`}
                style={{ animationDelay: '0.6s' }}
              >
                +{single.points}
              </div>
            </div>
          )}
        </div>
        <aside className="plate rounded-2xl p-3 flex flex-col gap-2 landscape:w-60 md:w-72 shrink-0 overflow-y-auto">
          <Panel
            key={rid}
            room={room}
            guessers={guessers}
            isGuesser={isGuesser}
            confirmed={confirmed}
            onConfirm={() => sendGuess(code, uid, state, angle)}
            awayUids={allUids(state).filter((u) => away.has(u))}
          />
        </aside>
      </div>
      {phase === PHASES.GAME_OVER && (
        <GameOver
          state={state}
          againLabel="Voltar para a sala"
          waiting={isHost ? null : 'Esperando voltarem para a sala de espera…'}
          onAgain={() => backToLobby(code)}
          onQuit={onPause}
        />
      )}
    </div>
  )
}

const allUids = (s) => (usesPlayers(s) ? s.players : s.teams.flatMap((t) => t.members)).map((p) => p.uid)

function Panel({ room, guessers, isGuesser, confirmed, onConfirm, awayUids }) {
  const { code, uid, game: state, rid, narrating, target, doneUids, isHost, away, dispatch } = room
  const { phase } = state
  const players = usesPlayers(state)
  const [editing, setEditing] = useState(false)
  const [hint, setHint] = useState('')
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const narrator = personName(state, state.narratorUid)
  const narratorAway = away.has(state.narratorUid)
  const guessing = phase === PHASES.GUESSING
  const inGame = isInGame(state, uid)
  const color = players ? state.players[state.narrator].color : colorOf(state, state.activeTeam)

  if (editing && narrating && canEditCard(state)) return <CardEditor dispatch={dispatch} onClose={() => setEditing(false)} />

  const confirmGuess = async () => {
    setSending(true)
    setFailed(false)
    try {
      await onConfirm()
    } catch {
      setFailed(true)
      setSending(false)
    }
  }

  return (
    <>
      <div className="font-display text-[11px] tracking-widest text-cream-400">
        {players ? 'NARRADORA' : `VEZ DE ${state.teams[state.activeTeam].name.toUpperCase()} · NARRADORA`}
      </div>
      <div className="text-cream-50 font-bold leading-tight flex items-center gap-2">
        <span className="size-3.5 rounded-full ring-2 ring-black/40 shrink-0" style={{ background: color }} />
        {narrating ? 'Você!' : narrator}
        {narratorAway && <WifiOff size={14} className="text-coral-dial" aria-label="Fora da sala" />}
      </div>
      <p className="text-xs text-cream-400 leading-snug">{instruction({ state, players, narrating, narrator, isGuesser, confirmed, inGame })}</p>
      {isLastLap(state) && (
        <p className="text-xs text-amber-dial leading-snug font-bold">Última volta! Os times que faltam ainda jogam antes de sair quem venceu.</p>
      )}

      {guessing && players && (narrating || confirmed || !inGame) && (
        <ul className="flex flex-col gap-1 text-sm">
          {guessers.map((u) => {
            const ok = doneUids.includes(u)
            return (
              <li key={u} className={`flex items-center gap-2 ${ok ? 'text-cream-50' : 'text-cream-400'}`}>
                {ok ? <Check size={15} className="text-amber-dial" /> : away.has(u) ? <WifiOff size={14} /> : <Hourglass size={14} />}
                <span className="truncate">{personName(state, u)}</span>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-auto flex flex-col gap-2">
        {narrating && canEditCard(state) && (
          <div className="grid grid-cols-2 gap-2">
            <Key variant="ghost" className="!px-2 !text-xs" onClick={() => dispatch({ type: 'SKIP_CARD' })}>
              <SkipForward size={14} /> Trocar
            </Key>
            <Key variant="ghost" className="!px-2 !text-xs" onClick={() => setEditing(true)}>
              <PenLine size={14} /> Livre
            </Key>
          </div>
        )}
        {narrating && phase === PHASES.READY && (
          <Key variant="primary" className="w-full py-3" onClick={() => dispatch({ type: 'SPIN' })}>
            <RefreshCw size={18} /> Girar e Abrir Roleta
          </Key>
        )}
        {narrating && phase === PHASES.SPINNING && (
          <Key variant="primary" className="w-full py-3" disabled>
            <RefreshCw size={18} className="animate-spin" /> Girando…
          </Key>
        )}
        {narrating && phase === PHASES.PSYCHIC && (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              dispatch({ type: 'CLOSE_COVER', hint })
            }}
          >
            <input
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              maxLength={80}
              placeholder="Escrever a dica (opcional)"
              aria-label="Dica"
              className="rounded-lg bg-cream-50 text-walnut-900 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-dial"
            />
            <Key type="submit" variant="teal" className="w-full py-3" disabled={target == null}>
              <EyeOff size={18} /> Fechar Roleta
            </Key>
          </form>
        )}
        {guessing && isGuesser && !confirmed && (
          <>
            {failed && (
              <p role="alert" className="text-xs text-coral-dial">
                Não foi. Confira a internet e tente de novo.
              </p>
            )}
            <Key variant="coral" className="w-full py-3" onClick={confirmGuess} disabled={sending}>
              <Lock size={18} /> Confirmar Palpite
            </Key>
          </>
        )}
        {guessing && players && (narrating || isHost) && doneUids.length > 0 && (
          <Key variant="ghost" className="w-full !text-xs" onClick={() => openRound(code, rid)}>
            <Eye size={14} /> Abrir sem quem falta
          </Key>
        )}
        {phase === PHASES.REVEAL && (
          <>
            <ResultBox state={state} />
            {narrating || isHost ? (
              <Key variant="primary" className="w-full py-3" onClick={() => dispatch({ type: 'NEXT_ROUND', away: awayUids })}>
                {state.winner != null ? (
                  <>
                    <Trophy size={18} /> Ver resultado
                  </>
                ) : (
                  <>
                    <SkipForward size={18} /> Próxima Rodada
                  </>
                )}
              </Key>
            ) : (
              <p className="text-xs text-cream-400 text-center">A narradora passa para a próxima rodada.</p>
            )}
          </>
        )}
        {narratorAway && !narrating && phase !== PHASES.REVEAL && phase !== PHASES.GAME_OVER && (
          <Key variant="ghost" className="w-full !text-xs" onClick={() => dispatch({ type: 'SKIP_TURN', away: awayUids })}>
            <SkipForward size={14} /> {narrator} caiu: pular a vez
          </Key>
        )}
      </div>
    </>
  )
}

function instruction({ state, players, narrating, narrator, isGuesser, confirmed, inGame }) {
  const watching = !players && !isGuesser && !narrating
  if (!inGame && state.phase === PHASES.GUESSING) return 'Você está assistindo. Entra na próxima partida.'
  switch (state.phase) {
    case PHASES.READY:
      return narrating ? 'Gire a roleta: só você vai ver o alvo.' : `${narrator} vai girar a roleta.`
    case PHASES.SPINNING:
      return 'Sorteando a posição do alvo…'
    case PHASES.PSYCHIC:
      return narrating
        ? 'Memorize o alvo e pense numa dica que fique nesse ponto. Feche a roleta e fale a dica, ou escreva aqui.'
        : `${narrator} está vendo o alvo e pensando na dica…`
    case PHASES.GUESSING:
      if (narrating) return 'Esperando os palpites. Esqueceu o alvo? Puxe a alça embaixo da roleta.'
      if (watching) return `${state.teams[state.activeTeam].name} está decidindo onde pôr o ponteiro.`
      if (confirmed) return players ? 'Palpite confirmado! Esperando as outras.' : 'Palpite confirmado!'
      return players
        ? 'Arraste o seu ponteiro até onde você acha que a dica está. Ninguém vê o seu.'
        : 'O ponteiro é do time todo: combinem, arrastem e uma pessoa confirma.'
    case PHASES.REVEAL:
      return 'Roleta aberta!'
    default:
      return ''
  }
}
