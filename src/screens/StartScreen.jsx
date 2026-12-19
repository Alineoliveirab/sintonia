import { Smartphone, Users } from 'lucide-react'
import { FullscreenButton, MuteButton, RotateHint } from '../components/ui.jsx'
import { buttonClick } from '../audio/sfx.js'

export default function StartScreen({ muted, onToggleMute, onSingle, onOnline }) {
  return (
    <div className="h-full w-full overflow-y-auto p-3 sm:p-5">
      <div className="mx-auto max-w-3xl flex flex-col gap-3 min-h-full">
        <header className="flex justify-end gap-2">
          <MuteButton muted={muted} onToggle={onToggleMute} />
          <FullscreenButton />
        </header>
        <div className="text-center my-auto">
          <h1 className="font-display text-4xl sm:text-5xl font-black tracking-[0.25em] text-amber-dial pl-[0.25em]">SINTONIA</h1>
          <p className="text-sm text-cream-400 font-display mt-1">ache a frequência certa</p>
        </div>
        <RotateHint />
        <div className="grid gap-3 landscape:grid-cols-2 sm:grid-cols-2 mb-auto">
          <Choice onClick={onSingle} icon={<Smartphone size={26} />} title="Uma única tela" desc="Todo mundo joga no mesmo aparelho, passando de mão em mão." />
          {onOnline && (
            <Choice onClick={onOnline} icon={<Users size={26} />} title="Criar / entrar em sala" desc="Cada pessoa no próprio aparelho, com um código para entrar." />
          )}
        </div>
      </div>
    </div>
  )
}

function Choice({ onClick, icon, title, desc }) {
  return (
    <button
      type="button"
      onClick={() => {
        buttonClick()
        onClick()
      }}
      className="plate rounded-2xl border border-walnut-600 p-4 flex items-center gap-4 text-left active:translate-y-px"
    >
      <span className="grid place-items-center size-12 rounded-xl bg-amber-dial text-walnut-950 shrink-0">{icon}</span>
      <span>
        <span className="block font-display font-black tracking-wider uppercase text-cream-50">{title}</span>
        <span className="block text-xs text-cream-400 leading-snug mt-1">{desc}</span>
      </span>
    </button>
  )
}
