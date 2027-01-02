"use client"

import { useRef, type ReactNode, type TouchEvent } from "react"

type NewsReaderProps = {
  children: ReactNode
  className: string
  newer?: string
  older?: string
}

export function NewsReader({ children, className, newer, older }: NewsReaderProps) {
  const start = useRef<{ x: number; y: number; time: number; scroll: number } | null>(null)

  function cancel() {
    start.current = null
  }

  function begin(e: TouchEvent<HTMLDivElement>) {
    cancel()
    if (e.touches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1) return
    const { clientX: x, clientY: y } = e.touches[0]
    // Leave browser history gestures, media and text selection to the browser.
    if (x < 32 || x > innerWidth - 32 || window.getSelection()?.type === "Range") return
    if ((e.target as Element).closest("a, button, input, select, textarea, [contenteditable], audio, video, iframe, table, pre")) return
    start.current = { x, y, time: e.timeStamp, scroll: scrollY }
  }

  function move(e: TouchEvent<HTMLDivElement>) {
    const from = start.current
    if (!from) return
    if (e.touches.length !== 1) return cancel()
    const point = e.touches[0]
    const dy = Math.abs(point.clientY - from.y)
    if (dy > 12 && dy > Math.abs(point.clientX - from.x)) cancel()
  }

  function finish(e: TouchEvent<HTMLDivElement>) {
    const from = start.current
    cancel()
    if (!from || e.touches.length || e.timeStamp - from.time > 700) return
    if (Math.abs(scrollY - from.scroll) > 5 || window.getSelection()?.type === "Range") return
    const point = e.changedTouches[0]
    const dx = point.clientX - from.x
    if (Math.abs(dx) < Math.max(64, innerWidth * 0.15, 2 * Math.abs(point.clientY - from.y))) return
    // The newer story sits to the left, so pull it in by swiping right.
    const href = dx > 0 ? newer : older
    if (href) window.location.assign(href)
  }

  return (
    <div className={className} onTouchStart={begin} onTouchMove={move} onTouchEnd={finish} onTouchCancel={cancel}>
      {children}
    </div>
  )
}
