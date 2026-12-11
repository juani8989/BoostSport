import { cn } from '@/lib/utils'

// Five interlaced rings that draw themselves one after another, then erase and start again.
// Used as the pull-to-refresh sign and on every loading screen. The dash is a bit longer than the
// ring (101 of 100) so a drawn ring has no seam, and the gap longer still so a hidden one leaves no tick.
const R = 20
const W = 3.6
const RINGS = [
  { x: 25, y: 20, c: 'var(--color-olympic-blue)' },
  { x: 47.5, y: 40, c: 'var(--color-olympic-yellow)' },
  { x: 70, y: 20, c: 'var(--foreground)' },
  { x: 92.5, y: 40, c: 'var(--color-olympic-green)' },
  { x: 115, y: 20, c: 'var(--color-olympic-red)' },
]

// Where neighbouring rings cross: at one crossing the left ring goes over, at the other under.
const CROSSINGS = RINGS.slice(0, -1).flatMap((a, i) => {
  const b = RINGS[i + 1]
  const dx = b.x - a.x
  const dy = b.y - a.y
  const d = Math.hypot(dx, dy)
  const h = Math.sqrt(R * R - (d / 2) ** 2)
  const mx = a.x + dx / 2
  const my = a.y + dy / 2
  return [
    { x: mx - (dy * h) / d, y: my + (dx * h) / d, top: i },
    { x: mx + (dy * h) / d, y: my - (dx * h) / d, top: i + 1 },
  ]
})

/** `progress` (0 to 1) draws the rings by hand, as you pull; without it they loop. */
export function RingsLoader({ progress, label = 'Cargando', className }: { progress?: number; label?: string; className?: string }) {
  const looping = progress === undefined
  const ringStyle = (i: number): React.CSSProperties =>
    looping
      ? { animationDelay: `${i * 0.2}s` }
      : { strokeDashoffset: 102 * (1 - Math.min(1, Math.max(0, progress * 5 - i))) }
  const ring = (i: number, extra?: React.SVGProps<SVGCircleElement>) => (
    <circle
      cx={RINGS[i].x}
      cy={RINGS[i].y}
      r={R}
      fill="none"
      stroke={RINGS[i].c}
      strokeWidth={W}
      strokeLinecap="butt"
      pathLength={100}
      strokeDasharray="101 102"
      transform={`rotate(-90 ${RINGS[i].x} ${RINGS[i].y})`}
      className={cn(looping && 'animate-[rings-draw_3s_ease-in-out_infinite]')}
      style={ringStyle(i)}
      {...extra}
    />
  )
  const id = `rings-${looping ? 'loop' : 'pull'}`

  return (
    <svg viewBox="0 -2 140 64" role="img" aria-label={label} className={cn('w-14 overflow-visible', className)}>
      <defs>
        {CROSSINGS.map((p, k) => (
          <clipPath key={k} id={`${id}-${k}`}>
            <circle cx={p.x} cy={p.y} r={W * 1.6} />
          </clipPath>
        ))}
      </defs>
      {RINGS.map((_, i) => (
        <g key={i}>{ring(i)}</g>
      ))}
      {/* The ring on top is drawn again over each crossing, with a gap around it, so they weave. */}
      {CROSSINGS.map((p, k) => (
        <g key={k} clipPath={`url(#${id}-${k})`}>
          {ring(p.top, { stroke: 'var(--background)', strokeWidth: W + 2.4 })}
          {ring(p.top)}
        </g>
      ))}
    </svg>
  )
}
