import type { PrivacyData, SandboxData, SecurityData, StatusData } from '@/types'

const rand = (min: number, max: number) => Math.round((min + Math.random() * (max - min)) * 10) / 10

export function createMockStatus(tick = 0): StatusData {
  const wave = (base: number, amp: number, n = 16) =>
    Array.from({ length: n }, (_, i) => ({
      rx: Math.max(0.2, Math.round((base + Math.sin((i + tick) * 0.65) * amp + Math.cos((i + tick) * 0.35) * amp * 0.4) * 10) / 10),
      tx: Math.max(0.1, Math.round((base * 0.42 + Math.cos((i + tick) * 0.55) * amp * 0.5) * 10) / 10),
    }))

  return {
    viewer_ip: '100.64.0.12',
    viewer: { name: 'MacBook Pro', mode: 'direct', via: 'direct', ms: 18 },
    j_ipv6: ['2408:8207::1050'],
    j_ipv6_out: { ok: true, ms: 28 },
    badges: { fraud: 1, honeypot: 0 },
    j_host: {
      cpu_pct: Math.round(4 + Math.sin(tick * 0.7) * 2.5 + 2),
      mem_pct: 34.8,
      mem_used_gb: 5.4,
      mem_total_gb: 15.5,
      disk_free_gb: 312.6,
      uptime: '14d 6h',
      history: Array.from({ length: 16 }, (_, i) => ({
        cpu: Math.max(2, Math.round(6 + Math.sin((i + tick) * 0.6) * 4)),
        mem: 34 + (i % 3) * 0.4,
      })),
    },
    agh: { ratio: 39.2, blocked: 18420, queries: 46980 },
    radar: {
      wan_rx_mbps: rand(1.2, 4.8),
      wan_tx_mbps: rand(0.4, 1.6),
      total_conns: 142 + (tick % 19),
      history: Array.from({ length: 16 }, (_, i) => ({
        label: `${i * 5}s`,
        rx_mbps: Math.max(0.3, Math.round((2.2 + Math.sin((i + tick) * 0.7) * 1.6) * 10) / 10),
        tx_mbps: Math.max(0.1, Math.round((0.8 + Math.cos((i + tick) * 0.5) * 0.5) * 10) / 10),
      })),
    },
    router: {
      ok: true,
      load: '0.18',
      mem_used: 128,
      mem_total: 256,
      uptime: '14d 6h',
      pw_enabled: true,
      pw_node_id: 'smart_shunt',
      pw_node: 'Smart Shunt · Auto',
      honeypot_active: true,
      devices: [
        {
          ip: '192.168.1.50',
          mac: '94:c6:91:00:10:50',
          name: 'Homelab Server',
          state: 'REACHABLE',
          active: true,
          is_j: true,
          conn_type: '有线 · 核心',
          pw_enabled: false,
          kicked: false,
          limit_mbps: '0',
          live: { conns: 84, rx_total: 280e6, tx_total: 92e6, rx_bps: 14200, tx_bps: 4800, rx_rate_h: '14.2 KB/s', tx_rate_h: '4.8 KB/s', total_h: '372.0 MB', history: wave(6, 3) },
        },
        {
          ip: '192.168.1.112',
          mac: 'a4:5e:60:11:22:33',
          name: 'Redmi K70',
          state: 'REACHABLE',
          active: true,
          is_j: false,
          conn_type: 'Wi-Fi 5G -52 dBm',
          pw_enabled: true,
          kicked: false,
          limit_mbps: '0',
          live: { conns: 26, rx_total: 142e6, tx_total: 31e6, rx_bps: 86400, tx_bps: 12100, rx_rate_h: '86.4 KB/s', tx_rate_h: '12.1 KB/s', total_h: '173.4 MB', history: wave(5, 3.5) },
        },
        {
          ip: '192.168.1.128',
          mac: '10:47:80:44:55:66',
          name: 'HONOR Magic6',
          state: 'REACHABLE',
          active: true,
          is_j: false,
          conn_type: 'Wi-Fi 5G -58 dBm',
          pw_enabled: true,
          kicked: false,
          limit_mbps: '0',
          live: { conns: 14, rx_total: 64e6, tx_total: 12e6, rx_bps: 18400, tx_bps: 3200, rx_rate_h: '18.4 KB/s', tx_rate_h: '3.2 KB/s', total_h: '76.2 MB', history: wave(3.2, 2.2) },
        },
        {
          ip: '192.168.1.145',
          mac: 'a4:cf:12:77:88:99',
          name: 'LivingRoom AppleTV',
          state: 'STALE',
          active: false,
          is_j: false,
          conn_type: '离线',
          pw_enabled: true,
          kicked: false,
          limit_mbps: '0',
          live: { conns: 0, rx_total: 920e6, tx_total: 24e6, rx_bps: 0, tx_bps: 0, rx_rate_h: '0 B/s', tx_rate_h: '0 B/s', total_h: '944.0 MB', history: wave(0.5, 0.2) },
        },
      ],
    },
    peers: [
      {
        name: 'MacBook Pro',
        os: 'macOS',
        ip: '100.64.0.12',
        online: true,
        is_viewer: true,
        mode: 'direct',
        via: 'direct',
        ms: 18 + (tick % 4),
        rx: '412.6 MB',
        tx: '1.24 GB',
        rx_rate_h: '12.4 KB/s',
        tx_rate_h: '4.1 KB/s',
        history: wave(5, 2.5),
      },
      {
        name: 'iPhone 16 Pro',
        os: 'iOS',
        ip: '100.64.0.21',
        online: true,
        is_viewer: false,
        mode: 'direct',
        via: 'direct',
        ms: 36 + (tick % 6),
        rx: '286.4 MB',
        tx: '94.8 MB',
        rx_rate_h: '3.8 KB/s',
        tx_rate_h: '1.9 KB/s',
        history: wave(3.5, 2),
      },
    ],
    sites: [
      { name: 'Google', ok: true, ms: 162 },
      { name: 'GitHub', ok: true, ms: 194 },
      { name: 'ChatGPT', ok: true, ms: 218 },
      { name: 'Gemini', ok: true, ms: 246 },
      { name: 'YouTube', ok: true, ms: 178 },
      { name: 'Cloudflare', ok: true, ms: 142 },
    ],
    topology: [
      { icon: 'phone', title: '终端接入', sub: 'Direct · 18ms', status: 'ok' },
      { icon: 'tunnel', title: 'Tailscale 隧道', sub: 'WireGuard 加密', status: 'ok' },
      { icon: 'dns', title: 'AdGuard 净化', sub: '拦截率 39.2%', status: 'ok' },
      { icon: 'router', title: 'OpenWrt 网关', sub: 'BBR + 智能分流', status: 'ok' },
      { icon: 'globe', title: '国际出口', sub: '全链路畅通', status: 'ok' },
    ],
    incidents: [
      { ts: '2026-12-29 11:30:00', level: 'info', title: 'DNS 健康自检通过', detail: 'AdGuard Home 响应 2.1ms，规则库已自动同步' },
      { ts: '2026-12-29 09:15:12', level: 'warn', title: '拦截可疑钓鱼域名', detail: '已由家庭防诈哨兵当场阻断' },
    ],
  }
}

export const MOCK_PRIVACY: PrivacyData = {
  sampled_queries: 1284,
  devices: [
    {
      client: '192.168.1.112',
      name: 'Redmi K70',
      total: 486,
      blocked: 174,
      block_ratio: 35.8,
      tracker_ratio: 29.2,
      categories: [
        { label: '社交 / 即时通讯', count: 168, pct: 34.6 },
        { label: '广告 / 埋点遥测', count: 142, pct: 29.2 },
        { label: '系统云服务', count: 98, pct: 20.2 },
        { label: '视频 / 内容分发', count: 78, pct: 16.0 },
      ],
      top_blocked: [
        { domain: 'tracking.miui.example', count: 64, category: '埋点遥测', custom_blocked: false },
        { domain: 'ads.telemetry.example', count: 48, category: '广告追踪', custom_blocked: true },
      ],
      top_allowed: [
        { domain: 'api.github.com', count: 42, category: '开发服务', custom_blocked: false },
        { domain: 'gateway.icloud.com', count: 29, category: '系统云服务', custom_blocked: false },
      ],
      recent: [
        { time: '13:18:04', domain: 'tracking.miui.example', category: '埋点遥测', blocked: true, custom_blocked: false },
        { time: '13:17:51', domain: 'api.github.com', category: '开发服务', blocked: false, custom_blocked: false },
      ],
    },
    {
      client: '127.0.0.1',
      name: 'Homelab Server',
      total: 312,
      blocked: 96,
      block_ratio: 30.8,
      tracker_ratio: 29.5,
      categories: [
        { label: '开发 / API 服务', count: 152, pct: 48.7 },
        { label: '广告 / 追踪拦截', count: 92, pct: 29.5 },
        { label: '系统更新', count: 68, pct: 21.8 },
      ],
      top_blocked: [{ domain: 'metrics.analytics.example', count: 52, category: '埋点遥测', custom_blocked: false }],
      top_allowed: [{ domain: 'registry.npmjs.org', count: 64, category: '开发服务', custom_blocked: false }],
      recent: [{ time: '13:18:10', domain: 'registry.npmjs.org', category: '开发服务', blocked: false, custom_blocked: false }],
    },
  ],
}

export const MOCK_SECURITY: SecurityData = {
  config: { fraud_qq_enabled: true, honeypot_qq_enabled: true, auto_kick_honeypot: false },
  fraud_events: [
    { ts: '2026-12-29 09:15:12', device: 'Redmi K70', client: '192.168.1.112', category: '钓鱼/欺诈', domain: 'promo-verify-demo.invalid', severity: 'high' },
  ],
  honeypot_events: [],
}

export const MOCK_SANDBOX: SandboxData = {
  running: false,
  remain_s: 0,
}
