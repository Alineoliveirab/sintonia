import { useState } from 'react'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { IconButton, Key, ThemeIcon } from '../components/ui.jsx'
import { uid } from '../storage/local.js'

export default function ThemeEditor({ themes, custom, setCustom, onBack }) {
  const [selectedId, setSelectedId] = useState(themes[0]?.id)
  const [newTheme, setNewTheme] = useState('')
  const theme = themes.find((t) => t.id === selectedId) ?? themes[0]

  const createTheme = () => {
    const name = newTheme.trim()
    if (!name) return
    const id = `c-${uid()}`
    setCustom((c) => ({ ...c, themes: [...c.themes, { id, name, cards: [] }] }))
    setNewTheme('')
    setSelectedId(id)
  }

  const deleteTheme = (id) => {
    if (!confirm('Apagar este tema e todas as cartas dele?')) return
    setCustom((c) => ({ ...c, themes: c.themes.filter((t) => t.id !== id) }))
    setSelectedId(themes[0]?.id)
  }

  const addCard = (left, right) => {
    const card = { id: `u-${uid()}`, left, right }
    setCustom((c) =>
      theme.builtin
        ? { ...c, extraCards: { ...c.extraCards, [theme.id]: [...(c.extraCards[theme.id] ?? []), card] } }
        : { ...c, themes: c.themes.map((t) => (t.id === theme.id ? { ...t, cards: [...t.cards, card] } : t)) },
    )
  }

  const deleteCard = (cardId) => {
    setCustom((c) =>
      theme.builtin
        ? { ...c, extraCards: { ...c.extraCards, [theme.id]: (c.extraCards[theme.id] ?? []).filter((x) => x.id !== cardId) } }
        : { ...c, themes: c.themes.map((t) => (t.id === theme.id ? { ...t, cards: t.cards.filter((x) => x.id !== cardId) } : t)) },
    )
  }

  return (
    <div className="h-full w-full flex flex-col p-2 sm:p-3 gap-2">
      <div className="flex items-center gap-2 shrink-0">
        <IconButton label="Voltar" onClick={onBack}>
          <ArrowLeft size={18} />
        </IconButton>
        <h1 className="font-display font-black tracking-widest text-amber-dial">TEMAS & CARTAS</h1>
        <span className="text-[11px] text-cream-400 hidden sm:inline">salvo neste aparelho</span>
      </div>

      <div className="flex-1 min-h-0 flex flex-col landscape:flex-row md:flex-row gap-2">
        {/* Lista de temas */}
        <aside className="plate rounded-2xl p-2 flex flex-col gap-1.5 landscape:w-60 md:w-64 shrink-0 min-h-0 max-h-[40%] landscape:max-h-none md:max-h-none">
          <div className="flex-1 overflow-y-auto flex flex-col gap-1.5">
            {themes.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm border ${
                  t.id === theme?.id ? 'border-amber-dial bg-amber-dial/10' : 'border-transparent bg-walnut-800/60 text-cream-200'
                }`}
              >
                <ThemeIcon name={t.icon} size={16} className="shrink-0 text-amber-dial" />
                <span className="flex-1 leading-tight">{t.name}</span>
                <span className="text-[10px] font-display opacity-60">{t.cards.length}</span>
              </button>
            ))}
          </div>
          <form
            className="flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              createTheme()
            }}
          >
            <input
              value={newTheme}
              onChange={(e) => setNewTheme(e.target.value)}
              placeholder="Novo tema…"
              maxLength={30}
              className="lcd rounded-lg px-2.5 py-2 text-sm flex-1 min-w-0 outline-none placeholder:text-[#9fe3b0]/40"
            />
            <Key type="submit" variant="primary" className="!px-3" aria-label="Criar tema">
              <Plus size={16} />
            </Key>
          </form>
        </aside>

        {/* Cartas do tema */}
        {theme && (
          <section className="plate rounded-2xl p-3 flex-1 min-h-0 min-w-0 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <ThemeIcon name={theme.icon} size={18} className="text-amber-dial" />
              <h2 className="font-bold">{theme.name}</h2>
              {!theme.builtin && (
                <button onClick={() => deleteTheme(theme.id)} className="ml-auto text-xs text-coral-dial flex items-center gap-1">
                  <Trash2 size={14} /> Apagar tema
                </button>
              )}
            </div>

            <AddCardForm onAdd={addCard} />

            <ul className="flex-1 overflow-y-auto grid gap-1.5 content-start">
              {[...theme.cards].reverse().map((c) => (
                <li key={c.id} className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-center text-sm">
                  <span className="rounded-md bg-cream-50 text-walnut-900 px-2 py-1 truncate">{c.left}</span>
                  <span className="rounded-md bg-teal-dial text-cream-50 px-2 py-1 truncate text-right">{c.right}</span>
                  {c.custom ? (
                    <button onClick={() => deleteCard(c.id)} className="text-cream-400 hover:text-coral-dial p-1" aria-label="Apagar carta">
                      <Trash2 size={15} />
                    </button>
                  ) : (
                    <span className="w-[23px]" />
                  )}
                </li>
              ))}
              {theme.cards.length === 0 && <li className="text-sm text-cream-400">Nenhuma carta ainda. Adicione a primeira acima.</li>}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

function AddCardForm({ onAdd }) {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  return (
    <form
      className="grid grid-cols-[1fr_1fr_auto] gap-1.5"
      onSubmit={(e) => {
        e.preventDefault()
        if (!left.trim() || !right.trim()) return
        onAdd(left.trim(), right.trim())
        setLeft('')
        setRight('')
      }}
    >
      <input
        value={left}
        onChange={(e) => setLeft(e.target.value)}
        placeholder="Lado esquerdo"
        maxLength={40}
        className="rounded-lg bg-cream-50 text-walnut-900 px-2.5 py-2 text-sm outline-none min-w-0"
      />
      <input
        value={right}
        onChange={(e) => setRight(e.target.value)}
        placeholder="Lado direito"
        maxLength={40}
        className="rounded-lg bg-teal-dial text-cream-50 placeholder:text-cream-50/60 px-2.5 py-2 text-sm outline-none min-w-0"
      />
      <Key type="submit" variant="primary" className="!px-3" aria-label="Adicionar carta">
        <Plus size={16} />
      </Key>
    </form>
  )
}
