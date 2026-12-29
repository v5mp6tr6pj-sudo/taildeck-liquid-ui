import { useEffect, useRef } from 'react'

export function Sparkline({
  s1 = [],
  s2 = [],
  c1 = '#4ade80',
  c2 = '#c4b5fd',
  minMax = 5,
  height = 36,
}: {
  s1?: number[]
  s2?: number[]
  c1?: string
  c2?: string
  minMax?: number
  height?: number
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const dpr = window.devicePixelRatio || 1
    const w = cv.clientWidth || 220
    const h = cv.clientHeight || height
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
    const ctx = cv.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const p1 = s1.length >= 2 ? s1 : [0, 0]
    const p2 = s2.length >= 2 ? s2 : []
    const maxV = Math.max(minMax, ...p1, ...p2) * 1.18

    const drawLine = (arr: number[], color: string, fillAlpha: number) => {
      if (arr.length < 2) return
      ctx.beginPath()
      arr.forEach((v, i) => {
        const x = w * (i / Math.max(1, arr.length - 1))
        const y = h - 3 - (h - 6) * (Math.min(maxV, Math.max(0, v)) / maxV)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.strokeStyle = color
      ctx.lineWidth = 1.8
      ctx.stroke()
      ctx.lineTo(w, h)
      ctx.lineTo(0, h)
      ctx.closePath()
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, color + Math.round(fillAlpha * 255).toString(16).padStart(2, '0'))
      g.addColorStop(1, color + '00')
      ctx.fillStyle = g
      ctx.fill()
    }

    if (p2.length) drawLine(p2, c2, 0.16)
    drawLine(p1, c1, 0.22)
  }, [s1, s2, c1, c2, minMax, height])

  return <canvas ref={ref} style={{ height }} className="block w-full" />
}

export function WanChart({
  history = [],
  c1 = '#4ade80',
  c2 = '#c4b5fd',
  dark = true,
}: {
  history?: { label: string; rx_mbps: number; tx_mbps: number }[]
  c1?: string
  c2?: string
  dark?: boolean
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const dpr = window.devicePixelRatio || 1
    const w = cv.clientWidth || 280
    const h = cv.clientHeight || 140
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
    const ctx = cv.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const padL = 34
    const padR = 8
    const padT = 10
    const padB = 16
    const cw = w - padL - padR
    const ch = h - padT - padB
    const pts = history.length >= 2 ? history : [{ label: '--', rx_mbps: 0, tx_mbps: 0 }, { label: '--', rx_mbps: 0, tx_mbps: 0 }]
    const maxVal = Math.max(1, ...pts.map((p) => Math.max(p.rx_mbps, p.tx_mbps))) * 1.25

    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.09)'
    ctx.lineWidth = 1
    ctx.fillStyle = dark ? 'rgba(226,232,240,0.65)' : 'rgba(51,65,85,0.7)'
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace'
    for (let i = 0; i <= 3; i++) {
      const y = padT + ch * (i / 3)
      ctx.beginPath()
      ctx.moveTo(padL, y)
      ctx.lineTo(w - padR, y)
      ctx.stroke()
      ctx.fillText((maxVal * (1 - i / 3)).toFixed(maxVal < 5 ? 1 : 0) + 'M', 2, y + 3)
    }

    const plot = (key: 'rx_mbps' | 'tx_mbps', color: string, alpha: number) => {
      ctx.beginPath()
      pts.forEach((p, i) => {
        const x = padL + cw * (i / (pts.length - 1))
        const y = padT + ch * (1 - (p[key] || 0) / maxVal)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.lineTo(padL + cw, padT + ch)
      ctx.lineTo(padL, padT + ch)
      ctx.closePath()
      const g = ctx.createLinearGradient(0, padT, 0, padT + ch)
      g.addColorStop(0, color + Math.round(alpha * 255).toString(16).padStart(2, '0'))
      g.addColorStop(1, color + '00')
      ctx.fillStyle = g
      ctx.fill()
    }

    plot('rx_mbps', c1, 0.28)
    plot('tx_mbps', c2, 0.22)
  }, [history, c1, c2, dark])

  return <canvas ref={ref} className="block h-[142px] w-full" />
}
