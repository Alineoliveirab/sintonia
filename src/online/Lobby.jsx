import { useState } from 'react'
import { Crown, DoorOpen, Infinity as InfinityIcon, Play, Plus, Share2, Shield, Users, X } from 'lucide-react'
import { FullscreenButton, IconButton, Key, MuteButton } from '../components/ui.jsx'
import { GoalPicker, MODE_HELP, ModeCard, ThemePicker, selectedThemes } from '../screens/HomeScreen.jsx'
import { MAX_GROUP, MAX_TEAMS, MIN_TEAMS, PLAYER_COLORS, TEAM_COLORS, WIN_SCORE, defaultTeamName } from '../game/engine.js'
import { buildDeck } from '../game/themes.js'
import { randomSeed } from '../game/rng.js'
import { startProblem, teamOf } from '../game/online.js'
import { kick, setConfig, setTeam, startGame } from './room.js'
import { inviteLink } from './session.js'

const MODE_NAME = { duo: 'Dupla', group: 'Grupo', teams: 'Times' }

export default function Lobby({ room, themes, settings, setSettings, onToggleMute, onLeave }) {
  const { code, uid, members, config, isHost, hostUid } = room
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const teams = config.mode === 'teams'
  const online = members.filter((m) => m.online)
  const selected = selectedThemes(themes, settings)
  const cards = buildDeck(themes, selected)
  const problem = startProblem(config, online) ?? (cards.length === 0 ? 'Escolha pelo menos um tema.' : null)

  const change = (patch) => setConfig(code, { ...config, ...patch }).catch(() => setError('Não consegui salvar. Tente de novo.'))
  const kickFn = (m) => (isHost && m.uid !== uid ? () => kick(code, m.uid) : null)

  const start = async () => {
    setBusy(true)
    setError('')
    try {
      await startGame(code, { config, members: online, cards, seed: randomSeed() })
    } catch (e) {
      console.error(e)
      setError('Não consegui começar. Tente de novo.')
      setBusy(false)
    }
  }

  return (
    <div className="h-full w-full overflow-y-auto p-3 sm:p-4">
      <div className="mx-auto max-w-5xl flex flex-col gap-3 min-h-full">
        <header className="flex items-center gap-2">
          <IconButton label="Sair da sala" onClick={onLeave}>
            <DoorOpen size={18} />
          </IconButton>
          <span className="font-display text-xs tracking-widest text-cream-400 hidden sm:inline">SALA</span>
          <b className="lcd rounded-lg px-3 py-0.5 text-2xl font-black tracking-[0.25em]" data-testid="code">
            {code}
          </b>
          <Invite code={code} />
          <div className="ml-auto flex gap-2">
            <MuteButton muted={settings.muted} onToggle={onToggleMute} />
            <span className="hidden sm:block landscape:block">
              <FullscreenButton />
            </span>
          </div>
        </header>

        <div className="grid gap-3 landscape:grid-cols-2 md:grid-cols-2 flex-1">
          <section className="plate rounded-2xl p-3 flex flex-col gap-2 self-start w-full landscape:sticky landscape:top-0">
            <h2 className="font-display text-xs tracking-widest text-cream-400">NA SALA · {online.length}</h2>
            {teams ? (
              <div className="flex flex-col gap-2">
                {config.teamNames.map((name, t) => {
                  const mine = online.filter((m, i) => teamOf(m, i, config.teamNames.length) === t)
                  const here = mine.some((m) => m.uid === uid)
                  return (
                    <div key={t} className="rounded-xl border border-walnut-600 p-2" style={{ borderLeft: `5px solid ${TEAM_COLORS[t]}` }}>
                      <div className="flex items-center gap-2 mb-1">
                        {isHost ? (
                          <TeamName value={name} index={t} onSave={(v) => change({ teamNames: config.teamNames.map((x, j) => (j === t ? v : x)) })} />
                        ) : (
                          <b className="text-sm truncate">{name}</b>
                        )}
                        {!here && (
                          <button onClick={() => setTeam(code, uid, t)} className="ml-auto text-xs text-amber-dial underline underline-offset-2 shrink-0 py-1">
                            Entrar neste time
                          </button>
                        )}
                        {isHost && config.teamNames.length > MIN_TEAMS && (
                          <button
                            onClick={() => change({ teamNames: config.teamNames.filter((_, j) => j !== t) })}
                            className={`text-cream-400 p-1 ${here ? 'ml-auto' : ''}`}
                            aria-label={`Remover ${name}`}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {mine.map((m) => (
                          <Person key={m.uid} m={m} me={uid} host={hostUid} onKick={kickFn(m)} />
                        ))}
                        {!mine.length && <span className="text-xs text-cream-400">Ninguém ainda</span>}
                      </div>
                    </div>
                  )
                })}
                {isHost && config.teamNames.length < MAX_TEAMS && (
                  <button
                    onClick={() => change({ teamNames: [...config.teamNames, freeName(config.teamNames)] })}
                    className="flex items-center justify-center gap-1 rounded-lg border border-dashed border-walnut-600 text-cream-400 text-sm py-2"
                  >
                    <Plus size={14} /> Adicionar time
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {online.map((m, i) => (
                  <Person key={m.uid} m={m} color={PLAYER_COLORS[i % PLAYER_COLORS.length]} me={uid} host={hostUid} onKick={kickFn(m)} />
                ))}
              </div>
            )}
            <div className="mt-auto pt-2">
              {error && (
                <p role="alert" className="text-sm text-coral-dial mb-2">
                  {error}
                </p>
              )}
              {isHost ? (
                <>
                  {problem && <p className="text-xs text-cream-400 text-center mb-2">{problem}</p>}
                  <Key variant="primary" onClick={start} disabled={!!problem || busy} className="w-full py-3 text-base">
                    <Play size={18} fill="currentColor" /> Começar
                  </Key>
                </>
              ) : (
                <p className="text-sm text-cream-200 text-center animate-blink">
                  Esperando {members.find((m) => m.uid === hostUid)?.name ?? 'alguém'} começar…
                </p>
              )}
            </div>
          </section>

          <section className="plate rounded-2xl p-3 flex flex-col gap-2.5">
            {isHost ? (
              <>
                <h2 className="font-display text-xs tracking-widest text-cream-400">MODO</h2>
                <div className="grid grid-cols-3 gap-2">
                  <ModeCard active={config.mode === 'duo'} onClick={() => change({ mode: 'duo' })} icon={<InfinityIcon size={18} />} title="Dupla" desc="2 pessoas, sem fim" />
                  <ModeCard active={config.mode === 'group'} onClick={() => change({ mode: 'group' })} icon={<Users size={18} />} title="Grupo" desc={`3 a ${MAX_GROUP}, até ${WIN_SCORE}`} />
                  <ModeCard active={teams} onClick={() => change({ mode: 'teams' })} icon={<Shield size={18} />} title="Times" desc={`${MIN_TEAMS} a ${MAX_TEAMS}, até ${config.goal}`} />
                </div>
                {teams && <GoalPicker goal={config.goal} onChange={(goal) => change({ goal })} />}
                <p className="text-[11px] text-cream-400 leading-snug">{MODE_HELP[config.mode]}</p>
                <ThemePicker themes={themes} selected={selected} deckSize={cards.length} onChange={(ids) => setSettings((s) => ({ ...s, themes: ids }))} />
              </>
            ) : (
              <>
                <h2 className="font-display text-xs tracking-widest text-cream-400">COMO VAI SER</h2>
                <p className="font-display font-black text-lg text-amber-dial">
                  {MODE_NAME[config.mode]}
                  {config.mode !== 'duo' && ` · até ${teams ? config.goal : WIN_SCORE} pontos`}
                </p>
                <p className="text-sm text-cream-200 leading-snug">{MODE_HELP[config.mode]}</p>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

const freeName = (names) => {
  for (let i = 0; ; i++) if (!names.includes(defaultTeamName(i))) return defaultTeamName(i)
}

function TeamName({ value, index, onSave }) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  if (seen !== value) {
    setSeen(value)
    setText(value)
  }
  return (
    <input
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => text !== value && onSave(text.trim() || defaultTeamName(index))}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      maxLength={16}
      aria-label={`Nome do time ${index + 1}`}
      className="bg-transparent font-bold text-sm min-w-0 w-28 border-b border-dashed border-walnut-600 outline-none focus:border-amber-dial"
    />
  )
}

function Person({ m, color, me, host, onKick }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-walnut-800 border border-walnut-600 px-2.5 py-1 text-sm">
      {color && <span className="size-2.5 rounded-full shrink-0" style={{ background: color }} />}
      {m.name}
      {m.uid === me && <span className="text-cream-400 text-xs">(você)</span>}
      {m.uid === host && <Crown size={13} className="text-amber-dial" aria-label="Comanda a sala" />}
      {onKick && (
        <button onClick={onKick} aria-label={`Remover ${m.name}`} className="text-cream-400 -mr-1 p-0.5">
          <X size={13} />
        </button>
      )}
    </span>
  )
}

function Invite({ code }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = inviteLink(code)
    const text = `Vem jogar Sintonia! Código da sala: ${code}`
    try {
      if (navigator.share) await navigator.share({ title: 'Sintonia', text, url })
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      /* fechou o compartilhamento */
    }
  }
  return (
    <Key variant="teal" onClick={share} className="!px-3 !py-2 !text-xs">
      <Share2 size={14} /> {copied ? 'Link copiado' : 'Convidar'}
    </Key>
  )
}
