'use client'

import { useEffect, useState } from 'react'
import { mutate } from 'swr'
import { RingsLoader } from '@/components/app/rings-loader'
import { cn } from '@/lib/utils'

const TRIGGER = 70
const MAX = 110
const TOP_EDGE = 120

/** The closest element between `from` and `root` that scrolls vertically, if any. */
function scrollerOf(from: Element | null, root: HTMLElement): HTMLElement | null {
  for (let el = from; el && el !== root.parentElement; el = el.parentElement) {
    if (!(el instanceof HTMLElement)) continue
    const { overflowY } = getComputedStyle(el)
    if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight) return el
  }
  return null
}

/**
 * Pull down from the top of any screen to reload it (touch screens). Revalidates everything the
 * screen loaded. Mounted once around all screens; sheets, dialogs and [data-no-pull] areas
 * (the Match cards) are left alone.
 */
export function PullToRefresh({ target, className }: { target: React.RefObject<HTMLElement | null>; className?: string }) {
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    const root = target.current
    if (!root) return
    let start: { x: number; y: number; scroller: HTMLElement | null } | null = null
    let current = 0

    const onStart = (e: TouchEvent) => {
      start = null
      if (refreshing || e.touches.length > 1) return
      const el = e.target instanceof Element ? e.target : null
      const t = e.touches[0]
      if (el?.closest('[role="dialog"]')) return
      // Over the Match cards only a pull that starts at the top edge counts.
      if (el?.closest('[data-no-pull]') && t.clientY - root.getBoundingClientRect().top > TOP_EDGE) return
      const scroller = scrollerOf(el, root)
      if (scroller && scroller.scrollTop > 0) return
      // Pages that scroll the whole window (the admin panel) only pull from the very top.
      if (window.scrollY > 0) return
      start = { x: t.clientX, y: t.clientY, scroller }
    }
    const onMove = (e: TouchEvent) => {
      if (!start) return
      const t = e.touches[0]
      const dy = t.clientY - start.y
      // Sideways swipes (Match cards, carousels) are not pulls.
      if (dy <= 0 || Math.abs(t.clientX - start.x) > dy || (start.scroller?.scrollTop ?? 0) > 0 || window.scrollY > 0) {
        if (current) setPull((current = 0))
        if (dy <= 0 || Math.abs(t.clientX - start.x) > dy) start = null
        return
      }
      // Resistance: the further you pull, the slower it follows.
      current = Math.min(MAX, dy * 0.5)
      setPull(current)
      if (e.cancelable) e.preventDefault()
    }
    const onEnd = async () => {
      if (!start) return
      start = null
      if (current >= TRIGGER) {
        setRefreshing(true)
        setPull(TRIGGER)
        navigator.vibrate?.(10)
        await Promise.all([mutate(() => true), new Promise((r) => setTimeout(r, 900))])
        setRefreshing(false)
      }
      current = 0
      setPull(0)
    }

    root.addEventListener('touchstart', onStart, { passive: true })
    root.addEventListener('touchmove', onMove, { passive: false })
    root.addEventListener('touchend', onEnd)
    root.addEventListener('touchcancel', onEnd)
    return () => {
      root.removeEventListener('touchstart', onStart)
      root.removeEventListener('touchmove', onMove)
      root.removeEventListener('touchend', onEnd)
      root.removeEventListener('touchcancel', onEnd)
    }
  }, [target, refreshing])

  if (!pull && !refreshing) return null
  const ready = pull >= TRIGGER
  return (
    <div
      aria-live="polite"
      className={cn('pointer-events-none absolute inset-x-0 top-0 z-50 flex justify-center', !pull && 'transition-transform', className)}
      style={{ transform: `translateY(${pull + 24}px)` }}
    >
      <span className="flex h-10 items-center justify-center rounded-full bg-background/90 px-3 shadow-lg backdrop-blur">
        {refreshing ? (
          <RingsLoader label="Actualizando" className="w-12" />
        ) : (
          <RingsLoader progress={pull / TRIGGER} label={ready ? 'Soltá para actualizar' : 'Tirá para actualizar'} className="w-12" />
        )}
      </span>
    </div>
  )
}
