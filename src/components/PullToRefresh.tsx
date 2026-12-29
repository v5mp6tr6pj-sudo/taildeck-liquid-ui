import { useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'

const THRESHOLD = 66
const MAX_PULL = 96

export function PullToRefresh({
  onRefresh,
  dark,
}: {
  onRefresh: () => Promise<void> | void
  dark: boolean
}) {
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const stateRef = useRef<{ active: boolean; startY: number; pulling: boolean }>({
    active: false,
    startY: 0,
    pulling: false,
  })
  const onRefreshRef = useRef(onRefresh)
  onRefreshRef.current = onRefresh

  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return
      if (window.scrollY > 2) return
      stateRef.current = { active: true, startY: e.touches[0].clientY, pulling: false }
    }

    const onTouchMove = (e: TouchEvent) => {
      const st = stateRef.current
      if (!st.active) return
      if (window.scrollY > 2) {
        st.active = false
        setPull(0)
        return
      }
      const dy = e.touches[0].clientY - st.startY
      if (dy <= 6) {
        if (st.pulling) setPull(0)
        return
      }
      st.pulling = true
      // Rubber-band resistance curve
      const eased = Math.min(MAX_PULL, Math.round(Math.pow(dy, 0.82) * 1.45))
      setPull(eased)
    }

    const onTouchEnd = async () => {
      const st = stateRef.current
      stateRef.current.active = false
      if (!st.pulling) return
      st.pulling = false
      setPull((curr) => {
        if (curr >= THRESHOLD) {
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            try {
              navigator.vibrate(12)
            } catch {}
          }
          setRefreshing(true)
          Promise.resolve(onRefreshRef.current()).finally(() => {
            setTimeout(() => {
              setRefreshing(false)
              setPull(0)
            }, 260)
          })
          return 54
        }
        return 0
      })
    }

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [])

  const visible = pull > 6 || refreshing
  if (!visible) return null

  const ready = pull >= THRESHOLD
  const progress = Math.min(1, pull / THRESHOLD)

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center md:hidden"
      style={{
        transform: `translateY(${Math.max(10, pull - 22)}px)`,
        opacity: Math.min(1, progress * 1.25),
        transition: refreshing || pull === 0 ? 'transform 260ms cubic-bezier(0.22,1,0.36,1), opacity 200ms ease' : 'none',
      }}
    >
      <div
        className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-lg backdrop-blur-xl ${
          dark
            ? 'border-white/15 bg-zinc-900/85 text-zinc-100'
            : 'border-black/10 bg-white/90 text-zinc-900'
        }`}
      >
        <RefreshCw
          className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`}
          style={!refreshing ? { transform: `rotate(${Math.round(progress * 210)}deg)` } : undefined}
        />
        <span>{refreshing ? '正在刷新' : ready ? '松开刷新' : '下拉刷新'}</span>
      </div>
    </div>
  )
}
