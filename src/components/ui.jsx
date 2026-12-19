import { Briefcase, Clapperboard, Coffee, Flame, Heart, House, Maximize, Mic2, Minimize, PersonStanding, Scale, Shuffle, Smartphone, Smile, Sparkles, Users, Volume2, VolumeX, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { buttonClick } from '../audio/sfx.js'

export const THEME_ICONS = { Flame, Clapperboard, Mic2, Coffee, Shuffle, Sparkles, Smile, PersonStanding, Heart, Users, House, Briefcase, Smartphone, Wallet, Scale }

export function ThemeIcon({ name, ...props }) {
  const Icon = THEME_ICONS[name] ?? Sparkles
  return <Icon {...props} />
}

const VARIANTS = {
  primary: 'bg-amber-dial text-walnut-950',
  teal: 'bg-teal-dial text-cream-50',
  coral: 'bg-coral-dial text-walnut-950',
  dark: 'bg-walnut-700 text-cream-50',
  ghost: 'bg-transparent text-cream-200 !shadow-none border border-walnut-600',
}

export function Key({ variant = 'dark', className = '', children, onClick, silent, ...rest }) {
  return (
    <button
      type="button"
      className={`key inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-display font-bold uppercase tracking-wider text-sm ${VARIANTS[variant]} ${className}`}
      onClick={(e) => {
        if (!silent) buttonClick()
        onClick?.(e)
      }}
      {...rest}
    >
      {children}
    </button>
  )
}

export function IconButton({ label, children, onClick, active }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        buttonClick()
        onClick?.(e)
      }}
      className={`grid place-items-center size-9 shrink-0 rounded-lg border border-walnut-600 bg-walnut-800 text-cream-200 active:translate-y-px ${active ? 'ring-1 ring-amber-dial text-amber-dial' : ''}`}
    >
      {children}
    </button>
  )
}

export function MuteButton({ muted, onToggle }) {
  return (
    <IconButton label={muted ? 'Ativar som' : 'Silenciar'} onClick={onToggle}>
      {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
    </IconButton>
  )
}

export function FullscreenButton() {
  const [fs, setFs] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const h = () => setFs(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', h)
    return () => document.removeEventListener('fullscreenchange', h)
  }, [])
  if (!document.documentElement.requestFullscreen) return null
  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else {
        await document.documentElement.requestFullscreen()
        await screen.orientation?.lock?.('landscape').catch(() => {})
      }
    } catch {
      /* navegador recusou */
    }
  }
  return (
    <IconButton label={fs ? 'Sair da tela cheia' : 'Tela cheia (horizontal)'} onClick={toggle}>
      {fs ? <Minimize size={18} /> : <Maximize size={18} />}
    </IconButton>
  )
}

export function RotateHint() {
  return (
    <div className="landscape:hidden md:hidden text-center text-xs text-cream-400 bg-walnut-800/80 border border-walnut-600 rounded-lg px-3 py-1.5">
      Dica: gire o celular na horizontal para o dial ficar maior.
    </div>
  )
}
