import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, EyeOff, Flag, Home, Lock, Mic, PenLine, RefreshCw, SkipForward, Target, Trophy, X } from 'lucide-react'
import Dial from '../components/Dial.jsx'
import { FullscreenButton, IconButton, Key, MuteButton, ThemeIcon } from '../components/ui.jsx'
import { PHASES, TEAM_COLORS, canEditCard, canPeek, currentGuesser, guessOrder, isCoverOpen, isLastLap, roundsPlayed, standings, usesPlayers } from '../game/engine.js'
import { coverClose, coverOpen, scoreSound, winSound } from '../audio/sfx.js'

export const POINT_STYLE = {
  4: 'text-teal-dial',
  3: 'text-coral-dial',
  2: 'text-amber-dial',
  0: 'text-cream-400',
}

// Pessoas guardam a própria cor; a do time sai da posição dele.
export const colorOf = (state, i) => (usesPlayers(state) ? state.players[i].color : TEAM_COLORS[i % TEAM_COLORS.length])

export const initial = (name) => name.trim().charAt(0).toUpperCase()

export default function GameScreen({ game, themes, muted, onToggleMute, onHome, onQuit }) {
  const { state, dispatch, start } = game
  const { phase } = state
  const open = isCoverOpen(phase)
  const [editing, setEditing] = useState(false)

  useGameSounds(open, phase, state.result)

  useEffect(() => {
    if (!canEditCard(state)) setEditing(false)
  }, [state])

  const theme = themes.find((t) => t.id === state.card.themeId)
  const single = state.result?.guesses.length === 1 ? state.result.guesses[0] : null

  return (
    <div className="h-full w-full flex flex-col p-2 sm:p-3 gap-2">
      <TopBar state={state} muted={muted} onToggleMute={onToggleMute} onHome={onHome} onEnd={() => dispatch({ type: 'END_GAME' })} />

      <div className="flex-1 min-h-0 flex flex-col landscape:flex-row md:flex-row gap-2">
        {/* Dial + carta */}
        <div className="plate rounded-2xl flex-1 min-h-0 min-w-0 flex flex-col p-2 gap-2 relative">
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <Dial
              phase={phase}
              target={state.target}
              pointers={visiblePointers(state)}
              coverOpen={open}
              draggable={phase === PHASES.GUESSING}
              peekable={canPeek(state)}
              onGuess={(angle) => dispatch({ type: 'SET_GUESS', angle })}
              onSpinDone={() => dispatch({ type: 'SPIN_DONE' })}
            />
          </div>
          <SpectrumCard card={state.card} theme={theme} />
          {single && phase === PHASES.REVEAL && (
            <div className="absolute top-2 left-3 pointer-events-none">
              <div
                key={state.round}
                className={`animate-pop font-display font-black text-4xl sm:text-5xl drop-shadow-[0_3px_0_#000] ${POINT_STYLE[single.points]}`}
                style={{ animationDelay: '0.6s' }}
              >
                +{single.points}
              </div>
            </div>
          )}
        </div>

        {/* Painel de controle */}
        <aside className="plate rounded-2xl p-3 flex flex-col gap-2 landscape:w-60 md:w-72 shrink-0 overflow-y-auto">
          <Controls state={state} dispatch={dispatch} editing={editing} setEditing={setEditing} />
        </aside>
      </div>

      {phase === PHASES.GAME_OVER && (
        <GameOver
          state={state}
          onAgain={() =>
            start({
              mode: state.mode,
              names: (usesPlayers(state) ? state.players : state.teams).map((x) => x.name),
              cards: state.deck,
              winScore: state.winScore,
            })
          }
          onQuit={onQuit}
        />
      )}
    </div>
  )
}

// Sons ligados às transições de fase.
export function useGameSounds(open, phase, result) {
  const prevOpen = useRef(open)
  const prevPhase = useRef(phase)
  useEffect(() => {
    const changedOpen = prevOpen.current !== open
    const enteredReveal = prevPhase.current !== PHASES.REVEAL && phase === PHASES.REVEAL
    prevOpen.current = open
    prevPhase.current = phase
    if (changedOpen) open ? coverOpen() : coverClose()
    if (enteredReveal && result) {
      const t = setTimeout(() => {
        scoreSound(result.best)
        if (result.winner != null) setTimeout(winSound, 900)
      }, 650)
      return () => clearTimeout(t)
    }
  }, [open, phase, result])
}

export function visiblePointers(state) {
  const { phase, result } = state
  const showResult = (phase === PHASES.REVEAL || phase === PHASES.GAME_OVER) && result
  if (usesPlayers(state)) {
    if (phase === PHASES.GUESSING) {
      const i = currentGuesser(state)
      const p = state.players[i]
      return [{ key: `p${i}`, angle: state.guess, color: p.color, label: initial(p.name) }]
    }
    if (showResult) {
      return result.guesses.map((g) => {
        const p = state.players[g.player]
        return { key: `p${g.player}`, angle: g.angle, color: p.color, label: initial(p.name) }
      })
    }
    return []
  }
  if (phase === PHASES.GUESSING) return [{ key: 't', angle: state.guess, color: colorOf(state, state.activeTeam) }]
  if (showResult) return [{ key: 't', angle: result.guesses[0].angle, color: colorOf(state, result.guesses[0].team) }]
  return []
}

// ── Barra superior ──────────────────────────────────────────────────────────
export function TopBar({ state, muted, onToggleMute, onHome, onEnd }) {
  const players = usesPlayers(state)
  const list = players ? state.players : state.teams
  const turn = players ? state.narrator : state.activeTeam
  const isTurn = (i) => turn === i
  // Com muita gente o placar rola: mantém quem está na vez à vista.
  const turnRef = useRef(null)
  useEffect(() => {
    turnRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [turn])
  return (
    <div className="flex items-center gap-2 shrink-0 min-w-0">
      <IconButton label="Início" onClick={onHome}>
        <Home size={18} />
      </IconButton>

      <div className="flex gap-1.5 overflow-x-auto min-w-0 no-scrollbar">
        {list.map((x, i) => (
          <div
            key={i}
            ref={isTurn(i) ? turnRef : null}
            className={`lcd rounded-lg px-2.5 h-9 flex items-center gap-1.5 text-sm shrink-0 ${
              isTurn(i) && state.phase !== PHASES.GAME_OVER ? 'ring-1 ring-amber-dial' : ''
            }`}
            title={players && isTurn(i) ? 'Narradora desta rodada' : undefined}
          >
            <span className="size-2.5 rounded-full shrink-0" style={{ background: colorOf(state, i) }} />
            <span className="max-w-20 truncate">{x.name}</span>
            {players && isTurn(i) && <Mic size={12} className="text-amber-dial shrink-0" />}
            <b className="text-base">
              {x.score}
              {state.winScore && <span className="opacity-50 text-[10px]">/{state.winScore}</span>}
            </b>
          </div>
        ))}
      </div>

      <span className={`font-display text-xs text-cream-400 hidden shrink-0 ${list.length > 4 ? 'lg:inline' : 'sm:inline'}`}>RODADA {state.round}</span>

      <div className="ml-auto flex gap-2 shrink-0">
        <MuteButton muted={muted} onToggle={onToggleMute} />
        <FullscreenButton />
        {onEnd && (
          <IconButton label="Encerrar partida" onClick={onEnd}>
            <Flag size={18} />
          </IconButton>
        )}
      </div>
    </div>
  )
}

// ── Carta do espectro ───────────────────────────────────────────────────────
export function SpectrumCard({ card, theme }) {
  const blank = card.blank || (!card.left && !card.right)
  return (
    <div className="shrink-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-1.5">
        <Side text={card.left} placeholder="Lado esquerdo" dir="left" blank={blank} />
        <div className="grid place-items-center px-1 text-cream-400">
          {theme ? <ThemeIcon name={theme.icon} size={16} /> : <PenLine size={16} />}
        </div>
        <Side text={card.right} placeholder="Lado direito" dir="right" blank={blank} />
      </div>
      {blank && (
        <p className="text-center text-[11px] text-cream-400 mt-1 font-display">ESPECTRO LIVRE · digam os lados em voz alta</p>
      )}
    </div>
  )
}

function Side({ text, placeholder, dir, blank }) {
  const Icon = dir === 'left' ? ChevronLeft : ChevronRight
  return (
    <div
      className={`rounded-xl px-2 sm:px-3 py-2 flex items-center gap-1 sm:gap-1.5 min-h-11 min-w-0 ${
        dir === 'left' ? 'bg-cream-50 text-walnut-900' : 'bg-teal-dial text-cream-50 flex-row-reverse text-right'
      } ${blank ? 'opacity-60 border-2 border-dashed border-walnut-600' : ''}`}
    >
      <Icon className="size-3.5 sm:size-[18px] shrink-0 opacity-60" />
      <span className="font-bold leading-tight text-sm sm:text-base min-w-0 [overflow-wrap:anywhere]">{text || <i className="font-normal opacity-60">{placeholder}</i>}</span>
    </div>
  )
}

// ── Controles por fase ──────────────────────────────────────────────────────
function Controls({ state, dispatch, editing, setEditing }) {
  const { phase } = state
  const who = roleText(state)

  if (editing) return <CardEditor dispatch={dispatch} onClose={() => setEditing(false)} />

  const isLastGuesser = !usesPlayers(state) || state.guessStep + 1 >= guessOrder(state).length

  return (
    <>
      <div className="font-display text-[11px] tracking-widest text-cream-400">{who.label}</div>
      <div className="text-cream-50 font-bold leading-tight flex items-center gap-2">
        {who.color && <span className="size-3.5 rounded-full ring-2 ring-black/40 shrink-0" style={{ background: who.color }} />}
        {who.name}
      </div>
      <p className="text-xs text-cream-400 leading-snug">{instruction(state)}</p>
      {isLastLap(state) && (
        <p className="text-xs text-amber-dial leading-snug font-bold">Última volta! Os times que faltam ainda jogam antes de sair quem venceu.</p>
      )}

      <div className="mt-auto flex flex-col gap-2">
        {canEditCard(state) && (
          <div className="grid grid-cols-2 gap-2">
            <Key variant="ghost" className="!px-2 !text-xs" onClick={() => dispatch({ type: 'SKIP_CARD' })}>
              <SkipForward size={14} /> Trocar
            </Key>
            <Key variant="ghost" className="!px-2 !text-xs" onClick={() => setEditing(true)}>
              <PenLine size={14} /> Livre
            </Key>
          </div>
        )}

        {phase === PHASES.READY && (
          <Key variant="primary" className="w-full py-3" onClick={() => dispatch({ type: 'SPIN' })}>
            <RefreshCw size={18} /> Girar e Abrir Roleta
          </Key>
        )}
        {phase === PHASES.SPINNING && (
          <Key variant="primary" className="w-full py-3" disabled>
            <RefreshCw size={18} className="animate-spin" /> Girando…
          </Key>
        )}
        {phase === PHASES.PSYCHIC && (
          <Key variant="teal" className="w-full py-3" onClick={() => dispatch({ type: 'CLOSE_COVER' })}>
            <EyeOff size={18} /> Fechar Roleta
          </Key>
        )}
        {phase === PHASES.GUESSING && (
          <Key variant="coral" className="w-full py-3" onClick={() => dispatch({ type: 'CONFIRM_GUESS' })}>
            <Lock size={18} /> {isLastGuesser ? 'Confirmar Palpite' : 'Confirmar e Passar'}
          </Key>
        )}
        {phase === PHASES.REVEAL && (
          <>
            <ResultBox state={state} />
            <Key variant="primary" className="w-full py-3" onClick={() => dispatch({ type: 'NEXT_ROUND' })}>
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
          </>
        )}
      </div>
    </>
  )
}

const POINT_MSG = { 4: 'Na mosca!', 3: 'Muito perto!', 2: 'Quase lá', 0: 'Fora da faixa' }

const NARRATOR_MSG = { 3: 'maioria acertou o 4!', 1: 'maioria pontuou', 0: 'a maioria errou' }

export function ResultBox({ state }) {
  const r = state.result
  if (!r) return null
  const players = usesPlayers(state)
  return (
    <div className="lcd rounded-lg p-2 text-xs leading-relaxed flex flex-col gap-0.5">
      {r.guesses.map((g) => {
        const p = players ? state.players[g.player] : state.teams[g.team]
        return (
          <div key={players ? g.player : 't'} className="flex items-center gap-1.5 text-sm">
            {players ? <span className="size-2.5 rounded-full shrink-0" style={{ background: p.color }} /> : <Target size={14} />}
            <span className="truncate">{players ? p.name : POINT_MSG[g.points]}</span>
            <b className="ml-auto text-base">+{g.points}</b>
          </div>
        )
      })}
      {r.narratorPoints != null && (
        <div className="flex items-center gap-1.5 text-sm border-t border-[#9fe3b0]/25 pt-0.5 mt-0.5">
          <Mic size={12} className="text-amber-dial shrink-0" />
          <span className="min-w-0">
            <span className="block truncate">{state.players[state.narrator].name}</span>
            <span className="block text-[10px] leading-tight opacity-70">{NARRATOR_MSG[r.narratorPoints]}</span>
          </span>
          <b className="ml-auto text-base">+{r.narratorPoints}</b>
        </div>
      )}
      {r.winner != null && (
        <div className="text-amber-dial">{(players ? state.players : state.teams)[r.winner].name} venceu!</div>
      )}
    </div>
  )
}

function roleText(state) {
  const { phase } = state
  if (usesPlayers(state)) {
    const narrator = state.players[state.narrator]
    if (phase === PHASES.GUESSING) {
      const p = state.players[currentGuesser(state)]
      const total = guessOrder(state).length
      return {
        label: total > 1 ? `VEZ DE ADIVINHAR · ${state.guessStep + 1}/${total}` : 'VEZ DE ADIVINHAR',
        name: p.name,
        color: p.color,
      }
    }
    if (phase === PHASES.REVEAL) return { label: `RODADA ${state.round} · NARRADORA`, name: narrator.name, color: narrator.color }
    return { label: 'NARRADORA (DÁ A DICA)', name: narrator.name, color: narrator.color }
  }
  const active = { name: state.teams[state.activeTeam].name, color: colorOf(state, state.activeTeam) }
  if (phase === PHASES.GUESSING) return { label: 'TIME ADIVINHANDO', ...active }
  return { label: 'VEZ DO TIME', ...active }
}

function instruction(state) {
  const players = usesPlayers(state)
  switch (state.phase) {
    case PHASES.READY:
      return players
        ? 'Só a narradora olha a tela. Gire a roleta para sortear o alvo.'
        : 'Alguém do time pega o celular sozinho e gira a roleta.'
    case PHASES.SPINNING:
      return 'Sorteando a posição do alvo…'
    case PHASES.PSYCHIC:
      return 'Memorize o alvo e pense numa dica que fique nesse ponto do espectro. Depois feche a roleta e fale a dica.'
    case PHASES.GUESSING:
      if (!players) return 'Conversem, entrem em acordo e arrastem o ponteiro até onde o time acha que a dica está.'
      return state.guessStep > 0
        ? 'Passe o celular. Os palpites anteriores ficam escondidos — arraste o seu ponteiro.'
        : 'Arraste o seu ponteiro até onde você acha que a dica está.'
    case PHASES.REVEAL:
      return 'Roleta aberta!'
    default:
      return ''
  }
}

// ── Espectro livre (caixinha rápida) ────────────────────────────────────────
export function CardEditor({ dispatch, onClose }) {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const apply = (l, r) => {
    dispatch({ type: 'SET_CARD', left: l, right: r })
    onClose()
  }
  return (
    <form
      className="flex flex-col gap-2 h-full"
      onSubmit={(e) => {
        e.preventDefault()
        apply(left, right)
      }}
    >
      <div className="flex items-center">
        <span className="font-display text-[11px] tracking-widest text-cream-400">ESPECTRO LIVRE</span>
        <button type="button" onClick={onClose} className="ml-auto text-cream-400" aria-label="Fechar">
          <X size={18} />
        </button>
      </div>
      <input
        autoFocus
        value={left}
        onChange={(e) => setLeft(e.target.value)}
        placeholder="Lado esquerdo"
        maxLength={40}
        className="rounded-lg bg-cream-50 text-walnut-900 px-3 py-2 text-sm outline-none"
      />
      <input
        value={right}
        onChange={(e) => setRight(e.target.value)}
        placeholder="Lado direito"
        maxLength={40}
        className="rounded-lg bg-teal-dial text-cream-50 placeholder:text-cream-50/60 px-3 py-2 text-sm outline-none"
      />
      <div className="mt-auto grid gap-2">
        <Key type="submit" variant="primary" className="w-full">
          <Eye size={16} /> Usar
        </Key>
        <Key variant="ghost" className="w-full !text-xs" onClick={() => apply('', '')}>
          Deixar em branco (falar em voz alta)
        </Key>
      </div>
    </form>
  )
}

// ── Fim de jogo ─────────────────────────────────────────────────────────────
export function GameOver({ state, onAgain, onQuit, againLabel = 'Jogar de novo', waiting }) {
  const players = usesPlayers(state)
  const ranking = standings(state)
  const tied = ranking.length > 1 && ranking[0].score === ranking[1].score
  const title =
    state.winner != null
      ? `${ranking[0].name} venceu!`
      : tied
        ? 'Empate!'
        : `${ranking[0].name} ficou em 1º`
  return (
    <div className="fixed inset-0 bg-black/70 grid place-items-center p-4 z-20">
      <div className="plate rounded-2xl p-4 w-full max-w-md flex flex-col gap-3 animate-pop max-h-full overflow-y-auto">
        <div className="flex items-center gap-2 text-amber-dial font-display font-black tracking-widest">
          <Trophy size={22} /> FIM DE JOGO
        </div>
        <div className="lcd rounded-xl p-3 flex flex-col gap-1">
          <div className="text-lg text-center mb-1">{title}</div>
          {ranking.map((x, pos) => (
            <div key={x.index} className="flex items-center gap-2 text-sm">
              <span className="w-5 opacity-60">{pos + 1}º</span>
              <span className="size-2.5 rounded-full shrink-0" style={{ background: colorOf(state, x.index) }} />
              <span className="truncate">{x.name}</span>
              <b className="ml-auto text-base">{x.score} pts</b>
            </div>
          ))}
          <div className="text-[11px] opacity-60 text-center mt-1">{roundsPlayed(state)} rodadas jogadas</div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Key variant="ghost" onClick={onQuit}>
            <Home size={16} /> Início
          </Key>
          {waiting ? (
            <p className="text-xs text-cream-400 self-center text-center leading-snug">{waiting}</p>
          ) : (
            <Key variant="primary" onClick={onAgain}>
              <RefreshCw size={16} /> {againLabel}
            </Key>
          )}
        </div>
      </div>
    </div>
  )
}
