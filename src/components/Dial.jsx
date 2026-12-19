import { useEffect, useRef, useState } from 'react'
import { SCORE_BANDS } from '../game/engine.js'
import { coverClose, pointerTick, ratchetTick } from '../audio/sfx.js'

// Geometria (unidades do viewBox)
const CX = 200
const CY = 200
const R_WHEEL = 176
const R_FACE = 194
const NOTCHES = 24 // quantos "cliques" da catraca por volta

// Ângulo do jogo: 0 = esquerda, 90 = topo, 180 = direita
function pt(angle, r) {
  const a = (angle * Math.PI) / 180
  return [CX - r * Math.cos(a), CY - r * Math.sin(a)]
}

function wedge(a1, a2, r) {
  const [x1, y1] = pt(a1, r)
  const [x2, y2] = pt(a2, r)
  const large = a2 - a1 > 180 ? 1 : 0
  return `M${CX},${CY} L${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} Z`
}

const BAND_COLORS = { 2: '#e9b949', 3: '#e2703a', 4: '#1f8a86' }

// peekable: mostra a alça para puxar a tampa com o dedo e rever o alvo
// pointers: [{ key, angle, color, label }] — ponteiros visíveis no momento
export default function Dial({ phase, target, pointers = [], coverOpen, draggable, peekable, onGuess, onSpinDone }) {
  const svgRef = useRef(null)
  const wheelRef = useRef(null)
  const rotRef = useRef(target - 90)
  const draggingRef = useRef(false)
  const lastTickRef = useRef(null)
  const [peek, setPeek] = useState(null) // graus que a tampa está levantada (null = não está puxando)

  const applyRotation = (deg) => {
    rotRef.current = deg
    wheelRef.current?.setAttribute('transform', `rotate(${deg} ${CX} ${CY})`)
  }

  // Posição da roda fora do giro (ex.: partida retomada)
  useEffect(() => {
    if (phase !== 'spinning') applyRotation(target - 90)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])

  // Animação do giro com desaceleração + catraca
  useEffect(() => {
    if (phase !== 'spinning') return
    const start = rotRef.current
    const finalBase = target - 90
    const delta = (((finalBase - start) % 360) + 360) % 360
    const spins = 3 + Math.floor(Math.random() * 2)
    const total = spins * 360 + delta
    const duration = 3000 + spins * 250
    const notchSize = 360 / NOTCHES
    let lastNotch = Math.floor(start / notchSize)
    let lastSound = 0
    let raf
    const t0 = performance.now()

    const frame = (now) => {
      const p = Math.min(1, (now - t0) / duration)
      const eased = 1 - Math.pow(1 - p, 4)
      const rot = start + total * eased
      applyRotation(rot)
      const notch = Math.floor(rot / notchSize)
      if (notch !== lastNotch && now - lastSound > 28) {
        ratchetTick()
        lastSound = now
      }
      lastNotch = notch
      if (p < 1) raf = requestAnimationFrame(frame)
      else {
        applyRotation(finalBase)
        onSpinDone?.()
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // ── Arrastar o ponteiro ──────────────────────────────────────────────────
  const angleFromEvent = (e) => {
    const svg = svgRef.current
    const m = svg.getScreenCTM()
    if (!m) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    const dx = p.x - CX
    const dy = CY - p.y
    if (dy < 0) return dx < 0 ? 0 : 180
    return (Math.atan2(dy, -dx) * 180) / Math.PI
  }

  const moveTo = (e) => {
    const a = angleFromEvent(e)
    if (a == null) return
    const tick = Math.floor(a / 3)
    if (tick !== lastTickRef.current) {
      pointerTick()
      lastTickRef.current = tick
    }
    onGuess?.(a)
  }

  // ── Puxar a tampa (rever o alvo) ─────────────────────────────────────────
  // A tampa abre a partir da direita e acompanha o dedo; ao soltar, fecha.
  const peeking = peekable && peek != null
  const onPeekDown = (e) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setPeek(0)
  }
  const onPeekMove = (e) => {
    if (!peeking) return
    e.stopPropagation()
    const a = angleFromEvent(e)
    if (a == null) return
    const lifted = 180 - a
    if (Math.floor(lifted / 12) !== Math.floor(peek / 12)) ratchetTick()
    setPeek(lifted)
  }
  const onPeekUp = (e) => {
    e.stopPropagation()
    if (peek > 0) coverClose()
    setPeek(null)
  }
  const coverDeg = coverOpen ? -180 : peeking ? -peek : 0

  const onPointerDown = (e) => {
    if (!draggable || peeking) return
    draggingRef.current = true
    svgRef.current.setPointerCapture?.(e.pointerId)
    moveTo(e)
  }
  const onPointerMove = (e) => {
    if (draggable && draggingRef.current) moveTo(e)
  }
  const onPointerUp = () => {
    draggingRef.current = false
  }

  // Marcas do mostrador (anel externo)
  const ticks = []
  for (let a = 0; a <= 180; a += 5) {
    const major = a % 15 === 0
    const [x1, y1] = pt(a, R_FACE - 2)
    const [x2, y2] = pt(a, R_FACE - (major ? 13 : 8))
    ticks.push(
      <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3b2f25" strokeWidth={major ? 2 : 1} strokeLinecap="round" />,
    )
  }

  const bands = [...SCORE_BANDS].reverse() // desenha 2 → 3 → 4
  const labelSpots = [
    { a: 90, n: 4 },
    { a: 90 - 7, n: 3 },
    { a: 90 + 7, n: 3 },
    { a: 90 - 14, n: 2 },
    { a: 90 + 14, n: 2 },
  ]


  return (
    <svg
      ref={svgRef}
      viewBox="-8 -8 416 246"
      className={`w-full h-full select-none ${draggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
      style={{ touchAction: 'none' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      role="img"
      aria-label="Roleta"
    >
      <defs>
        <clipPath id="upper">
          <rect x="-10" y="-10" width="420" height={CY + 10} />
        </clipPath>
        <radialGradient id="face" cx="50%" cy="100%" r="100%">
          <stop offset="0%" stopColor="#fbf3e1" />
          <stop offset="100%" stopColor="#e9dcc0" />
        </radialGradient>
        <linearGradient id="bezel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d9d3c7" />
          <stop offset="45%" stopColor="#8c857a" />
          <stop offset="100%" stopColor="#4a443c" />
        </linearGradient>
        <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1d4a55" />
          <stop offset="100%" stopColor="#0f2a31" />
        </linearGradient>
        <radialGradient id="knob" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#f2efe8" />
          <stop offset="55%" stopColor="#a19a8e" />
          <stop offset="100%" stopColor="#3f3a33" />
        </radialGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Moldura metálica */}
      <path d={wedge(0, 180, R_FACE + 8)} fill="url(#bezel)" />
      <path d={wedge(0, 180, R_FACE)} fill="url(#face)" />
      {ticks}

      <g clipPath="url(#upper)">
        {/* Roda interna com as faixas de pontuação */}
        <g ref={wheelRef} transform={`rotate(${rotRef.current} ${CX} ${CY})`}>
          {bands.map((b) => (
            <path
              key={b.points}
              d={wedge(90 - b.halfWidth, 90 + b.halfWidth, R_WHEEL)}
              fill={BAND_COLORS[b.points]}
              stroke="#fbf3e1"
              strokeWidth="1"
            />
          ))}
          {labelSpots.map(({ a, n }, i) => {
            const [x, y] = pt(a, R_WHEEL - 20)
            return (
              <text
                key={i}
                x={x}
                y={y}
                fill="#fffaf0"
                fontSize="15"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${a - 90} ${x} ${y})`}
              >
                {n}
              </text>
            )
          })}
        </g>

        {/* Tampa móvel — gira para baixo e some pelo recorte */}
        <g
          style={{
            transform: `rotate(${coverDeg}deg)`,
            transformOrigin: `${CX}px ${CY}px`,
            transition: peeking ? 'none' : `transform ${peekable ? '0.35s ease-out' : '0.9s cubic-bezier(.65,.05,.3,1.15)'}`,
          }}
        >
          <path d={wedge(0, 180, R_WHEEL + 2)} fill="url(#cover)" stroke="#0a1c21" strokeWidth="2" />
          {[40, 70, 100, 130, 160].map((r) => (
            <path
              key={r}
              d={`M${CX - r},${CY} A${r},${r} 0 0 1 ${CX + r},${CY}`}
              fill="none"
              stroke="#2f6b78"
              strokeWidth="1.2"
              strokeDasharray="2 5"
            />
          ))}
        </g>
      </g>

      {/* Base inferior */}
      <rect x={CX - R_FACE - 8} y={CY} width={(R_FACE + 8) * 2} height="30" rx="6" fill="#2b231c" />
      <rect x={CX - R_FACE - 8} y={CY} width={(R_FACE + 8) * 2} height="3" fill="#00000055" />
      <circle cx="22" cy={CY + 15} r="4" fill="#6b6257" />
      <circle cx="378" cy={CY + 15} r="4" fill="#6b6257" />

      {/* Ponteiros (um por pessoa/time) */}
      {pointers.map((p) => {
        const [nx, ny] = pt(p.angle, R_WHEEL - 4)
        return (
          <g key={p.key} filter="url(#shadow)">
            <line x1={CX} y1={CY} x2={nx} y2={ny} stroke={p.color} strokeWidth="5" strokeLinecap="round" />
            <circle cx={nx} cy={ny} r="9" fill={p.color} stroke="#fff3e6" strokeWidth="2" />
            {p.label && (
              <text
                x={nx}
                y={ny}
                fill="#fff"
                fontSize="10"
                fontWeight="800"
                fontFamily="system-ui, sans-serif"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {p.label}
              </text>
            )}
          </g>
        )
      })}

      {/* Botão central — fixo, não indica nada */}
      <g filter="url(#shadow)">
        <circle cx={CX} cy={CY} r="26" fill="url(#knob)" stroke="#2b261f" strokeWidth="2" />
        <circle cx={CX} cy={CY} r="17" fill="none" stroke="#3f3a3355" strokeWidth="1.5" />
      </g>

      {/* Área de toque maior quando arrastável */}
      {draggable && <rect x="-8" y="-8" width="416" height={CY + 20} fill="transparent" />}

      {/* Alça da tampa — fica na base, fora da área do ponteiro, para ninguém abrir sem querer */}
      {peekable && (
        <g
          className="cursor-grab active:cursor-grabbing"
          style={{ touchAction: 'none' }}
          onPointerDown={onPeekDown}
          onPointerMove={onPeekMove}
          onPointerUp={onPeekUp}
          onPointerCancel={onPeekUp}
          role="button"
          aria-label="Puxar a tampa para rever o alvo"
        >
          <rect x="262" y={CY + 1} width="146" height="37" fill="transparent" />
          <g opacity={peeking ? 0.45 : 1}>
            <rect x="276" y={CY + 4} width="94" height="22" rx="6" fill="#1d4a55" stroke="#4f97a6" strokeWidth="1.2" />
            {[283, 287, 291].map((x) => (
              <line key={x} x1={x} y1={CY + 10} x2={x} y2={CY + 20} stroke="#8fc7d2" strokeWidth="1.4" strokeLinecap="round" />
            ))}
            <text x="331" y={CY + 15.5} fill="#e6f4f6" fontSize="10.5" fontWeight="700" textAnchor="middle" dominantBaseline="central">
              Rever alvo ↑
            </text>
          </g>
        </g>
      )}
    </svg>
  )
}
