import { useEffect, useState } from 'react'
import { Wifi, X } from 'lucide-react'
import QRCode from 'qrcode'

export interface WifiNetworkItem {
  band: string
  label: string
  ssid: string
  uri: string
}

const DEMO_WIFI: WifiNetworkItem[] = [
  { band: '5G', label: '5G 极速频段', ssid: 'TailDeck-Home-5G', uri: 'WIFI:T:WPA;S:TailDeck-Home-5G;P:TailDeckDemo2026;;' },
  { band: '2.4G', label: '2.4G 穿墙频段', ssid: 'TailDeck-Home-2.4G', uri: 'WIFI:T:WPA;S:TailDeck-Home-2.4G;P:TailDeckDemo2026;;' },
]

export function WifiQrModal({
  open,
  onClose,
  dark,
  demo = false,
}: {
  open: boolean
  onClose: () => void
  dark: boolean
  demo?: boolean
}) {
  const [networks, setNetworks] = useState<WifiNetworkItem[]>([])
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [svgDataUrl, setSvgDataUrl] = useState<string>('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    if (demo) {
      setNetworks(DEMO_WIFI)
      setSelectedIdx(0)
      return
    }
    setLoading(true)
    fetch('/api/wifi_qr')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return
        if (d?.ok && Array.isArray(d.networks) && d.networks.length > 0) {
          setNetworks(d.networks)
          setSelectedIdx(0)
        } else {
          setNetworks(DEMO_WIFI)
        }
      })
      .catch(() => {
        if (!cancelled) setNetworks(DEMO_WIFI)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, demo])

  const activeNet = networks[selectedIdx] || networks[0]

  useEffect(() => {
    if (!open || !activeNet?.uri) {
      setSvgDataUrl('')
      return
    }
    let cancelled = false
    QRCode.toString(activeNet.uri, {
      type: 'svg',
      margin: 1.5,
      width: 216,
      errorCorrectionLevel: 'M',
      color: { dark: '#09090b', light: '#ffffff' },
    })
      .then((svg) => {
        if (!cancelled) {
          setSvgDataUrl(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [open, activeNet])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="crystal-card w-full max-w-[340px] p-5 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <Wifi className="size-4" /> 家里 Wi-Fi 扫码连网
          </span>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className={`grid size-7 cursor-pointer place-items-center rounded-full border ${
              dark ? 'border-white/10 bg-white/[0.07] text-zinc-200' : 'border-black/10 bg-black/[0.05] text-zinc-700'
            }`}
          >
            <X className="size-3.5" />
          </button>
        </div>

        {/* 5G / 2.4G Band Pill Toggle */}
        {networks.length > 1 && (
          <div
            className={`mt-4 inline-flex rounded-full border p-1 ${
              dark ? 'border-white/10 bg-white/[0.04]' : 'border-black/10 bg-black/[0.04]'
            }`}
          >
            {networks.map((net, idx) => {
              const active = idx === selectedIdx
              return (
                <button
                  key={net.band}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`cursor-pointer rounded-full px-4 py-1 text-xs font-semibold transition-all ${
                    active
                      ? dark
                        ? 'bg-white text-zinc-950 shadow-sm'
                        : 'bg-zinc-900 text-white shadow-sm'
                      : dark
                        ? 'text-zinc-400 hover:text-white'
                        : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {net.band}
                </button>
              )
            })}
          </div>
        )}

        {/* Crisp Pure-White QR Frame */}
        <div className="mx-auto mt-4 flex size-[224px] items-center justify-center rounded-3xl bg-white p-3 shadow-inner ring-1 ring-black/5">
          {loading || !svgDataUrl ? (
            <span className="text-xs text-zinc-400">正在生成二维码...</span>
          ) : (
            <img src={svgDataUrl} alt={activeNet?.ssid || 'Wi-Fi QR'} className="size-full object-contain" />
          )}
        </div>

        {activeNet && (
          <div className="mt-4">
            <div className="font-mono text-base font-bold tracking-tight">{activeNet.ssid}</div>
            <div className={`mt-1 text-xs ${dark ? 'text-zinc-400' : 'text-zinc-500'}`}>
              手机系统相机对准二维码即可一键连入
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
