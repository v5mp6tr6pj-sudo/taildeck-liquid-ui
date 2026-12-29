export type TabId = 'overview' | 'radar' | 'privacy' | 'security' | 'sandbox'

export interface HistoryPoint {
  rx: number
  tx: number
}

export interface DevLive {
  conns: number
  rx_total: number
  tx_total: number
  rx_bps: number
  tx_bps: number
  rx_rate_h: string
  tx_rate_h: string
  total_h: string
  history?: HistoryPoint[]
}

export interface RouterDevice {
  ip: string
  mac: string
  name: string
  raw_host?: string
  state: string
  active: boolean
  conn_type: string
  is_j: boolean
  pw_enabled: boolean
  kicked: boolean
  limit_mbps: string
  all_ips?: string[]
  all_macs?: string[]
  live: DevLive
}

export interface TailscalePeer {
  name: string
  raw_name?: string
  os: string
  ip: string
  online: boolean
  mode: string
  via?: string
  ms?: number | null
  rx: string
  tx: string
  rx_rate_h?: string
  tx_rate_h?: string
  is_viewer?: boolean
  history?: HistoryPoint[]
}

export interface StatusData {
  viewer?: { name: string; mode: string; via?: string; ms?: number }
  viewer_ip?: string
  j_ipv6?: string[]
  j_ipv6_out?: { ok: boolean; ms: number }
  j_host?: {
    cpu_pct: number
    mem_pct: number
    mem_used_gb: number
    mem_total_gb: number
    disk_free_gb: number
    uptime: string
    history?: { cpu: number; mem: number }[]
  }
  agh?: { ratio: number; queries?: number; blocked?: number }
  router?: {
    ok: boolean
    uptime: string
    load: string
    mem_used: number
    mem_total: number
    pw_enabled: boolean
    pw_node_id: string
    pw_node: string
    honeypot_active: boolean
    devices: RouterDevice[]
  }
  radar?: {
    wan_rx_mbps: number
    wan_tx_mbps: number
    total_conns: number
    history?: { label: string; rx_mbps: number; tx_mbps: number }[]
  }
  peers?: TailscalePeer[]
  topology?: { icon: string; title: string; sub: string; status: 'ok' | 'warn' | 'err' }[]
  sites?: { name: string; ok: boolean; ms: number }[]
  incidents?: { ts: string; level: string; title: string; detail: string }[]
  badges?: { fraud: number; honeypot: number }
  custom_names?: Record<string, string>
}

export interface GeoArc {
  cc: string
  flag: string
  country: string
  city: string
  lat: number
  lon: number
  org: string
  kind: 'overseas' | 'cn'
  conns: number
  bytes_h: string
  ports?: number[]
  device_ips?: string[]
  device_names?: string[]
  domains?: string[]
  ips?: string[]
}

export interface GeoMapData {
  home?: { name: string; lat: number; lon: number }
  target_hubs: number
  country_count: number
  overseas_conns: number
  total_conns: number
  updated_at: string
  devices: { ip: string; name: string }[]
  countries: { cc: string; flag: string; name: string; targets: number; conns: number; bytes_h: string }[]
  arcs: GeoArc[]
}

export interface PrivacyDevice {
  client: string
  name: string
  total: number
  blocked: number
  block_ratio: number
  tracker_ratio: number
  categories: { label: string; count: number; pct: number }[]
  top_blocked: { domain: string; count: number; category: string; custom_blocked?: boolean }[]
  top_allowed: { domain: string; count: number; category: string; custom_blocked?: boolean }[]
  recent: { time: string; domain: string; category: string; blocked: boolean; custom_blocked?: boolean }[]
}

export interface PrivacyData {
  sampled_queries: number
  devices: PrivacyDevice[]
}

export interface PasswallNode {
  id: string
  name: string
  grade: 'S' | 'A' | 'B' | 'C' | 'F'
  score: number
  google_ms: number | null
  jitter_ms: number | null
  loss: number
  speed_mbps: number
  exit_country: string
  chatgpt: string
  gemini: string
}

export interface NodesData {
  current_tcp_node: string
  current_tcp_name: string
  updated_at: string
  audit_running: boolean
  auto_best_members: string[]
  summary: { total: number; alive: number; S: number; A: number; B: number; C: number; F: number }
  nodes: PasswallNode[]
}

export interface SecurityData {
  config: {
    fraud_qq_enabled: boolean
    honeypot_qq_enabled: boolean
    auto_kick_honeypot: boolean
  }
  fraud_events: { ts: string; domain: string; device: string; client: string; category: string; severity: string }[]
  honeypot_events: { ts: string; device: string; decoy: string; ip: string; mac: string; port: number; auto_kicked: boolean }[]
}

export interface SandboxData {
  running: boolean
  container_id?: string
  mem_mb?: number
  ttl_min?: number
  remain_s?: number
}

const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\uFE0F\u200D]+/gu

export function cleanText(s: unknown): string {
  return String(s ?? '').replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim()
}
