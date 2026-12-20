import { ArrowLeft, Check, Infinity as InfinityIcon, Pencil, Play, Plus, RotateCcw, Shield, Users, X } from 'lucide-react'
import { buildDeck } from '../game/themes.js'
import {
  DEFAULT_TEAM_GOAL,
  MAX_GROUP,
  MAX_TEAMS,
  MIN_GROUP,
  MIN_TEAMS,
  PLAYER_COLORS,
  TEAM_COLORS,
  TEAM_GOALS,
  WIN_SCORE,
  defaultTeamName,
} from '../game/engine.js'
import { FullscreenButton, IconButton, Key, MuteButton, RotateHint, ThemeIcon } from '../components/ui.jsx'

const NAME_KEY = { duo: 'names', group: 'groupNames', teams: 'teamNames' }

export default function HomeScreen({ themes, settings, setSettings, savedGame, onStart, onResume, onEditor, onBack, onToggleMute }) {
  const mode = settings.mode ?? 'duo'
  const validSelected = selectedThemes(themes, settings)
  const deckSize = buildDeck(themes, validSelected).length

  const set = (patch) => setSettings((s) => ({ ...s, ...patch }))

  const teams = mode === 'teams'
  const minNames = { duo: 2, group: MIN_GROUP, teams: MIN_TEAMS }[mode]
  const maxNames = { duo: 2, group: MAX_GROUP, teams: MAX_TEAMS }[mode]
  const colors = teams ? TEAM_COLORS : PLAYER_COLORS
  const goal = TEAM_GOALS.includes(settings.teamGoal) ? settings.teamGoal : DEFAULT_TEAM_GOAL
  const stored = settings[NAME_KEY[mode]] ?? []
  const names = stored.length >= minNames ? stored : [...stored, ...Array(minNames - stored.length).fill('')]
  const setNames = (next) => set({ [NAME_KEY[mode]]: next })
  const setName = (i, v) => setNames(names.map((n, j) => (j === i ? v : n)))

  const start = () => onStart({ mode, names, cards: buildDeck(themes, validSelected), winScore: goal })

  return (
    <div className="h-full w-full overflow-y-auto p-3 sm:p-5">
      <div className="mx-auto max-w-5xl flex flex-col gap-3 min-h-full">
        <header className="flex items-center gap-3">
          <IconButton label="Voltar" onClick={onBack}>
            <ArrowLeft size={18} />
          </IconButton>
          <div className="flex items-baseline gap-2">
            <h1 className="font-display text-2xl sm:text-3xl font-black tracking-[0.25em] text-amber-dial">SINTONIA</h1>
            <span className="text-xs text-cream-400 font-display hidden sm:inline">ache a frequência certa</span>
          </div>
          <div className="ml-auto flex gap-2">
            <MuteButton muted={settings.muted} onToggle={onToggleMute} />
            <FullscreenButton />
          </div>
        </header>
        <RotateHint />

        <div className="grid gap-3 landscape:grid-cols-[1fr_1.15fr] md:grid-cols-[1fr_1.15fr] flex-1">
          {/* Coluna 1: modo + nomes */}
          <section className="plate rounded-2xl p-3 flex flex-col gap-2.5">
            <h2 className="font-display text-xs tracking-widest text-cream-400">MODO</h2>
            <div className="grid grid-cols-3 gap-2">
              <ModeCard active={mode === 'duo'} onClick={() => set({ mode: 'duo' })} icon={<InfinityIcon size={18} />} title="Dupla" desc="2 pessoas, sem fim" />
              <ModeCard active={mode === 'group'} onClick={() => set({ mode: 'group' })} icon={<Users size={18} />} title="Grupo" desc={`3+ pessoas, até ${WIN_SCORE}`} />
              <ModeCard active={mode === 'teams'} onClick={() => set({ mode: 'teams' })} icon={<Shield size={18} />} title="Times" desc={`${MIN_TEAMS} a ${MAX_TEAMS} times, até ${goal}`} />
            </div>
            <p className="text-[11px] text-cream-400 leading-snug">{MODE_HELP[mode]}</p>

            {teams && <GoalPicker goal={goal} onChange={(teamGoal) => set({ teamGoal })} />}

            <h2 className="font-display text-xs tracking-widest text-cream-400">{teams ? 'TIMES' : 'PESSOAS'}</h2>
            <div className="grid grid-cols-2 gap-2">
              {names.map((n, i) => (
                <div key={i} className="relative flex items-center">
                  <span className="absolute left-2.5 size-3 rounded-full ring-2 ring-black/40" style={{ background: colors[i % colors.length] }} />
                  <input
                    value={n}
                    onChange={(e) => setName(i, e.target.value)}
                    maxLength={16}
                    placeholder={teams ? defaultTeamName(i) : `Pessoa ${i + 1}`}
                    className="lcd w-full rounded-lg py-2 pl-7 pr-7 text-sm outline-none focus:ring-1 focus:ring-amber-dial placeholder:text-[#9fe3b0]/40"
                  />
                  {names.length > minNames && (
                    <button
                      onClick={() => setNames(names.filter((_, j) => j !== i))}
                      className="absolute right-1.5 text-cream-400 p-0.5"
                      aria-label={teams ? 'Remover time' : 'Remover pessoa'}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
              {names.length < maxNames && (
                <button
                  onClick={() => setNames([...names, ''])}
                  className="flex items-center justify-center gap-1 rounded-lg border border-dashed border-walnut-600 text-cream-400 text-sm py-2"
                >
                  <Plus size={14} /> {teams ? 'Time' : 'Pessoa'}
                </button>
              )}
            </div>

            <div className="mt-auto flex flex-col gap-2 pt-1">
              {savedGame && (
                <Key variant="teal" onClick={onResume} className="w-full">
                  <RotateCcw size={16} /> Continuar partida (rodada {savedGame.round})
                </Key>
              )}
              <Key variant="primary" onClick={start} disabled={deckSize === 0} className="w-full py-3 text-base">
                <Play size={18} fill="currentColor" /> {savedGame ? 'Nova partida' : 'Jogar'}
              </Key>
            </div>
          </section>

          {/* Coluna 2: temas */}
          <section className="plate rounded-2xl p-3 flex flex-col gap-2 min-h-0">
            <ThemePicker themes={themes} selected={validSelected} deckSize={deckSize} onChange={(ids) => set({ themes: ids })} />
            <p className="text-[11px] text-cream-400 leading-snug">
              Durante o jogo você também pode usar o <b className="text-cream-200">Espectro Livre</b>: deixar em branco e falar os lados em
              voz alta, ou escrever os dois lados na hora.
            </p>
            <Key variant="ghost" onClick={onEditor} className="mt-auto w-full">
              <Pencil size={16} /> Criar e excluir cartas
            </Key>
          </section>
        </div>
      </div>
    </div>
  )
}

export function ModeCard({ active, onClick, icon, title, desc }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xl border px-2.5 py-2 text-left transition ${
        active ? 'border-amber-dial bg-amber-dial/10' : 'border-walnut-600 bg-walnut-800/60 opacity-75'
      }`}
    >
      <div className={`flex items-center gap-1.5 font-display font-bold tracking-wider text-sm ${active ? 'text-amber-dial' : 'text-cream-200'}`}>
        {icon} {title}
      </div>
      <p className="text-[11px] text-cream-400 mt-0.5 leading-tight">{desc}</p>
    </button>
  )
}

export const MODE_HELP = {
  duo: 'Vocês se revezam: uma dá a dica e a outra posiciona o ponteiro e pontua.',
  group:
    'A cada rodada uma pessoa é a narradora e as outras posicionam cada uma o seu ponteiro, sem ver o das outras. A narradora ganha +1 se a maioria pontuar e +3 se a maioria acertar o 4.',
  teams:
    'Os times se revezam: uma pessoa do time dá a dica e o resto entra em acordo sobre onde pôr o ponteiro. Quando alguém bate a meta, a volta termina antes de sair quem venceu.',
}

export function selectedThemes(themes, settings) {
  const selected = settings.themes ?? themes.filter((t) => !t.adult).map((t) => t.id)
  return selected.filter((id) => themes.some((t) => t.id === id))
}

export function GoalPicker({ goal, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <h2 className="font-display text-xs tracking-widest text-cream-400">JOGAR ATÉ</h2>
      {TEAM_GOALS.map((g) => (
        <button
          key={g}
          onClick={() => onChange(g)}
          aria-pressed={g === goal}
          className={`flex-1 rounded-lg border py-1.5 font-display font-bold text-sm transition ${
            g === goal ? 'border-amber-dial bg-amber-dial/10 text-amber-dial' : 'border-walnut-600 bg-walnut-800/60 text-cream-400'
          }`}
        >
          {g}
        </button>
      ))}
    </div>
  )
}

export function ThemePicker({ themes, selected, deckSize, onChange }) {
  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  return (
    <>
      <div className="flex items-center">
        <h2 className="font-display text-xs tracking-widest text-cream-400">TEMAS</h2>
        <span className="ml-2 lcd rounded px-1.5 text-[11px]">{deckSize} cartas</span>
        <button
          onClick={() => onChange(selected.length === themes.length ? [] : themes.map((t) => t.id))}
          className="ml-auto text-xs text-cream-400 underline underline-offset-2"
        >
          {selected.length === themes.length ? 'Limpar' : 'Todos'}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {themes.map((t) => {
          const on = selected.includes(t.id)
          return (
            <button
              key={t.id}
              onClick={() => toggle(t.id)}
              className={`relative flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition ${
                on ? 'border-amber-dial bg-amber-dial/10 text-cream-50' : 'border-walnut-600 bg-walnut-800/60 text-cream-400'
              }`}
            >
              <ThemeIcon name={t.icon} size={18} className={on ? 'text-amber-dial' : ''} />
              <span className="text-sm leading-tight flex-1">
                {t.name}
                <span className="block text-[10px] font-display opacity-60">{t.cards.length} cartas</span>
              </span>
              {on && <Check size={16} className="text-amber-dial" />}
            </button>
          )
        })}
      </div>
    </>
  )
}
