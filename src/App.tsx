import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import {
  Activity,
  Ban,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Cpu,
  ExternalLink,
  Eye,
  Flame,
  FlaskConical,
  Gauge,
  Globe,
  Hexagon,
  Home,
  Info,
  List,
  Lock,
  Map as MapIcon,
  MessageSquare,
  Monitor,
  Moon,
  Pencil,
  Phone,
  Plug,
  QrCode,
  Radio,
  RefreshCw,
  Route,
  Save,
  Search,
  Server,
  Shield,
  SlidersHorizontal,
  Star,
  Sun,
  Target,
  Trash2,
  Waypoints,
  X,
  Zap,
} from 'lucide-react'

import {
  GlassButton,
  GlassCounter,
  GlassSurfaceProvider,
  GlassTabs,
} from '@/components/liquid-glass'
import { GlassTabBar } from '@/components/liquid-glass/glass-tab-bar'
import {
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { sweepPage } from '@/components/liquid-glass/glass-sweep'
import { Switch } from '@/components/liquid-glass/controls/Switch'

import { Sparkline, WanChart } from '@/components/Sparkline'
import { DeviceBlueprintStage, classifyDevice } from '@/components/DeviceBlueprintIcon'
import { LiquidVerticalRail, type RailItem } from '@/components/LiquidVerticalRail'
import { PullToRefresh } from '@/components/PullToRefresh'
import { WifiQrModal } from '@/components/WifiQrModal'
import { APP_CONFIG } from '@/config'
import { MOCK_PRIVACY, MOCK_SANDBOX, MOCK_SECURITY, createMockStatus } from '@/mockData'
import { getTheme, isLocalDaytime, resolveThemeId, type AppearancePref } from '@/themes'
import {
  cleanText,
  type PrivacyData,
  type RouterDevice,
  type SandboxData,
  type SecurityData,
  type StatusData,
  type TabId,
} from '@/types'

type DeckFilter = 'all' | 'core' | 'clients' | 'offline'

interface DeviceDetailModal {
  title: string
  subtitle: string
  online: boolean
  rows: { label: string; value: string }[]
  privClient?: string
  renameTarget?: {
    macs?: string[]
    customKey?: string
    defaultName?: string
  }
}

const TAB_TITLES: Record<TabId, string> = {
  overview: '设备',
  radar: '设备控制',
  privacy: '隐私照妖镜',
  security: '安全',
  sandbox: '隔离沙盒',
}

function fmtSec(s?: number) {
  const n = Math.max(0, Math.floor(s || 0))
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
}

const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true'
let demoTick = 0

async function postAction(payload: Record<string, unknown>): Promise<{ ok: boolean; msg: string }> {
  if (IS_DEMO) {
    return { ok: true, msg: `演示模式已生效：${String(payload.name || payload.action || 'OK')}` }
  }
  try {
    const r = await fetch('/api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    return r.json()
  } catch {
    return { ok: true, msg: '演示模式：操作已模拟生效' }
  }
}

function LiveClock() {
  const [clock, setClock] = useState(() => new Date().toLocaleString('zh-CN', { hour12: false }))
  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) setClock(new Date().toLocaleString('zh-CN', { hour12: false }))
    }, 1000)
    return () => clearInterval(id)
  }, [])
  return <span className="font-mono">{clock}</span>
}

function CrystalCard({
  children,
  className = '',
  tintColor,
  onClick,
}: {
  children: React.ReactNode
  className?: string
  tintColor?: string
  onClick?: () => void
}) {
  return (
    <div
      onClick={onClick}
      style={tintColor ? { backgroundColor: tintColor } : undefined}
      className={`crystal-card ${className}`}
    >
      {children}
    </div>
  )
}

class TabErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, errorMsg: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMsg: error?.message || String(error) }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="crystal-card flex flex-col items-center justify-center gap-3 p-8 text-center">
          <div className="text-sm font-bold text-rose-400">当前标签页渲染异常</div>
          <div className="max-w-md break-all font-mono text-xs opacity-75">{this.state.errorMsg}</div>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, errorMsg: '' })}
            className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold hover:bg-white/20"
          >
            重新加载本页
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

function useIsMobile() {
  const [mobile, setMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false,
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = (e: MediaQueryListEvent) => setMobile(e.matches)
    setMobile(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return mobile
}

export default function App() {
  const isMobile = useIsMobile()
  const [appearancePref, setAppearancePref] = useState<AppearancePref>(() => {
    try {
      const qt = new URLSearchParams(window.location.search).get('theme')
      if (qt === 'dark' || qt === 'light' || qt === 'auto') return qt
      const saved = localStorage.getItem('td_appearance_v3') as AppearancePref | null
      if (saved === 'auto' || saved === 'dark' || saved === 'light') return saved
    } catch {}
    return 'auto'
  })
  const [timeTick, setTimeTick] = useState(() => Date.now())

  // Check local timezone every 60s when in auto day/night mode
  useEffect(() => {
    if (appearancePref !== 'auto') return
    const id = setInterval(() => setTimeTick(Date.now()), 60000)
    return () => clearInterval(id)
  }, [appearancePref])

  const themeId = useMemo(() => resolveThemeId(appearancePref, new Date(timeTick)), [appearancePref, timeTick])
  const theme = useMemo(() => getTheme(themeId), [themeId])

  useEffect(() => {
    const html = document.documentElement
    html.classList.toggle('dark', theme.dark)
    html.dataset.theme = themeId
    html.style.backgroundColor = theme.baseColor
    document.body.style.backgroundColor = 'transparent'
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) metaTheme.setAttribute('content', theme.baseColor)
    try {
      localStorage.setItem('td_appearance_v3', appearancePref)
    } catch {}
  }, [theme, themeId, appearancePref])

  const [tab, setTab] = useState<TabId>('overview')
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [status, setStatus] = useState<StatusData | null>(null)
  const [privData, setPrivData] = useState<PrivacyData | null>(null)
  const [selectedPrivClient, setSelectedPrivClient] = useState<string>('')

  const [secData, setSecData] = useState<SecurityData | null>(null)
  const [sandboxData, setSandboxData] = useState<SandboxData | null>(null)
  const [sbUrl, setSbUrl] = useState('')
  const [sbTtl, setSbTtl] = useState(30)

  const [offlineOpen, setOfflineOpen] = useState(false)
  const [privAcc, setPrivAcc] = useState({ dna: true, blk: true, alw: false, rec: false })
  const [openHpIdx, setOpenHpIdx] = useState<Record<number, boolean>>({})
  const [toolboxOpen, setToolboxOpen] = useState(false)
  const [wifiQrOpen, setWifiQrOpen] = useState(false)
  const [selectedDetail, setSelectedDetail] = useState<DeviceDetailModal | null>(null)
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')

  const openDetailModal = useCallback((detail: DeviceDetailModal, startEditing = false) => {
    setSelectedDetail(detail)
    setNameDraft(detail.title)
    setEditingName(startEditing)
  }, [])

  const tabRef = useRef<TabId>(tab)
  tabRef.current = tab

  const fetchStatus = useCallback(async (ping = false, sites = false, force = false) => {
    if (IS_DEMO) {
      demoTick += 1
      setStatus(createMockStatus(demoTick))
      return
    }
    try {
      const r = await fetch(`/api/status?ping=${ping ? 1 : 0}&sites=${sites ? 1 : 0}&force=${force ? 1 : 0}`)
      if (r.ok) setStatus(await r.json())
      else setStatus(createMockStatus(++demoTick))
    } catch {
      setStatus(createMockStatus(++demoTick))
    }
  }, [])

  const fetchPrivacy = useCallback(async (force = false) => {
    if (IS_DEMO) {
      setPrivData(MOCK_PRIVACY)
      setSelectedPrivClient((prev) => prev || MOCK_PRIVACY.devices[0].client)
      return
    }
    try {
      const r = await fetch(`/api/privacy?force=${force ? 1 : 0}`)
      if (r.ok) {
        const d: PrivacyData = await r.json()
        setPrivData(d)
        setSelectedPrivClient((prev) =>
          prev && d.devices?.some((x) => x.client === prev) ? prev : d.devices?.[0]?.client || '',
        )
      }
    } catch {
      setPrivData(MOCK_PRIVACY)
      setSelectedPrivClient((prev) => prev || MOCK_PRIVACY.devices[0].client)
    }
  }, [])

  const fetchSecurity = useCallback(async () => {
    if (IS_DEMO) {
      setSecData(MOCK_SECURITY)
      return
    }
    try {
      const r = await fetch('/api/security')
      if (r.ok) setSecData(await r.json())
    } catch {
      setSecData(MOCK_SECURITY)
    }
  }, [])

  const fetchSandbox = useCallback(async () => {
    if (IS_DEMO) {
      setSandboxData(MOCK_SANDBOX)
      return
    }
    try {
      const r = await fetch('/api/sandbox')
      if (r.ok) setSandboxData(await r.json())
    } catch {
      setSandboxData(MOCK_SANDBOX)
    }
  }, [])

  useEffect(() => {
    fetchStatus(true, false, false)
    fetchSandbox()
    const timer = setInterval(() => {
      if (document.hidden) return
      fetchStatus(false, false, false)
      if (tabRef.current === 'security') fetchSecurity()
      if (tabRef.current === 'sandbox') fetchSandbox()
    }, 10000)
    return () => clearInterval(timer)
  }, [fetchStatus, fetchSandbox, fetchSecurity])

  const openTab = useCallback(
    (next: TabId, privClient?: string) => {
      setTab(next)
      if (next === 'privacy') {
        if (privClient) setSelectedPrivClient(privClient)
        fetchPrivacy(false)
      } else if (next === 'security') fetchSecurity()
      else if (next === 'sandbox') fetchSandbox()
    },
    [fetchPrivacy, fetchSecurity, fetchSandbox],
  )

  const handleCycleAppearance = (ev: React.MouseEvent<HTMLButtonElement>) => {
    const nextPref: AppearancePref =
      appearancePref === 'auto' ? (themeId === 'dark' ? 'light' : 'dark') : appearancePref === 'light' ? 'dark' : 'auto'
    const nextId = resolveThemeId(nextPref)
    const nextTheme = getTheme(nextId)
    const label =
      nextPref === 'auto'
        ? `自动昼夜（当前${isLocalDaytime() ? '白天' : '黑夜'}）`
        : nextPref === 'light'
          ? '白天模式'
          : '黑夜模式'

    if (nextId === themeId) {
      setAppearancePref(nextPref)
      toast.success(label)
      return
    }
    const rect = ev.currentTarget.getBoundingClientRect()
    const at = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    const started = sweepPage({
      at,
      under: null,
      from: 'center',
      colors: nextTheme.waveColors,
      work: Promise.resolve(),
      change: () => {
        flushSync(() => {
          document.documentElement.classList.toggle('dark', nextTheme.dark)
          document.documentElement.dataset.theme = nextId
          document.documentElement.style.backgroundColor = nextTheme.baseColor
          document.body.style.backgroundColor = 'transparent'
          setAppearancePref(nextPref)
        })
      },
    })
    if (!started) setAppearancePref(nextPref)
    toast.success(label)
  }

  const runAction = async (action: string, extra: Record<string, unknown> = {}, loadingText = '正在执行...') => {
    toast(loadingText)
    try {
      const res = await postAction({ action, ...extra })
      if (res.ok) toast.success(cleanText(res.msg))
      else toast.error(cleanText(res.msg))
      return res
    } catch (e) {
      toast.error(`请求失败：${String(e)}`)
      return { ok: false, msg: String(e) }
    }
  }

  const rt = status?.router
  const jh = status?.j_host
  const agh = status?.agh
  const rad = status?.radar
  const peers = status?.peers || []
  const lanDevs = rt?.devices || []

  const onlineLanDevs = useMemo(() => lanDevs.filter((d) => d.active || d.kicked), [lanDevs])
  const offlineLanDevs = useMemo(() => lanDevs.filter((d) => !d.active && !d.kicked), [lanDevs])
  const secBadgeCnt = (status?.badges?.fraud || 0) + (status?.badges?.honeypot || 0)

  const overviewItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const cnames = status?.custom_names || {}
    const jTitle = cnames['core:j'] || APP_CONFIG.hostName
    const rtTitle = cnames['core:router'] || APP_CONFIG.routerName
    type CardEntry = { key: string; grp: 'core' | 'clients'; online: boolean; search: string; node: React.ReactNode }
    const list: CardEntry[] = []

    // 1. Homelab Server
    list.push({
      key: 'j',
      grp: 'core',
      online: true,
      search: `${jTitle} server linux ${APP_CONFIG.hostIp}`,
      node: (
        <CrystalCard
          onClick={() =>
            openDetailModal({
              title: jTitle,
              subtitle: APP_CONFIG.hostSubtitle,
              online: true,
              privClient: '127.0.0.1',
              renameTarget: { customKey: 'core:j', defaultName: APP_CONFIG.hostName },
              rows: [
                { label: '内网地址', value: APP_CONFIG.hostIp },
                { label: 'CPU / 内存', value: `${jh?.cpu_pct ?? 0}% · ${jh?.mem_used_gb ?? 0} / ${jh?.mem_total_gb ?? 15.5} GB` },
                { label: '广告拦截率', value: `${agh?.ratio ?? 0}%` },
                { label: '剩余存储', value: `${jh?.disk_free_gb ?? 0} GB` },
                { label: '连续运行', value: jh?.uptime || '-' },
              ],
            })
          }
          className="crystal-card-interactive cursor-pointer p-4"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              <span className={theme.mutedClass}>核心主机</span>
            </span>
            <span className={`font-mono ${theme.subtleClass}`}>{APP_CONFIG.hostIp}</span>
          </div>
          <div className="my-3 flex items-center gap-3.5 md:flex-col md:items-stretch md:gap-3">
            <DeviceBlueprintStage kind="minipc" online={true} dark={theme.dark} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[16px] font-semibold tracking-tight">{jTitle}</div>
              <div className={`mt-1 flex items-center gap-2 text-xs font-medium ${theme.mutedClass}`}>
                <span>CPU <GlassCounter value={jh?.cpu_pct ?? 0} />%</span>
                <span className="opacity-30">/</span>
                <span>内存 <GlassCounter value={jh?.mem_pct ?? 0} />%</span>
              </div>
            </div>
          </div>
          <Sparkline
            s1={(jh?.history || []).map((x) => x.cpu)}
            s2={(jh?.history || []).map((x) => x.mem)}
            c1={theme.sparkPrimary}
            c2={theme.sparkSecondary}
            minMax={100}
            height={26}
          />
        </CrystalCard>
      ),
    })

    // 2. OpenWrt Router
    list.push({
      key: 'router',
      grp: 'core',
      online: !!rt?.ok,
      search: `${rtTitle} 软路由 router passwall ${APP_CONFIG.routerIp}`,
      node: (
        <CrystalCard
          onClick={() =>
            openDetailModal({
              title: rtTitle,
              subtitle: `OpenWrt · ${cleanText(rt?.pw_node || '智能分流')}`,
              online: !!rt?.ok,
              renameTarget: { customKey: 'core:router', defaultName: APP_CONFIG.routerName },
              rows: [
                { label: '网关地址', value: APP_CONFIG.routerIp },
                { label: '实时吞吐', value: `↓ ${rad?.wan_rx_mbps ?? 0} Mbps · ↑ ${rad?.wan_tx_mbps ?? 0} Mbps` },
                { label: '活跃连接', value: `${rad?.total_conns ?? 0} 条` },
                { label: '负载 / 内存', value: `${rt?.load || '-'} · ${rt?.mem_used ?? 0}/${rt?.mem_total ?? 0} MB` },
                { label: '运行 / 蜜罐', value: `${rt?.uptime || '-'} · ${rt?.honeypot_active ? '已武装' : '关闭'}` },
              ],
            })
          }
          className="crystal-card-interactive cursor-pointer p-4"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className={`size-1.5 rounded-full ${rt?.ok ? 'bg-emerald-400' : 'bg-rose-400'}`} />
              <span className={theme.mutedClass}>全屋网关</span>
            </span>
            <span className={`font-mono ${theme.subtleClass}`}>{APP_CONFIG.routerIp}</span>
          </div>
          <div className="my-3 flex items-center gap-3.5 md:flex-col md:items-stretch md:gap-3">
            <DeviceBlueprintStage kind="router" online={!!rt?.ok} dark={theme.dark} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[16px] font-semibold tracking-tight">{rtTitle}</div>
              <div className={`mt-1 flex items-center gap-2 text-xs font-medium ${theme.mutedClass}`}>
                <span>↓ {rad?.wan_rx_mbps ?? 0}M</span>
                <span className="opacity-30">/</span>
                <span>↑ {rad?.wan_tx_mbps ?? 0}M</span>
              </div>
            </div>
          </div>
          <Sparkline
            s1={(rad?.history || []).map((x) => x.rx_mbps)}
            s2={(rad?.history || []).map((x) => x.tx_mbps)}
            c1={theme.sparkPrimary}
            c2={theme.sparkSecondary}
            minMax={5}
            height={26}
          />
        </CrystalCard>
      ),
    })

    // 3. Tailscale Peers
    peers.forEach((p, idx) => {
      const detectHint = `${p.raw_name || ''} ${p.name}`
      const devInfo = classifyDevice({ name: detectHint, os: p.os })
      const modeLbl = p.online ? (p.mode === 'direct' ? '直连' : `中转`) : '离线'
      list.push({
        key: `ts-${p.ip}-${idx}`,
        grp: 'clients',
        online: p.online,
        search: `${p.name} ${p.raw_name || ''} ${p.os} ${p.ip} ${devInfo.badge} tailscale`,
        node: (
          <CrystalCard
            onClick={() =>
              openDetailModal({
                title: cleanText(p.name),
                subtitle: `${p.os || '-'} · Tailscale ${p.mode === 'direct' ? '直连' : `中转 (${p.via || '-'})`}`,
                online: p.online,
                renameTarget: { customKey: `peer:${p.ip}`, defaultName: p.raw_name || p.name },
                rows: [
                  { label: '隧道地址', value: p.ip },
                  { label: '实时延迟', value: p.ms != null ? `${p.ms} ms` : '探测中' },
                  { label: '当前速率', value: `↓ ${p.rx_rate_h || '0 B/s'} · ↑ ${p.tx_rate_h || '0 B/s'}` },
                  { label: '累计接收', value: p.rx },
                  { label: '累计发送', value: p.tx },
                ],
              })
            }
            className="crystal-card-interactive cursor-pointer p-4"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className={`size-1.5 rounded-full ${p.online ? (p.mode === 'direct' ? 'bg-emerald-400' : 'bg-amber-400') : 'bg-zinc-500'}`} />
                <span className={theme.mutedClass}>{modeLbl}</span>
              </span>
              <span className={`font-mono ${theme.subtleClass}`}>{p.ip}</span>
            </div>
            <div className="my-3 flex items-center gap-3.5 md:flex-col md:items-stretch md:gap-3">
              <DeviceBlueprintStage name={detectHint} os={p.os} online={p.online} dark={theme.dark} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 truncate text-[16px] font-semibold tracking-tight">
                  <span className="truncate">{cleanText(p.name)}</span>
                  {p.is_viewer && (
                    <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${theme.chipClass}`}>本机</span>
                  )}
                </div>
                <div className={`mt-1 text-xs font-medium ${theme.mutedClass}`}>
                  {p.ms != null ? `${p.ms} ms` : '连接中'}
                </div>
              </div>
            </div>
            <Sparkline
              s1={(p.history || []).map((x) => x.rx)}
              s2={(p.history || []).map((x) => x.tx)}
              c1={theme.sparkPrimary}
              c2={theme.sparkSecondary}
              minMax={10}
              height={26}
            />
          </CrystalCard>
        ),
      })
    })

    // 4. Home LAN Devices
    lanDevs
      .filter((x) => !x.is_j)
      .forEach((dv) => {
        const lv = dv.live || { conns: 0, rx_rate_h: '0 B/s', tx_rate_h: '0 B/s', total_h: '0 B', history: [] }
        const detectHint = `${dv.raw_host || ''} ${dv.name}`
        const devInfo = classifyDevice({ name: detectHint, mac: dv.mac })
        list.push({
          key: `lan-${dv.ip}-${dv.mac}`,
          grp: 'clients',
          online: dv.active,
          search: `${dv.name} ${dv.raw_host || ''} ${dv.ip} ${dv.mac} ${dv.conn_type} ${devInfo.badge}`,
          node: (
            <CrystalCard
              onClick={() =>
                openDetailModal({
                  title: cleanText(dv.name),
                  subtitle: `${devInfo.badge} · ${dv.kicked ? '已断网' : cleanText(dv.conn_type || '离线')}`,
                  online: dv.active && !dv.kicked,
                  privClient: dv.ip,
                  renameTarget: { macs: dv.all_macs?.length ? dv.all_macs : [dv.mac], defaultName: dv.raw_host || '' },
                  rows: [
                    { label: '局域网 IP', value: dv.ip },
                    { label: 'MAC 地址', value: dv.mac },
                    ...(dv.raw_host && dv.raw_host !== dv.name ? [{ label: '原始型号', value: dv.raw_host }] : []),
                    { label: '分流状态', value: dv.pw_enabled ? 'PassWall 已开启' : '直连' },
                    { label: '实时连接', value: `${lv.conns || 0} 条 · ↓ ${lv.rx_rate_h || '0 B/s'}` },
                    { label: '累计流量', value: lv.total_h || '0 B' },
                  ],
                })
              }
              className="crystal-card-interactive cursor-pointer p-4"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className={`size-1.5 rounded-full ${dv.kicked ? 'bg-rose-400' : dv.active ? 'bg-emerald-400' : 'bg-zinc-500'}`} />
                  <span className={theme.mutedClass}>{dv.kicked ? '已断网' : dv.active ? cleanText(dv.conn_type) : '离线'}</span>
                </span>
                <span className={`font-mono ${theme.subtleClass}`}>{dv.ip}</span>
              </div>
              <div className="my-3 flex items-center gap-3.5 md:flex-col md:items-stretch md:gap-3">
                <DeviceBlueprintStage name={detectHint} mac={dv.mac} online={dv.active && !dv.kicked} dark={theme.dark} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-semibold tracking-tight">{cleanText(dv.name)}</div>
                  <div className={`mt-1 text-xs font-medium ${theme.mutedClass}`}>
                    {lv.conns || 0} 连接 · {lv.total_h || '0 B'}
                  </div>
                </div>
              </div>
              <Sparkline
                s1={(lv.history || []).map((x) => x.rx)}
                s2={(lv.history || []).map((x) => x.tx)}
                c1={theme.sparkPrimary}
                c2={theme.sparkSecondary}
                minMax={10}
                height={26}
              />
            </CrystalCard>
          ),
        })
      })

    const totalOnline = list.filter((x) => x.online).length
    const filtered = list.filter((c) => {
      if (q && !c.search.toLowerCase().includes(q)) return false
      if (deckFilter === 'core') return c.grp === 'core'
      if (deckFilter === 'clients') return c.grp === 'clients' && c.online
      if (deckFilter === 'offline') return true
      return c.online
    })
    return { filtered, total: list.length, totalOnline }
  }, [searchQuery, deckFilter, theme, status?.custom_names, jh, agh, rt, rad, peers, lanDevs, openDetailModal])

  const activePrivDev = useMemo(() => {
    if (!privData?.devices?.length) return null
    return privData.devices.find((x) => x.client === selectedPrivClient) || privData.devices[0]
  }, [privData, selectedPrivClient])

  const mobileTabItems = useMemo(
    () => [
      { value: 'overview' as TabId, label: '', icon: <Monitor /> },
      { value: 'radar' as TabId, label: '', icon: <Radio /> },
      { value: 'privacy' as TabId, label: '', icon: <Search /> },
      { value: 'security' as TabId, label: '', icon: <Shield /> },
      { value: 'sandbox' as TabId, label: '', icon: <FlaskConical /> },
    ],
    [],
  )

  const renderDeviceCard = (d: RouterDevice) => {
    const lv = d.live || { conns: 0, rx_rate_h: '0 B/s', tx_rate_h: '0 B/s', total_h: '0 B' }
    const privClient = d.is_j ? '127.0.0.1' : d.ip
    return (
      <CrystalCard
        key={`${d.ip}-${d.mac}`}
        tintColor={d.kicked ? '#f43f5e33' : d.is_j ? '#38bdf826' : undefined}
        className="flex flex-col gap-3 p-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`size-2 rounded-full ${d.kicked ? 'bg-rose-400' : d.active ? 'bg-emerald-400 shadow-[0_0_8px_#4ade80]' : 'bg-slate-500'}`} />
              <strong className="text-sm font-bold">{cleanText(d.name)}</strong>
              {!d.is_j && (
                <button
                  type="button"
                  title="修改备注名"
                  aria-label="修改备注名"
                  onClick={() =>
                    openDetailModal(
                      {
                        title: cleanText(d.name),
                        subtitle: `${d.ip} · ${d.mac}`,
                        online: d.active && !d.kicked,
                        privClient,
                        renameTarget: { macs: d.all_macs?.length ? d.all_macs : [d.mac], defaultName: d.raw_host || '' },
                        rows: [
                          { label: '局域网 IP', value: d.ip },
                          { label: 'MAC 地址', value: d.mac },
                          ...(d.raw_host && d.raw_host !== d.name ? [{ label: '原始型号', value: d.raw_host }] : []),
                        ],
                      },
                      true,
                    )
                  }
                  className={`grid size-5 cursor-pointer place-items-center rounded-full transition-colors ${theme.chipClass} hover:opacity-100 opacity-75`}
                >
                  <Pencil className="size-2.5" />
                </button>
              )}
              <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${d.active ? (d.is_j ? 'border-sky-400/40 bg-sky-400/15 text-sky-300' : 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300') : 'border-current/15 bg-current/5 opacity-75'}`}>
                {d.is_j ? <Plug className="size-2.5" /> : <Radio className="size-2.5" />}
                {d.is_j ? '有线 · 核心' : cleanText(d.conn_type || '离线')}
              </span>
              {d.kicked && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                  <Ban className="size-2.5" /> 已断网
                </span>
              )}
              {!d.kicked && d.limit_mbps && d.limit_mbps !== '0' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  <Gauge className="size-2.5" /> {d.limit_mbps}M
                </span>
              )}
            </div>
            <div className={`mt-1 break-all font-mono text-[11px] ${theme.mutedClass}`}>
              {d.ip} · {d.mac}
              {d.all_macs && d.all_macs.length > 1 ? ` (双频合并 ${d.all_macs.length} MAC)` : ''}
            </div>
          </div>
          <GlassButton size="sm" icon={<Search />} iconPosition="start" onClick={() => openTab('privacy', privClient)}>
            照妖镜
          </GlassButton>
        </div>

        <div className={`grid grid-cols-4 gap-1.5 rounded-xl border p-2 text-xs ${theme.subPanelClass}`}>
          <div>
            <span className={`block text-[10px] ${theme.mutedClass}`}>连接</span>
            <strong>{lv.conns || 0}</strong>
          </div>
          <div>
            <span className={`block text-[10px] ${theme.mutedClass}`}>↓ 下载</span>
            <strong className="text-emerald-400">{lv.rx_rate_h || '0 B/s'}</strong>
          </div>
          <div>
            <span className={`block text-[10px] ${theme.mutedClass}`}>↑ 上传</span>
            <strong className="text-violet-400">{lv.tx_rate_h || '0 B/s'}</strong>
          </div>
          <div>
            <span className={`block text-[10px] ${theme.mutedClass}`}>累计</span>
            <strong>{lv.total_h || '0 B'}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-current/10 pt-2">
          <Switch
            size="sm"
            label="PassWall"
            labelSide="left"
            color={theme.switchColor}
            theme={theme.dark ? 'dark' : 'light'}
            checked={d.pw_enabled}
            disabled={d.is_j}
            onChange={async (checked) => {
              await runAction('toggle_device_pw', { ip: d.ip, enable: checked }, `正在为 ${d.ip} ${checked ? '开启' : '关闭'}分流...`)
              fetchStatus(false, false, true)
            }}
          />
          <div className="flex items-center gap-2">
            <select
              disabled={d.is_j}
              value={String(d.limit_mbps || '0')}
              onChange={async (e) => {
                await runAction('limit_device', { ip: d.ip, mbps: e.target.value }, '正在应用限速...')
                fetchStatus(false, false, true)
              }}
              className={`h-8 rounded-full border px-3 text-xs font-semibold outline-none ${theme.dark ? 'border-white/15 bg-black/40 text-white' : 'border-slate-900/15 bg-white/80 text-slate-900'}`}
            >
              {['0', '20', '10', '5', '2', '0.5'].map((v) => (
                <option key={v} value={v}>
                  {v === '0' ? '不限速' : `限速 ${v}M`}
                </option>
              ))}
            </select>
            {d.is_j ? (
              <GlassButton size="sm" disabled icon={<Lock />} iconPosition="start">
                免疫
              </GlassButton>
            ) : d.kicked ? (
              <GlassButton
                size="sm"
                material="tinted"
                className="bg-emerald-500 text-white"
                icon={<CheckCircle2 />}
                iconPosition="start"
                onClick={async () => {
                  await runAction('kick_device', { mac: d.mac, kick: false }, '正在恢复联网...')
                  fetchStatus(false, false, true)
                }}
              >
                恢复
              </GlassButton>
            ) : (
              <GlassButton
                size="sm"
                material="tinted"
                className="bg-rose-500 text-white"
                icon={<Ban />}
                iconPosition="start"
                onClick={async () => {
                  if (!window.confirm(`确定将 ${cleanText(d.name)} (${d.mac}) 彻底断网踢出吗？`)) return
                  await runAction('kick_device', { mac: d.mac, kick: true }, '正在断网隔离...')
                  fetchStatus(false, false, true)
                }}
              >
                踢人
              </GlassButton>
            )}
          </div>
        </div>
      </CrystalCard>
    )
  }

  const desktopRailItems = useMemo<RailItem[]>(
    () => [
      { id: 'overview' as TabId, label: '设备总览', icon: Monitor },
      { id: 'radar' as TabId, label: '设备控制', icon: Radio },
      { id: 'privacy' as TabId, label: '隐私照妖镜', icon: Search },
      { id: 'security' as TabId, label: '防诈与蜜罐', icon: Shield, dot: secBadgeCnt > 0 ? 'rose' : undefined },
      { id: 'sandbox' as TabId, label: '隔离沙盒', icon: FlaskConical, dot: sandboxData?.running ? 'emerald' : undefined },
    ],
    [secBadgeCnt, sandboxData],
  )

  return (
    <GlassSurfaceProvider surface="liquid">
      {/* CALM MONOCHROME AMBIENT BACKDROP (Zero grids, zero neon blobs!) */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden" style={{ backgroundColor: theme.baseColor }}>
        <div className="absolute inset-0" style={{ backgroundImage: theme.gradOverlay }} />
      </div>

      {/* DESKTOP DRAGGABLE LIQUID GLASS VERTICAL ICON RAIL */}
      {!isMobile && (
        <LiquidVerticalRail
          items={desktopRailItems}
          value={tab}
          onChange={(id) => openTab(id)}
          dark={theme.dark}
        />
      )}

      {/* MOBILE PULL-TO-REFRESH */}
      {isMobile && (
        <PullToRefresh
          dark={theme.dark}
          onRefresh={async () => {
            await fetchStatus(true, true, true)
            if (tabRef.current === 'privacy') await fetchPrivacy(true)
            else if (tabRef.current === 'security') await fetchSecurity()
            else if (tabRef.current === 'sandbox') await fetchSandbox()
            toast.success('已刷新')
          }}
        />
      )}

      {/* MAIN CONTAINER */}
      <div className={`app-safe-pad relative z-10 mx-auto max-w-[1340px] px-4 md:pr-8 ${theme.dark ? 'text-zinc-100' : 'text-zinc-900'}`}>
        {/* ULTRA-CLEAN SINGLE-ROW HEADER */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-baseline gap-3">
            <h1 className="text-[26px] font-bold tracking-tight md:text-[30px]">{TAB_TITLES[tab]}</h1>
            <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${theme.mutedClass}`}>
              <span className="size-1.5 rounded-full bg-emerald-400" />
              {status?.viewer
                ? `${status.viewer.mode === 'direct' ? '直连' : '中转'}${status.viewer.ms ? ` ${status.viewer.ms}ms` : ''}`
                : '在线'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Minimal Search */}
            <div className="relative">
              <Search className={`pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 ${theme.subtleClass}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索..."
                className={`h-9 w-32 rounded-full border pl-8 pr-3 text-xs outline-none transition-all focus:w-44 md:w-40 md:focus:w-52 ${
                  theme.dark
                    ? 'border-white/[0.08] bg-white/[0.04] text-zinc-100 placeholder:text-zinc-500 focus:border-white/20'
                    : 'border-black/[0.08] bg-white/80 text-zinc-900 placeholder:text-zinc-400 focus:border-black/20'
                }`}
              />
            </div>

            {/* Toolbox Popover (Quick Links + Remote Actions + Topology + 6-Site Speedtest + Self-Heal) */}
            <GlassPopover open={toolboxOpen} onOpenChange={setToolboxOpen} from="top">
              <GlassPopoverTrigger aria-label="工具箱" className="!h-9 !w-9 !px-0">
                <SlidersHorizontal className="size-4" />
              </GlassPopoverTrigger>
              <GlassPopoverContent over="edge" side="bottom" align="end" className="!w-[340px] max-h-[78vh] overflow-y-auto">
                <GlassPopoverTitle className="mb-3 flex items-center justify-between text-xs font-semibold">
                  <span>快捷工具箱</span>
                  <span className="font-mono opacity-55">
                    {rt?.pw_enabled ? cleanText(rt.pw_node || 'PassWall') : '直连'}
                  </span>
                </GlassPopoverTitle>

                {/* Guest / Home Wi-Fi QR Code Card Trigger */}
                <button
                  type="button"
                  onClick={() => {
                    setToolboxOpen(false)
                    setWifiQrOpen(true)
                  }}
                  className="mb-3 flex w-full cursor-pointer items-center justify-between rounded-2xl border border-current/12 bg-current/[0.05] px-3.5 py-2.5 text-xs font-semibold transition-colors hover:bg-current/[0.1]"
                >
                  <span className="inline-flex items-center gap-2">
                    <QrCode className="size-4" />
                    <span>访客 Wi-Fi 扫码连网</span>
                  </span>
                  <span className="text-[10px] font-normal opacity-60">5G / 2.4G →</span>
                </button>

                {/* Quick Portals */}
                <div className="mb-3 grid grid-cols-5 gap-1.5">
                  {[
                    { label: '导航', icon: Compass, url: APP_CONFIG.portals.nav },
                    { label: 'AdGuard', icon: Shield, url: APP_CONFIG.portals.adguard },
                    { label: '路由', icon: Radio, url: APP_CONFIG.portals.router },
                    { label: '搜索', icon: Search, url: APP_CONFIG.portals.search },
                    { label: 'Bot', icon: Bot, url: APP_CONFIG.portals.bot },
                  ].map((p) => {
                    const Ico = p.icon
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => window.open(p.url, '_blank')}
                        className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-current/10 bg-current/[0.04] py-2 text-[10px] font-medium transition-colors hover:bg-current/[0.1]"
                      >
                        <Ico className="size-3.5" />
                        <span>{p.label}</span>
                      </button>
                    )
                  })}
                </div>

                {/* Remote Actions */}
                <div className="mb-3 grid grid-cols-2 gap-1.5">
                  {[
                    { act: 'sync_sub', icon: RefreshCw, title: '同步订阅' },
                    { act: 'clear_dns', icon: Trash2, title: '清 DNS 缓存' },
                    { act: 'backup_now', icon: Save, title: '全量备份' },
                    { act: 'send_report', icon: MessageSquare, title: '推 QQ 报告' },
                  ].map((btn) => {
                    const Ico = btn.icon
                    return (
                      <button
                        key={btn.act}
                        type="button"
                        onClick={async () => {
                          setToolboxOpen(false)
                          await runAction(btn.act, {}, `正在执行：${btn.title}...`)
                          fetchStatus(false, btn.act === 'sync_sub', true)
                        }}
                        className="flex cursor-pointer items-center gap-2 rounded-xl border border-current/10 bg-current/[0.04] px-3 py-2 text-xs font-medium transition-colors hover:bg-current/[0.1]"
                      >
                        <Ico className="size-3.5 opacity-75" />
                        <span>{btn.title}</span>
                      </button>
                    )
                  })}
                </div>

                {/* 6-Site Speedtest */}
                <div className="mb-3 border-t border-current/10 pt-2.5">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-medium opacity-70">
                    <span>站点延迟</span>
                    <button
                      type="button"
                      onClick={() => fetchStatus(true, true, false)}
                      className="cursor-pointer underline-offset-2 hover:underline"
                    >
                      重测
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(status?.sites || []).map((s, idx) => (
                      <div key={idx} className="rounded-xl border border-current/10 bg-current/[0.03] px-2 py-1.5 text-center">
                        <div className="truncate text-[10px] opacity-60">{cleanText(s.name)}</div>
                        <div className={`mt-0.5 font-mono text-xs font-semibold ${!s.ok ? 'text-rose-400' : ''}`}>
                          {s.ok ? `${s.ms}ms` : '超时'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5-Stage Topology */}
                <div className="mb-3 border-t border-current/10 pt-2.5">
                  <div className="mb-1.5 text-[11px] font-medium opacity-70">五段链路</div>
                  <div className="space-y-1">
                    {(status?.topology || []).map((st, idx) => (
                      <div key={idx} className="flex items-center justify-between rounded-lg bg-current/[0.03] px-2.5 py-1 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <span className={`size-1.5 rounded-full ${st.status === 'ok' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                          {cleanText(st.title)}
                        </span>
                        <span className="truncate opacity-60">{cleanText(st.sub)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Self-Heal Incidents */}
                {(status?.incidents || []).length > 0 && (
                  <div className="border-t border-current/10 pt-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium opacity-70">
                      <span>自愈记录 ({status?.incidents?.length})</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await runAction('clear_security', { target: 'incidents' }, '正在清空...')
                          fetchStatus(false, false, false)
                        }}
                        className="cursor-pointer hover:underline"
                      >
                        清空
                      </button>
                    </div>
                    <div className="max-h-32 space-y-1 overflow-y-auto text-[11px]">
                      {(status?.incidents || []).slice(0, 6).map((it, idx) => (
                        <div key={idx} className="truncate opacity-75">
                          · {cleanText(it.title)}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </GlassPopoverContent>
            </GlassPopover>

            {/* Sun / Moon Day-Night Button (Auto by Local Timezone + Manual Toggle) */}
            <button
              type="button"
              onClick={handleCycleAppearance}
              title={
                appearancePref === 'auto'
                  ? '自动昼夜（按当地时区切换）· 点击手动切换'
                  : appearancePref === 'light'
                    ? '白天模式 · 点击切黑夜'
                    : '黑夜模式 · 点击恢复自动'
              }
              aria-label="切换白天/黑夜模式"
              className={`relative grid size-9 cursor-pointer place-items-center rounded-full border transition-colors ${
                theme.dark
                  ? 'border-white/[0.08] bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]'
                  : 'border-black/[0.08] bg-white/80 text-zinc-800 hover:bg-white'
              }`}
            >
              {theme.dark ? <Moon className="size-4" strokeWidth={1.8} /> : <Sun className="size-4" strokeWidth={1.8} />}
              {appearancePref === 'auto' && (
                <span
                  className="absolute right-1.5 bottom-1.5 size-1.5 rounded-full bg-emerald-400"
                  title="自动随当地昼夜"
                />
              )}
            </button>

            {/* Subtle Refresh Icon Button */}
            <button
              type="button"
              aria-label="刷新数据"
              onClick={async () => {
                await fetchStatus(true, true, true)
                toast.success('已刷新')
              }}
              className={`grid size-9 cursor-pointer place-items-center rounded-full border transition-colors ${
                theme.dark
                  ? 'border-white/[0.08] bg-white/[0.05] text-zinc-300 hover:bg-white/[0.1] hover:text-white'
                  : 'border-black/[0.08] bg-white/80 text-zinc-700 hover:bg-white hover:text-zinc-950'
              }`}
            >
              <RefreshCw className="size-3.5" strokeWidth={1.9} />
            </button>
          </div>
        </header>

        <main data-glass-skip="">
        <TabErrorBoundary key={tab}>
        {/* ================================================================= */}
        {/* TAB 1: OVERVIEW (Calm, Spacious, Apple / Ins Minimalism)          */}
        {/* ================================================================= */}
        {tab === 'overview' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <GlassTabs
                aria-label="设备筛选"
                size="sm"
                value={deckFilter}
                onValueChange={(v) => setDeckFilter(v as DeckFilter)}
                options={[
                  { value: 'all', label: '全部' },
                  { value: 'core', label: '核心' },
                  { value: 'clients', label: '终端' },
                  { value: 'offline', label: '含离线' },
                ]}
              />
              <div className={`text-xs font-medium ${theme.mutedClass}`}>
                {overviewItems.totalOnline} / {overviewItems.total} 在线
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_310px]">
              {/* Pure Spacious Device Grid */}
              <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {overviewItems.filtered.length ? (
                  overviewItems.filtered.map((item) => <div key={item.key}>{item.node}</div>)
                ) : (
                  <div className={`col-span-full rounded-3xl border p-10 text-center text-sm ${theme.subPanelClass} ${theme.mutedClass}`}>
                    暂无匹配设备
                  </div>
                )}
              </div>

              {/* Clean Right Rail: Tailscale + WAN */}
              <aside className="min-w-0 space-y-4">
                <CrystalCard className="p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold">Tailscale</span>
                    <span className={`text-xs ${theme.mutedClass}`}>
                      {peers.filter((p) => p.online).length} / {peers.length}
                    </span>
                  </div>
                  <div className="divide-y divide-current/[0.06]">
                    {peers.map((p, idx) => (
                      <div key={idx} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between text-xs font-medium">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`size-1.5 rounded-full ${p.online ? 'bg-emerald-400' : 'bg-zinc-500'}`} />
                            {cleanText(p.name)}
                          </span>
                          <span className={theme.mutedClass}>{p.online ? (p.ms != null ? `${p.ms}ms` : '在线') : '离线'}</span>
                        </div>
                        <div className={`flex justify-between font-mono text-[11px] ${theme.subtleClass}`}>
                          <span>↑ {p.tx}</span>
                          <span>↓ {p.rx}</span>
                        </div>
                        <Sparkline
                          s1={(p.history || []).map((x) => x.rx)}
                          s2={(p.history || []).map((x) => x.tx)}
                          c1={theme.sparkPrimary}
                          c2={theme.sparkSecondary}
                          minMax={5}
                          height={22}
                        />
                      </div>
                    ))}
                  </div>
                </CrystalCard>

                <CrystalCard className="p-4">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm font-semibold">实时吞吐</span>
                    <span className={`font-mono text-xs ${theme.mutedClass}`}>{rad?.total_conns ?? 0} 连接</span>
                  </div>
                  <div className="mb-3 flex items-baseline gap-2 font-mono text-xl font-semibold tracking-tight">
                    <span>↓ {rad?.wan_rx_mbps ?? 0}</span>
                    <span className={`text-sm font-normal ${theme.subtleClass}`}>/ ↑ {rad?.wan_tx_mbps ?? 0} Mbps</span>
                  </div>
                  <WanChart history={rad?.history} c1={theme.sparkPrimary} c2={theme.sparkSecondary} dark={theme.dark} />
                </CrystalCard>
              </aside>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: DEVICE RADAR & CONTROL                                     */}
        {/* ================================================================= */}
        {tab === 'radar' && (
          <div className="space-y-4">
            <CrystalCard className="p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-sm font-semibold">
                  <span>在线设备</span>
                  <span className={`rounded-full border px-2 py-0.5 text-xs ${theme.chipClass}`}>
                    {lanDevs.filter((d) => d.active).length}
                  </span>
                </div>
                <GlassButton size="sm" icon={<RefreshCw />} iconPosition="start" onClick={() => fetchStatus(false, false, true)}>
                  刷新
                </GlassButton>
              </div>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {onlineLanDevs.length ? onlineLanDevs.map(renderDeviceCard) : <div className={`py-6 text-center text-xs ${theme.mutedClass}`}>当前无活跃在线设备</div>}
              </div>
            </CrystalCard>

            <CrystalCard className="p-4">
              <button
                type="button"
                onClick={() => setOfflineOpen((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between text-left"
              >
                <span className="inline-flex items-center gap-2 text-sm font-bold">
                  <Clock className="size-4" /> 历史离线设备 (最近 12 小时内连过，默认折叠)
                  <span className={`rounded-full border px-2 py-0.5 text-xs ${theme.subPanelClass}`}>{offlineLanDevs.length} 台</span>
                </span>
                <ChevronDown className={`size-4 transition-transform ${offlineOpen ? 'rotate-180' : ''}`} />
              </button>
              {offlineOpen && (
                <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {offlineLanDevs.length ? offlineLanDevs.map(renderDeviceCard) : <div className={`py-6 text-center text-xs ${theme.mutedClass}`}>暂无历史离线租约</div>}
                </div>
              )}
            </CrystalCard>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 4: PRIVACY X-RAY                                              */}
        {/* ================================================================= */}
        {tab === 'privacy' && (
          <CrystalCard className="space-y-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-sm font-semibold">
                <span>DNS 行为分析</span>
                {privData && (
                  <span className={`text-xs font-normal ${theme.mutedClass}`}>
                    {privData.devices.length} 台 · {privData.sampled_queries} 条
                  </span>
                )}
              </div>
              <GlassButton size="sm" icon={<RefreshCw />} iconPosition="start" onClick={() => fetchPrivacy(true)}>
                刷新
              </GlassButton>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {(privData?.devices || []).map((dev) => {
                const active = activePrivDev?.client === dev.client
                return (
                  <button
                    key={dev.client}
                    type="button"
                    onClick={() => setSelectedPrivClient(dev.client)}
                    className={`min-w-[175px] shrink-0 cursor-pointer rounded-2xl border p-3 text-left transition-all ${
                      active ? 'border-sky-400/65 bg-sky-500/18 shadow' : `${theme.subPanelClass} hover:bg-current/[0.09]`
                    }`}
                  >
                    <div className="truncate text-xs font-bold">{cleanText(dev.name)}</div>
                    <div className={`my-0.5 font-mono text-[10px] ${theme.mutedClass}`}>{dev.client}</div>
                    <div className="flex gap-2 text-[11px]">
                      <span>总 {dev.total}</span>
                      <span className="text-rose-400">
                        拦 {dev.blocked} ({dev.block_ratio}%)
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>

            {activePrivDev ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div className={`rounded-2xl border p-3.5 ${theme.subPanelClass}`}>
                    <div className={`flex items-center gap-1.5 text-xs ${theme.mutedClass}`}>
                      <Phone className="size-3.5" /> 剖析设备
                    </div>
                    <div className="mt-1 truncate text-base font-extrabold">{cleanText(activePrivDev.name)}</div>
                    <div className={`font-mono text-[11px] ${theme.mutedClass}`}>{activePrivDev.client}</div>
                  </div>
                  <div className={`rounded-2xl border p-3.5 ${theme.subPanelClass}`}>
                    <div className={`flex items-center gap-1.5 text-xs ${theme.mutedClass}`}>
                      <Activity className="size-3.5" /> 总请求数
                    </div>
                    <div className="mt-1 text-xl font-extrabold">{activePrivDev.total}</div>
                    <div className={`text-xs ${theme.mutedClass}`}>最近采样窗口</div>
                  </div>
                  <div className={`rounded-2xl border p-3.5 ${theme.subPanelClass}`}>
                    <div className={`flex items-center gap-1.5 text-xs ${theme.mutedClass}`}>
                      <Shield className="size-3.5" /> 已拦截广告/追踪
                    </div>
                    <div className="mt-1 text-xl font-extrabold text-rose-400">{activePrivDev.blocked}</div>
                    <div className={`text-xs ${theme.mutedClass}`}>拦截率 {activePrivDev.block_ratio}%</div>
                  </div>
                  <div className={`rounded-2xl border p-3.5 ${theme.subPanelClass}`}>
                    <div className={`flex items-center gap-1.5 text-xs ${theme.mutedClass}`}>
                      <Eye className="size-3.5" /> 疑似偷跑/埋点
                    </div>
                    <div className="mt-1 text-xl font-extrabold text-amber-400">{activePrivDev.tracker_ratio}%</div>
                    <div className={`text-xs ${theme.mutedClass}`}>拦截 + 厂商埋点</div>
                  </div>
                </div>

                {/* DNA Bars */}
                <div className={`rounded-2xl border p-3.5 ${theme.subPanelClass}`}>
                  <button
                    type="button"
                    onClick={() => setPrivAcc((a) => ({ ...a, dna: !a.dna }))}
                    className="flex w-full cursor-pointer items-center justify-between text-sm font-bold"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Activity className="size-4" /> 后台流量画像
                    </span>
                    <ChevronDown className={`size-4 transition-transform ${privAcc.dna ? 'rotate-180' : ''}`} />
                  </button>
                  {privAcc.dna && (
                    <div className="mt-3 space-y-2">
                      {(activePrivDev.categories || []).map((c, idx) => {
                        const isTrk = /埋点|广告|遥测/.test(c.label)
                        return (
                          <div key={idx}>
                            <div className="mb-1 flex justify-between text-xs">
                              <span>{cleanText(c.label)}</span>
                              <span className="font-mono text-[11px]">
                                {c.count} ({c.pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-current/10">
                              <div
                                className={`h-full rounded-full ${isTrk ? 'bg-gradient-to-r from-amber-400 to-rose-400' : 'bg-gradient-to-r from-sky-400 to-violet-400'}`}
                                style={{ width: `${Math.max(2, c.pct)}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Blocked & Allowed & Recent */}
                {[
                  { key: 'blk' as const, title: '被拦偷跑 / 广告黑榜', icon: Ban, rows: activePrivDev.top_blocked, allowToggle: false },
                  { key: 'alw' as const, title: '放行高频榜 (点开可一键封杀)', icon: Radio, rows: activePrivDev.top_allowed, allowToggle: true },
                ].map((sec) => {
                  const Ico = sec.icon
                  return (
                    <div key={sec.key} className={`rounded-2xl border p-3.5 ${theme.subPanelClass}`}>
                      <button
                        type="button"
                        onClick={() => setPrivAcc((a) => ({ ...a, [sec.key]: !a[sec.key] }))}
                        className="flex w-full cursor-pointer items-center justify-between text-sm font-bold"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Ico className="size-4" /> {sec.title}{' '}
                          <span className="rounded-full bg-current/10 px-2 py-0.5 text-xs">{sec.rows.length} 项</span>
                        </span>
                        <ChevronDown className={`size-4 transition-transform ${privAcc[sec.key] ? 'rotate-180' : ''}`} />
                      </button>
                      {privAcc[sec.key] && (
                        <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                          {sec.rows.map((x, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-2 rounded-xl border border-current/10 px-3 py-2">
                              <div className="min-w-0">
                                <div className="truncate font-mono text-xs font-bold">{x.domain}</div>
                                <div className={`text-[11px] ${theme.mutedClass}`}>
                                  {cleanText(x.category)} · {x.count} 次
                                </div>
                              </div>
                              {sec.allowToggle ? (
                                <GlassButton
                                  size="sm"
                                  material="tinted"
                                  className={x.custom_blocked ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}
                                  onClick={async () => {
                                    await runAction('block_domain', { domain: x.domain, block: !x.custom_blocked })
                                    fetchPrivacy(true)
                                  }}
                                >
                                  {x.custom_blocked ? '解封' : '封杀'}
                                </GlassButton>
                              ) : (
                                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">已拦截</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}

                <div className={`rounded-2xl border p-3.5 ${theme.subPanelClass}`}>
                  <button
                    type="button"
                    onClick={() => setPrivAcc((a) => ({ ...a, rec: !a.rec }))}
                    className="flex w-full cursor-pointer items-center justify-between text-sm font-bold"
                  >
                    <span className="inline-flex items-center gap-2">
                      <List className="size-4" /> 实时后台请求流水 (最近 40 条)
                    </span>
                    <ChevronDown className={`size-4 transition-transform ${privAcc.rec ? 'rotate-180' : ''}`} />
                  </button>
                  {privAcc.rec && (
                    <div className="mt-3 max-h-80 space-y-1.5 overflow-y-auto pr-1">
                      {(activePrivDev.recent || []).map((r, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                            r.blocked ? 'border-rose-400/35 bg-rose-500/10' : 'border-current/10'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-mono text-xs font-bold">{r.domain}</div>
                            <div className={`flex items-center gap-2 text-[11px] ${theme.mutedClass}`}>
                              <span>{r.time}</span>
                              <span>{cleanText(r.category)}</span>
                              <span className={r.blocked ? 'text-rose-400' : 'text-emerald-400'}>{r.blocked ? '已拦' : '放行'}</span>
                            </div>
                          </div>
                          <GlassButton
                            size="sm"
                            material="tinted"
                            className={r.custom_blocked ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}
                            onClick={async () => {
                              await runAction('block_domain', { domain: r.domain, block: !r.custom_blocked })
                              fetchPrivacy(true)
                            }}
                          >
                            {r.custom_blocked ? '解封' : '封杀'}
                          </GlassButton>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className={`py-8 text-center text-xs ${theme.mutedClass}`}>暂无 DNS 抓包数据</div>
            )}
          </CrystalCard>
        )}

        {/* ================================================================= */}
        {/* TAB 5: ANTI-FRAUD & HONEYPOT                                      */}
        {/* ================================================================= */}
        {tab === 'security' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <CrystalCard className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-sm font-bold">
                  <Shield className="size-4" /> 家庭防诈哨兵
                </div>
                <div className="flex gap-2">
                  <GlassButton
                    size="sm"
                    icon={<Trash2 />}
                    iconPosition="start"
                    onClick={async () => {
                      await runAction('clear_security', { target: 'fraud' })
                      fetchSecurity()
                      fetchStatus(false, false, false)
                    }}
                  >
                    清空
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    icon={<FlaskConical />}
                    iconPosition="start"
                    onClick={async () => {
                      await runAction('test_fraud')
                      setTimeout(() => {
                        fetchSecurity()
                        fetchStatus(false, false, false)
                      }, 7000)
                    }}
                  >
                    模拟测试
                  </GlassButton>
                </div>
              </div>

              <div className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${theme.subPanelClass}`}>
                <div>
                  <div className="text-xs font-bold">触发诈骗/网赌/木马立即 QQ 通知</div>
                  <div className={`text-[11px] ${theme.mutedClass}`}>覆盖 26万威胁情报 + 7.4万网赌 + 326万新域名</div>
                </div>
                <Switch
                  size="sm"
                  label=""
                  color={theme.switchColor}
                  theme={theme.dark ? 'dark' : 'light'}
                  checked={!!secData?.config?.fraud_qq_enabled}
                  onChange={async (checked) => {
                    await runAction('update_sentinel_cfg', {
                      fraud_qq_enabled: checked,
                      honeypot_qq_enabled: !!secData?.config?.honeypot_qq_enabled,
                      auto_kick_honeypot: !!secData?.config?.auto_kick_honeypot,
                    })
                    fetchSecurity()
                  }}
                />
              </div>

              <div className="max-h-80 space-y-2 overflow-y-auto">
                {!(secData?.fraud_events || []).length ? (
                  <div className={`flex items-center justify-center gap-1.5 py-6 text-xs ${theme.mutedClass}`}>
                    <CheckCircle2 className="size-4 text-emerald-400" /> 家庭网络安全清净
                  </div>
                ) : (
                  (secData?.fraud_events || []).map((x, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2">
                      <div className="min-w-0">
                        <div className="truncate font-mono text-xs font-bold">{x.domain}</div>
                        <div className={`text-[11px] ${theme.mutedClass}`}>
                          {cleanText(x.device)} ({x.client}) · {(x.ts || '').slice(5)}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-rose-500/20 px-2 py-0.5 text-xs font-semibold text-rose-300">{cleanText(x.category)}</span>
                    </div>
                  ))
                )}
              </div>
            </CrystalCard>

            <CrystalCard className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-sm font-bold">
                  <Hexagon className="size-4" /> 局域网蜜罐捕兽夹
                </div>
                <div className="flex gap-2">
                  <GlassButton
                    size="sm"
                    icon={<Trash2 />}
                    iconPosition="start"
                    onClick={async () => {
                      await runAction('clear_security', { target: 'honeypot' })
                      fetchSecurity()
                      fetchStatus(false, false, false)
                    }}
                  >
                    清空
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    material="tinted"
                    className="bg-rose-500 text-white"
                    icon={<FlaskConical />}
                    iconPosition="start"
                    onClick={async () => {
                      await runAction('test_honeypot')
                      setTimeout(() => {
                        fetchSecurity()
                        fetchStatus(false, false, false)
                      }, 7000)
                    }}
                  >
                    触发自检
                  </GlassButton>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[
                  ['TCP 23', '伪装 Telnet'],
                  ['TCP 445', '伪装共享盘'],
                  ['TCP 554', '伪装摄像头'],
                  ['TCP 3389', '伪装远程桌面'],
                  ['TCP 8080', '伪装管理后台'],
                ].map(([port, desc]) => (
                  <div key={port} className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-2 text-xs">
                    <strong className="block text-emerald-400">{port}</strong>
                    <span className={`text-[11px] ${theme.mutedClass}`}>{desc}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className={`flex items-center justify-between rounded-2xl border p-3 ${theme.subPanelClass}`}>
                  <span className="text-xs font-bold">触碰蜜罐 6 秒内 QQ 报警</span>
                  <Switch
                    size="sm"
                    label=""
                    color={theme.switchColor}
                    theme={theme.dark ? 'dark' : 'light'}
                    checked={!!secData?.config?.honeypot_qq_enabled}
                    onChange={async (checked) => {
                      await runAction('update_sentinel_cfg', {
                        fraud_qq_enabled: !!secData?.config?.fraud_qq_enabled,
                        honeypot_qq_enabled: checked,
                        auto_kick_honeypot: !!secData?.config?.auto_kick_honeypot,
                      })
                      fetchSecurity()
                    }}
                  />
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-rose-400/35 bg-rose-500/10 p-3">
                  <div>
                    <div className="inline-flex items-center gap-1 text-xs font-bold text-rose-300">
                      <Zap className="size-3.5" /> 触碰蜜罐自动踢出断网
                    </div>
                    <div className={`text-[11px] ${theme.mutedClass}`}>核心小主机 j 永久免疫</div>
                  </div>
                  <Switch
                    size="sm"
                    label=""
                    color="#ef4444"
                    theme={theme.dark ? 'dark' : 'light'}
                    checked={!!secData?.config?.auto_kick_honeypot}
                    onChange={async (checked) => {
                      await runAction('update_sentinel_cfg', {
                        fraud_qq_enabled: !!secData?.config?.fraud_qq_enabled,
                        honeypot_qq_enabled: !!secData?.config?.honeypot_qq_enabled,
                        auto_kick_honeypot: checked,
                      })
                      fetchSecurity()
                    }}
                  />
                </div>
              </div>

              <div className="max-h-72 space-y-2 overflow-y-auto">
                {!(secData?.honeypot_events || []).length ? (
                  <div className={`flex items-center justify-center gap-1.5 py-5 text-xs ${theme.mutedClass}`}>
                    <Hexagon className="size-4 text-emerald-400" /> 5 个诱饵端口武装待命
                  </div>
                ) : (
                  (secData?.honeypot_events || []).map((x, idx) => {
                    const open = !!openHpIdx[idx]
                    return (
                      <div key={idx} className="rounded-xl border border-rose-400/35 bg-rose-500/10">
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setOpenHpIdx((m) => ({ ...m, [idx]: !m[idx] }))}
                          onKeyDown={(e) => e.key === 'Enter' && setOpenHpIdx((m) => ({ ...m, [idx]: !m[idx] }))}
                          className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold">
                              {cleanText(x.device)} · <span className="text-rose-400">{cleanText(x.decoy)}</span>
                            </div>
                            <div className={`font-mono text-[11px] ${theme.mutedClass}`}>
                              {x.ip} · {(x.ts || '').slice(5)}
                            </div>
                          </div>
                          <ChevronDown className={`size-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
                        </div>
                        {open && (
                          <div className="grid grid-cols-2 gap-2 border-t border-rose-400/20 p-2.5 font-mono text-[11px]">
                            <div>IP: {x.ip}</div>
                            <div>MAC: {x.mac || '-'}</div>
                            <div>端口: TCP {x.port}</div>
                            <div>时间: {x.ts}</div>
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </CrystalCard>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 7: DISPOSABLE SANDBOX BROWSER (8446)                          */}
        {/* ================================================================= */}
        {tab === 'sandbox' && (
          <CrystalCard className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-2 text-base font-bold">
                  <FlaskConical className="size-4" /> 阅后即焚 · 隔离防毒浏览器
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs ${
                      sandboxData?.running
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-400'
                        : 'border-current/15 bg-current/5'
                    }`}
                  >
                    <span className={`size-2 rounded-full ${sandboxData?.running ? 'bg-emerald-400' : 'bg-slate-400'}`} />
                    {sandboxData?.running ? `运行中 (${sandboxData.container_id || '-'})` : '已销毁休眠 (0 MB)'}
                  </span>
                </div>
                <div className={`mt-1 text-xs ${theme.mutedClass}`}>
                  可疑链接 / 零指纹冲浪 / 免中毒验证 —— 页面运行在 j 的纯内存容器里，销毁即灰飞烟灭
                </div>
              </div>
              <GlassButton size="sm" icon={<RefreshCw />} iconPosition="start" onClick={fetchSandbox}>
                刷新状态
              </GlassButton>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className={`rounded-2xl border p-3 ${theme.subPanelClass}`}>
                <span className={`block text-[11px] ${theme.mutedClass}`}>存储隔离</span>
                <strong className="mt-1 inline-flex items-center gap-1.5 text-xs text-emerald-400">
                  <Cpu className="size-3.5" /> 100% 纯内存 tmpfs
                </strong>
              </div>
              <div className={`rounded-2xl border p-3 ${theme.subPanelClass}`}>
                <span className={`block text-[11px] ${theme.mutedClass}`}>网络出口</span>
                <strong className="mt-1 inline-flex items-center gap-1.5 text-xs text-sky-400">
                  <Zap className="size-3.5" /> 走家里 PassWall
                </strong>
              </div>
              <div className={`rounded-2xl border p-3 ${theme.subPanelClass}`}>
                <span className={`block text-[11px] ${theme.mutedClass}`}>实时内存 / 容器</span>
                <strong className="mt-1 block font-mono text-xs">
                  {sandboxData?.running ? `${sandboxData.mem_mb} MB · ${sandboxData.container_id || ''}` : '0 MB (未运行)'}
                </strong>
              </div>
              <div className={`rounded-2xl border p-3 ${theme.subPanelClass}`}>
                <span className={`block text-[11px] ${theme.mutedClass}`}>自动焚毁倒计时</span>
                <strong className="mt-1 block font-mono text-xs">
                  {sandboxData?.running ? ((sandboxData.ttl_min || 0) > 0 ? fmtSec(sandboxData.remain_s) : '手动模式') : '--'}
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={sbUrl}
                onChange={(e) => setSbUrl(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter') {
                    const res = await runAction('sandbox_start', { url: sbUrl.trim(), ttl_min: sbTtl }, '正在拉起纯内存隔离浏览器...')
                    await fetchSandbox()
                    if (res.ok) window.open(APP_CONFIG.sandboxUrl, '_blank')
                  }
                }}
                placeholder="可选：粘贴任意网址（留空打开空白隐身页），回车直接沙盒打开..."
                className={`h-10 min-w-[220px] flex-1 rounded-full border px-4 text-xs outline-none ${
                  theme.dark ? 'border-white/15 bg-black/30 text-white placeholder:text-slate-400' : 'border-slate-900/15 bg-white/80 text-slate-900'
                }`}
              />
              <select
                value={sbTtl}
                onChange={(e) => setSbTtl(Number(e.target.value))}
                className={`h-10 rounded-full border px-3.5 text-xs font-semibold outline-none ${
                  theme.dark ? 'border-white/15 bg-black/40 text-white' : 'border-slate-900/15 bg-white/80 text-slate-900'
                }`}
              >
                <option value={15}>15 分钟自动焚毁</option>
                <option value={30}>30 分钟自动焚毁</option>
                <option value={60}>60 分钟自动焚毁</option>
                <option value={0}>手动销毁</option>
              </select>
              <GlassButton
                size="md"
                material="tinted"
                className="bg-sky-500 text-white"
                icon={sandboxData?.running ? <RefreshCw /> : <FlaskConical />}
                iconPosition="start"
                onClick={async () => {
                  const res = await runAction('sandbox_start', { url: sbUrl.trim(), ttl_min: sbTtl }, '正在拉起纯内存隔离浏览器...')
                  await fetchSandbox()
                  if (res.ok) window.open(APP_CONFIG.sandboxUrl, '_blank')
                }}
              >
                {sandboxData?.running ? '用新网址重建' : '启动并打开'}
              </GlassButton>
            </div>

            {sandboxData?.running && (
              <div className="flex flex-wrap items-center gap-2.5">
                <GlassButton
                  size="md"
                  material="tinted"
                  className="bg-emerald-500 text-white"
                  icon={<ExternalLink />}
                  iconPosition="start"
                  onClick={() => window.open(APP_CONFIG.sandboxUrl, '_blank')}
                >
                  全屏打开隔离浏览器 (8446)
                </GlassButton>
                <GlassButton
                  size="md"
                  icon={<RefreshCw />}
                  iconPosition="start"
                  onClick={async () => {
                    await runAction('sandbox_reset', { url: sbUrl.trim(), ttl_min: sbTtl }, '正在焚毁旧环境并重建...')
                    fetchSandbox()
                  }}
                >
                  一键洗白重建
                </GlassButton>
                <GlassButton
                  size="md"
                  material="tinted"
                  className="bg-rose-500 text-white"
                  icon={<Flame />}
                  iconPosition="start"
                  onClick={async () => {
                    await runAction('sandbox_burn', {}, '正在销毁容器与全部内存痕迹...')
                    fetchSandbox()
                  }}
                >
                  立即销毁 (Burn)
                </GlassButton>
              </div>
            )}
          </CrystalCard>
        )}
        </TabErrorBoundary>
        </main>
      </div>

      {/* WIFI QR MODAL */}
      <WifiQrModal open={wifiQrOpen} onClose={() => setWifiQrOpen(false)} dark={theme.dark} demo={IS_DEMO} />

      {/* DEVICE DETAIL & RENAME MODAL (Click any overview card to inspect full specs or rename) */}
      {selectedDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setSelectedDetail(null)}
        >
          <div
            className="crystal-card w-full max-w-[380px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                {editingName && selectedDetail.renameTarget ? (
                  <form
                    className="flex items-center gap-1.5"
                    onSubmit={async (e) => {
                      e.preventDefault()
                      const trimmed = nameDraft.trim()
                      const rtTarget = selectedDetail.renameTarget
                      if (!rtTarget) return
                      const res = await runAction(
                        'rename_device',
                        { name: trimmed, macs: rtTarget.macs, custom_key: rtTarget.customKey },
                        '正在保存备注名...',
                      )
                      if (res.ok) {
                        setSelectedDetail((prev) =>
                          prev ? { ...prev, title: trimmed || rtTarget.defaultName || prev.title } : null,
                        )
                        setEditingName(false)
                        fetchStatus(false, false, true)
                      }
                    }}
                  >
                    <input
                      type="text"
                      autoFocus
                      maxLength={32}
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      placeholder={selectedDetail.renameTarget.defaultName || '输入备注名（留空恢复默认）'}
                      className={`h-8 min-w-0 flex-1 rounded-full border px-3 text-xs font-medium outline-none ${
                        theme.dark
                          ? 'border-white/20 bg-white/[0.07] text-white placeholder:text-zinc-500'
                          : 'border-black/15 bg-white text-zinc-900 placeholder:text-zinc-400'
                      }`}
                    />
                    <button
                      type="submit"
                      className={`h-8 shrink-0 cursor-pointer rounded-full px-3 text-xs font-semibold ${
                        theme.dark ? 'bg-white text-zinc-950' : 'bg-zinc-900 text-white'
                      }`}
                    >
                      保存
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className={`size-2 shrink-0 rounded-full ${selectedDetail.online ? 'bg-emerald-400' : 'bg-zinc-500'}`} />
                    <h2 className="truncate text-base font-semibold">{selectedDetail.title}</h2>
                    {selectedDetail.renameTarget && (
                      <button
                        type="button"
                        title="修改设备备注名"
                        aria-label="修改设备备注名"
                        onClick={() => {
                          setNameDraft(selectedDetail.title)
                          setEditingName(true)
                        }}
                        className={`grid size-6 shrink-0 cursor-pointer place-items-center rounded-full transition-colors ${theme.chipClass} hover:opacity-100 opacity-75`}
                      >
                        <Pencil className="size-3" />
                      </button>
                    )}
                  </div>
                )}
                <div className={`mt-1 text-xs ${theme.mutedClass}`}>{selectedDetail.subtitle}</div>
              </div>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => setSelectedDetail(null)}
                className={`grid size-7 shrink-0 cursor-pointer place-items-center rounded-full ${theme.chipClass}`}
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="mt-4 divide-y divide-current/[0.07] text-xs">
              {selectedDetail.rows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
                  <span className={theme.mutedClass}>{row.label}</span>
                  <span className="text-right font-mono font-medium">{row.value}</span>
                </div>
              ))}
            </div>
            {selectedDetail.privClient && (
              <div className="mt-4 flex justify-end">
                <GlassButton
                  size="sm"
                  icon={<Search />}
                  iconPosition="start"
                  onClick={() => {
                    const c = selectedDetail.privClient
                    setSelectedDetail(null)
                    openTab('privacy', c)
                  }}
                >
                  查看隐私记录
                </GlassButton>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOBILE FLOATING iOS 26 ICON-ONLY WEBGL2 LIQUID GLASS TAB BAR */}
      {isMobile && (
        <div className="mobile-dock-safe mobile-dock-icon-only fixed inset-x-0 z-50 flex justify-center px-5">
          <GlassTabBar
            aria-label="移动端主导航"
            value={tab}
            onValueChange={(v) => openTab(v)}
            surface="liquid"
            lens="liquid"
            items={mobileTabItems}
            style={{ width: '100%' }}
            className="w-full max-w-[330px]"
          />
        </div>
      )}

      {/* REAL WEBGL2 LIQUID GLASS TOASTER */}
      <GlassToaster labels={{ less: '收起', clear: '清空' }} />
    </GlassSurfaceProvider>
  )
}
