import { useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { TabId } from '@/types'

export interface RailItem {
  id: TabId
  label: string
  icon: LucideIcon
  dot?: 'rose' | 'emerald'
}

const ITEM_SIZE = 44
const ITEM_GAP = 6
const PAD = 8
const STEP = ITEM_SIZE + ITEM_GAP

export function LiquidVerticalRail({
  items,
  value,
  onChange,
  dark,
}: {
  items: readonly RailItem[]
  value: TabId
  onChange: (id: TabId) => void
  dark: boolean
}) {
  const railRef = useRef<HTMLElement | null>(null)
  const activeIdx = Math.max(
    0,
    items.findIndex((i) => i.id === value),
  )

  const [dragY, setDragY] = useState<number | null>(null)
  const [stretch, setStretch] = useState({ sx: 1, sy: 1, railY: 0 })
  const dragRef = useRef<{
    active: boolean
    pointerId: number
    startY: number
    lastY: number
    lastTime: number
    moved: boolean
    targetIdx: number
  } | null>(null)

  const maxY = (items.length - 1) * STEP

  const clampAndRubber = (rawY: number) => {
    if (rawY < 0) {
      const over = rawY
      return { y: over * 0.22, railY: Math.max(-10, over * 0.16) }
    }
    if (rawY > maxY) {
      const over = rawY - maxY
      return { y: maxY + over * 0.22, railY: Math.min(10, over * 0.16) }
    }
    return { y: rawY, railY: 0 }
  }

  const indexFromClientY = (clientY: number) => {
    const rect = railRef.current?.getBoundingClientRect()
    if (!rect) return { rawY: activeIdx * STEP, idx: activeIdx }
    const localY = clientY - rect.top - PAD - ITEM_SIZE / 2
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(localY / STEP)))
    return { rawY: localY, idx }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const { rawY, idx } = indexFromClientY(e.clientY)
    const { y, railY } = clampAndRubber(rawY)
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      moved: false,
      targetIdx: idx,
    }
    setDragY(y)
    setStretch({ sx: 1.08, sy: 1.08, railY })
  }

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const st = dragRef.current
    if (!st || !st.active || st.pointerId !== e.pointerId) return
    const now = performance.now()
    const dt = Math.max(8, now - st.lastTime)
    const vel = Math.abs(e.clientY - st.lastY) / dt // px/ms
    if (Math.abs(e.clientY - st.startY) > 4) st.moved = true

    const { rawY, idx } = indexFromClientY(e.clientY)
    const { y, railY } = clampAndRubber(rawY)
    st.lastY = e.clientY
    st.lastTime = now
    st.targetIdx = idx

    // Liquid glass water-drop stretch along drag velocity
    const sy = Math.min(1.32, 1.06 + vel * 0.26)
    const sx = Math.max(0.86, 1.04 - vel * 0.14)
    setDragY(y)
    setStretch({ sx, sy, railY })

    if (items[idx] && items[idx].id !== value) {
      onChange(items[idx].id)
    }
  }

  const finishDrag = (e: React.PointerEvent<HTMLElement>) => {
    const st = dragRef.current
    if (!st || !st.active || st.pointerId !== e.pointerId) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    const finalIdx = st.targetIdx
    dragRef.current = null
    setDragY(null)
    setStretch({ sx: 1, sy: 1, railY: 0 })
    if (items[finalIdx] && items[finalIdx].id !== value) {
      onChange(items[finalIdx].id)
    }
  }

  const bubbleY = dragY !== null ? dragY : activeIdx * STEP
  const isDragging = dragY !== null

  return (
    <nav
      ref={railRef}
      aria-label="主导航"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      className="icon-rail fixed top-1/2 left-4 z-40 flex touch-none select-none flex-col items-center rounded-full"
      style={{
        padding: `${PAD}px`,
        gap: `${ITEM_GAP}px`,
        transform: `translateY(calc(-50% + ${stretch.railY}px))`,
        transition: isDragging ? 'none' : 'transform 380ms cubic-bezier(0.22, 1.28, 0.36, 1)',
      }}
    >
      {/* Draggable Liquid Glass Water-Drop Lens Pill */}
      <span
        aria-hidden
        className="liquid-rail-lens pointer-events-none absolute left-1/2 z-0 rounded-full"
        style={{
          top: `${PAD}px`,
          width: `${ITEM_SIZE}px`,
          height: `${ITEM_SIZE}px`,
          transform: `translate(-50%, ${bubbleY}px) scale(${stretch.sx}, ${stretch.sy})`,
          transition: isDragging
            ? 'transform 45ms linear, box-shadow 120ms ease'
            : 'transform 420ms cubic-bezier(0.22, 1.32, 0.36, 1), box-shadow 200ms ease',
        }}
      />

      {items.map((item) => {
        const Ico = item.icon
        const active = value === item.id
        return (
          <button
            key={item.id}
            type="button"
            title={item.label}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={`group relative z-10 grid cursor-grab place-items-center rounded-full active:cursor-grabbing ${
              active
                ? dark
                  ? 'text-white'
                  : 'text-zinc-950'
                : dark
                  ? 'text-zinc-400 hover:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-900'
            }`}
            style={{ width: `${ITEM_SIZE}px`, height: `${ITEM_SIZE}px` }}
          >
            <Ico
              className={`size-[19px] transition-transform duration-200 ${active ? 'scale-110' : 'scale-100'}`}
              strokeWidth={active ? 2.1 : 1.7}
            />
            {item.dot && (
              <span
                className={`absolute top-2 right-2 size-1.5 rounded-full ${
                  item.dot === 'rose' ? 'bg-rose-500' : 'bg-emerald-400'
                }`}
              />
            )}
            {!isDragging && (
              <span
                className={`pointer-events-none absolute left-14 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium opacity-0 shadow-lg transition-opacity group-hover:opacity-100 ${
                  dark ? 'bg-zinc-900/95 text-zinc-100 ring-1 ring-white/10' : 'bg-zinc-900 text-white'
                }`}
              >
                {item.label}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
