import { useId } from 'react'

export type DeviceCategory =
  | 'minipc'
  | 'router'
  | 'laptop'
  | 'desktop'
  | 'iphone'
  | 'ipad'
  | 'android'
  | 'iot'

export type DeviceBrand =
  | 'apple'
  | 'windows'
  | 'linux'
  | 'xiaomi'
  | 'honor'
  | 'huawei'
  | 'oppo'
  | 'vivo'
  | 'samsung'
  | 'android'
  | 'openwrt'
  | 'generic'

export interface DeviceClassification {
  category: DeviceCategory
  brand: DeviceBrand
  badge: string
}

// Common OUI prefixes (first 6 hex chars, uppercase) for fixed (non-randomized) MACs
const OUI_MAP: Record<string, { brand: DeviceBrand; category?: DeviceCategory }> = {
  // Apple
  '001B63': { brand: 'apple' },
  '001CB3': { brand: 'apple' },
  '0025BC': { brand: 'apple' },
  '28CFDA': { brand: 'apple' },
  '3C0754': { brand: 'apple' },
  '5C5948': { brand: 'apple' },
  '600308': { brand: 'apple' },
  '705681': { brand: 'apple' },
  '843835': { brand: 'apple' },
  'A45E60': { brand: 'apple' },
  'ACBC32': { brand: 'apple' },
  'BC52B7': { brand: 'apple' },
  'D023DB': { brand: 'apple' },
  'F01898': { brand: 'apple' },
  'F45C89': { brand: 'apple' },
  // Xiaomi / Redmi
  '0C1DAF': { brand: 'xiaomi', category: 'android' },
  '14F65A': { brand: 'xiaomi', category: 'android' },
  '28E31F': { brand: 'xiaomi', category: 'android' },
  '3480B3': { brand: 'xiaomi', category: 'android' },
  '50642B': { brand: 'xiaomi', category: 'android' },
  '64B473': { brand: 'xiaomi', category: 'android' },
  '742344': { brand: 'xiaomi', category: 'android' },
  '7C1DD9': { brand: 'xiaomi', category: 'android' },
  '8CBEBE': { brand: 'xiaomi', category: 'android' },
  '98FAE3': { brand: 'xiaomi', category: 'android' },
  'B0E235': { brand: 'xiaomi', category: 'android' },
  'C40BCB': { brand: 'xiaomi', category: 'android' },
  'D4970B': { brand: 'xiaomi', category: 'android' },
  'F0B429': { brand: 'xiaomi', category: 'android' },
  'F8A45F': { brand: 'xiaomi', category: 'android' },
  // Huawei / Honor
  '00E0FC': { brand: 'huawei', category: 'android' },
  '2469A5': { brand: 'huawei', category: 'android' },
  '4846FB': { brand: 'huawei', category: 'android' },
  '54A51B': { brand: 'huawei', category: 'android' },
  '70723C': { brand: 'huawei', category: 'android' },
  '88CEFA': { brand: 'huawei', category: 'android' },
  'C8D15E': { brand: 'huawei', category: 'android' },
  'D46AA8': { brand: 'huawei', category: 'android' },
  'E0191D': { brand: 'huawei', category: 'android' },
  '104780': { brand: 'honor', category: 'android' },
  '74A528': { brand: 'honor', category: 'android' },
  // OPPO / OnePlus / vivo / Samsung
  '1C77F6': { brand: 'oppo', category: 'android' },
  'A091A2': { brand: 'oppo', category: 'android' },
  'C09F05': { brand: 'oppo', category: 'android' },
  '2C5731': { brand: 'vivo', category: 'android' },
  '9C2EA1': { brand: 'vivo', category: 'android' },
  '001632': { brand: 'samsung', category: 'android' },
  '5001BB': { brand: 'samsung', category: 'android' },
  '8C71F8': { brand: 'samsung', category: 'android' },
  // PC NICs (Intel / Dell / Lenovo / ASUS)
  '94C691': { brand: 'linux', category: 'minipc' },
  '00155D': { brand: 'windows', category: 'desktop' },
  '3C970E': { brand: 'windows', category: 'laptop' },
  '54EE75': { brand: 'windows', category: 'laptop' },
  'D4BED9': { brand: 'windows', category: 'laptop' },
  'F8B156': { brand: 'windows', category: 'laptop' },
  // IoT / Espressif
  '240AC4': { brand: 'generic', category: 'iot' },
  '30AEA4': { brand: 'generic', category: 'iot' },
  'A4CF12': { brand: 'generic', category: 'iot' },
  'B827EB': { brand: 'linux', category: 'minipc' },
  'DCA632': { brand: 'linux', category: 'minipc' },
}

export function classifyDevice(input: {
  kind?: 'minipc' | 'router'
  name?: string
  os?: string
  mac?: string
}): DeviceClassification {
  if (input.kind === 'minipc') {
    return { category: 'minipc', brand: 'linux', badge: 'Debian · 主机' }
  }
  if (input.kind === 'router') {
    return { category: 'router', brand: 'openwrt', badge: 'OpenWrt · 路由' }
  }

  const name = (input.name || '').trim()
  const nameL = name.toLowerCase()
  const osL = (input.os || '').toLowerCase()

  // Layer 1: Explicit OS (Tailscale peers)
  if (osL.includes('ios')) {
    if (nameL.includes('ipad')) return { category: 'ipad', brand: 'apple', badge: 'iPadOS' }
    return { category: 'iphone', brand: 'apple', badge: 'iOS · iPhone' }
  }
  if (osL.includes('macos') || osL.includes('darwin')) {
    return { category: 'laptop', brand: 'apple', badge: 'macOS · Mac' }
  }
  if (osL.includes('win')) {
    const isDesk = /desktop|tower|workstation/i.test(name)
    return { category: isDesk ? 'desktop' : 'laptop', brand: 'windows', badge: isDesk ? 'Windows · 台式' : 'Windows · 电脑' }
  }
  if (osL.includes('linux')) {
    const isDesk = /desktop|server|nas|node/i.test(name)
    return { category: isDesk ? 'minipc' : 'laptop', brand: 'linux', badge: 'Linux · 终端' }
  }
  if (osL.includes('android')) {
    const b = detectAndroidBrand(name)
    return { category: 'android', brand: b.brand, badge: b.badge }
  }

  // Layer 2: Hostname & model-code heuristics
  if (/iphone/i.test(name)) return { category: 'iphone', brand: 'apple', badge: 'iOS · iPhone' }
  if (/ipad/i.test(name)) return { category: 'ipad', brand: 'apple', badge: 'iPadOS' }
  if (/macbook|mac-?mini|imac|macpro/i.test(name)) return { category: 'laptop', brand: 'apple', badge: 'macOS · Mac' }

  if (/desktop-|workstation|tower|pc-/i.test(name)) {
    return { category: 'desktop', brand: 'windows', badge: 'Windows · 台式' }
  }
  if (/laptop|notebook|thinkpad|surface|xps|matebook|zenbook|rog|legion|y9000|r9000|magicbook|win10|win11/i.test(name)) {
    return { category: 'laptop', brand: 'windows', badge: 'Windows · 电脑' }
  }

  if (/tv|mibox|appletv|homepod|xiaoai|camera|cam|watch|band|printer|nas|synology|esp_|tuya|aqara|yeelight|mijia|miio|plug|lamp/i.test(name)) {
    return { category: 'iot', brand: 'generic', badge: 'IoT · 智能设备' }
  }

  const ab = detectAndroidBrand(name)
  if (ab.matched) {
    return { category: 'android', brand: ab.brand, badge: ab.badge }
  }

  // Layer 3: Fixed MAC OUI lookup (skip locally-administered randomized MACs)
  if (input.mac) {
    const hex = input.mac.replace(/[^0-9a-fA-F]/g, '').toUpperCase()
    if (hex.length >= 6) {
      const firstByte = parseInt(hex.slice(0, 2), 16)
      const isRandomMac = (firstByte & 0x02) !== 0
      if (!isRandomMac) {
        const hit = OUI_MAP[hex.slice(0, 6)]
        if (hit) {
          if (hit.brand === 'apple') return { category: 'iphone', brand: 'apple', badge: 'Apple 设备' }
          if (hit.brand === 'xiaomi') return { category: 'android', brand: 'xiaomi', badge: '小米 · Android' }
          if (hit.brand === 'honor') return { category: 'android', brand: 'honor', badge: '荣耀 · Android' }
          if (hit.brand === 'huawei') return { category: 'android', brand: 'huawei', badge: '华为 · 鸿蒙' }
          if (hit.brand === 'oppo') return { category: 'android', brand: 'oppo', badge: 'OPPO · Android' }
          if (hit.brand === 'vivo') return { category: 'android', brand: 'vivo', badge: 'vivo · Android' }
          if (hit.brand === 'samsung') return { category: 'android', brand: 'samsung', badge: '三星 · Android' }
          if (hit.category === 'laptop') return { category: 'laptop', brand: 'windows', badge: 'PC · 电脑' }
          if (hit.category === 'desktop') return { category: 'desktop', brand: 'windows', badge: 'PC · 台式' }
          if (hit.category === 'iot') return { category: 'iot', brand: 'generic', badge: 'IoT · 终端' }
        }
      }
    }
  }

  // Default fallback for mobile/unknown Wi-Fi devices
  return { category: 'android', brand: 'android', badge: 'Android · 终端' }
}

function detectAndroidBrand(name: string): { matched: boolean; brand: DeviceBrand; badge: string } {
  // Xiaomi / Redmi / POCO model codes (e.g. M2004J19C, 2201123C, 23049RAD8C)
  if (/^(m\d{4}[a-z0-9]+|2\d{6}[a-z0-9]{2,4})|xiaomi|redmi|poco|mi[-_\s]?\d|hongmi|k[34567]0/i.test(name)) {
    return { matched: true, brand: 'xiaomi', badge: '小米 · Android' }
  }
  // Honor (e.g. 22110, HONOR, Magic, ALI-AN00, REA-AN00, PGT-AN00, ELP-AN00, BVL-AN00)
  if (/^(22110|honor|magic|ali-|rea-|pgt-|elp-|bvl-|fne-|ver-|nla-)/i.test(name) || /honor|荣耀/i.test(name)) {
    return { matched: true, brand: 'honor', badge: '荣耀 · Android' }
  }
  // Huawei (Mate, Pura, Nova, ELS-, NOH-, ALN-, BRQ-)
  if (/huawei|华为|harmony|mate\d|pura|nova\d|^(els-|noh-|aln-|brq-|cet-|dco-)/i.test(name)) {
    return { matched: true, brand: 'huawei', badge: '华为 · 鸿蒙' }
  }
  // OPPO / OnePlus / Realme
  if (/oppo|oneplus|realme|一加|真我|^(ph[a-z]\d|pg[a-z]\d|cph\d|rmx\d|pjd\d|pje\d)/i.test(name)) {
    return { matched: true, brand: 'oppo', badge: 'OPPO · Android' }
  }
  // vivo / iQOO
  if (/vivo|iqoo|^(v2\d{3}|pd\d{4})/i.test(name)) {
    return { matched: true, brand: 'vivo', badge: 'vivo · Android' }
  }
  // Samsung
  if (/samsung|galaxy|三星|^sm-[a-z]\d/i.test(name)) {
    return { matched: true, brand: 'samsung', badge: '三星 · Android' }
  }
  return { matched: false, brand: 'android', badge: 'Android · 手机' }
}

/** Crisp brand micro-glyph rendered inside screen/chassis center */
function BrandGlyph({ brand, x, y }: { brand: DeviceBrand; x: number; y: number }) {
  switch (brand) {
    case 'apple':
      return (
        <g transform={`translate(${x - 6}, ${y - 7})`} fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
          {/* Minimalist line-art Apple silhouette */}
          <path d="M6.2 3.1 C6.8 2.2 7.5 1.7 8.4 1.6 C8.3 2.5 7.8 3.2 7.0 3.7" />
          <path d="M6.2 4.6 C4.7 4.2 3.0 5.0 2.6 6.8 C2.1 8.8 3.2 11.8 4.7 12.6 C5.3 12.9 5.8 12.6 6.4 12.6 C7.0 12.6 7.5 12.9 8.1 12.6 C9.2 12.0 9.9 10.6 10.2 9.4 C8.8 8.9 8.5 7.0 9.7 6.1 C9.1 5.0 7.7 4.3 6.2 4.6 Z" />
        </g>
      )
    case 'windows':
      return (
        <g transform={`translate(${x - 6}, ${y - 6})`} fill="none" stroke="currentColor" strokeWidth="1.25" opacity="0.9">
          <rect x="0.8" y="0.8" width="4.4" height="4.4" rx="0.6" />
          <rect x="6.8" y="0.8" width="4.4" height="4.4" rx="0.6" />
          <rect x="0.8" y="6.8" width="4.4" height="4.4" rx="0.6" />
          <rect x="6.8" y="6.8" width="4.4" height="4.4" rx="0.6" />
        </g>
      )
    case 'linux':
      return (
        <g transform={`translate(${x - 7}, ${y - 5})`} fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
          <path d="M1.5 2 L5.5 5 L1.5 8" />
          <line x1="7.5" y1="8" x2="12.5" y2="8" />
        </g>
      )
    case 'xiaomi':
      return (
        <g transform={`translate(${x - 8}, ${y - 5.5})`} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.95">
          {/* Iconic MI squircle monogram */}
          <rect x="0.5" y="0.5" width="15" height="10" rx="2.8" strokeWidth="1.15" opacity="0.55" />
          <path d="M3.5 8 V3.4 H7.8 C8.5 3.4 9 3.9 9 4.6 V8" />
          <line x1="6.2" y1="5.2" x2="6.2" y2="8" />
          <line x1="11.8" y1="3.4" x2="11.8" y2="8" />
        </g>
      )
    case 'honor':
      return (
        <g transform={`translate(${x - 9}, ${y - 4.5})`} opacity="0.95">
          <text
            x="9"
            y="7.2"
            textAnchor="middle"
            fill="currentColor"
            fontSize="6.6"
            fontWeight="800"
            letterSpacing="0.8"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            HONOR
          </text>
        </g>
      )
    case 'huawei':
      return (
        <g transform={`translate(${x - 7}, ${y - 6})`} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" opacity="0.92">
          {/* Minimalist 5-petal fan */}
          <path d="M7 10.5 L7 2" />
          <path d="M7 10.5 L3.2 3.6" />
          <path d="M7 10.5 L10.8 3.6" />
          <path d="M7 10.5 L1.2 7.2" />
          <path d="M7 10.5 L12.8 7.2" />
        </g>
      )
    case 'oppo':
      return (
        <g transform={`translate(${x - 9}, ${y - 4.5})`} opacity="0.95">
          <text x="9" y="7.2" textAnchor="middle" fill="currentColor" fontSize="6.6" fontWeight="800" letterSpacing="0.9" fontFamily="ui-sans-serif, system-ui, sans-serif">
            OPPO
          </text>
        </g>
      )
    case 'vivo':
      return (
        <g transform={`translate(${x - 9}, ${y - 4.5})`} opacity="0.95">
          <text x="9" y="7.2" textAnchor="middle" fill="currentColor" fontSize="7.2" fontWeight="800" letterSpacing="0.7" fontFamily="ui-sans-serif, system-ui, sans-serif">
            vivo
          </text>
        </g>
      )
    case 'samsung':
      return (
        <g transform={`translate(${x - 9}, ${y - 4.5})`} opacity="0.95">
          <text x="9" y="7.2" textAnchor="middle" fill="currentColor" fontSize="6.2" fontWeight="800" letterSpacing="0.5" fontFamily="ui-sans-serif, system-ui, sans-serif">
            GALAXY
          </text>
        </g>
      )
    case 'android':
      return (
        <g transform={`translate(${x - 6.5}, ${y - 5})`} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.88">
          <path d="M2 8.5 A4.5 4.5 0 0 1 11 8.5 Z" />
          <line x1="4" y1="4.4" x2="2.6" y2="2" />
          <line x1="9" y1="4.4" x2="10.4" y2="2" />
          <circle cx="4.8" cy="6.6" r="0.6" fill="currentColor" />
          <circle cx="8.2" cy="6.6" r="0.6" fill="currentColor" />
        </g>
      )
    default:
      return null
  }
}

function BlueprintSvg({ category, brand, online }: { category: DeviceCategory; brand: DeviceBrand; online: boolean }) {
  const uid = useId().replace(/:/g, '')
  const gradId = `bp-stroke-${uid}`
  const fillId = `bp-fill-${uid}`

  return (
    <svg
      viewBox="0 0 112 76"
      className={`h-full w-full transition-opacity duration-200 ${online ? 'opacity-100' : 'opacity-55'}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.92" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id={fillId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.08" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.015" />
        </linearGradient>
      </defs>

      {category === 'minipc' && (
        <g stroke={`url(#${gradId})`} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          {/* Isometric sleek Mini-PC chassis */}
          <path d="M22 33 L56 17 L90 33 L56 49 Z" fill={`url(#${fillId})`} />
          <path d="M22 33 V47 L56 63 L90 47 V33" fill={`url(#${fillId})`} />
          <line x1="56" y1="49" x2="56" y2="63" opacity="0.65" />
          {/* Top precision chamfer detail */}
          <path d="M34 33 L56 22.5 L78 33 L56 43.5 Z" strokeWidth="1.05" opacity="0.4" />
          {/* Front ports & vent slits */}
          <line x1="30" y1="43" x2="36" y2="46" strokeWidth="1.4" opacity="0.7" />
          <line x1="39" y1="47.5" x2="43" y2="49.5" strokeWidth="1.4" opacity="0.7" />
          {/* Right side cooling grille */}
          <line x1="65" y1="53" x2="65" y2="48" strokeWidth="1.2" opacity="0.5" />
          <line x1="70" y1="50.5" x2="70" y2="45.5" strokeWidth="1.2" opacity="0.5" />
          <line x1="75" y1="48" x2="75" y2="43" strokeWidth="1.2" opacity="0.5" />
          <line x1="80" y1="45.5" x2="80" y2="40.5" strokeWidth="1.2" opacity="0.5" />
          {/* Live status LED */}
          <circle cx="49" cy="52" r="2.2" fill={online ? '#4ade80' : '#94a3b8'} stroke="none" />
        </g>
      )}

      {category === 'router' && (
        <g stroke={`url(#${gradId})`} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          {/* 4 high-gain AX3000T vertical antennas */}
          <path d="M30 42 L26 14" />
          <path d="M44 40 L42 11" />
          <path d="M68 40 L70 11" />
          <path d="M82 42 L86 14" />
          {/* Subtle RF wave arcs */}
          <path d="M49 20 A11 11 0 0 1 63 20" strokeWidth="1.2" opacity="0.55" />
          <path d="M45 15 A17 17 0 0 1 67 15" strokeWidth="1.1" opacity="0.35" />
          {/* Main router chassis */}
          <path d="M22 44 L30 39 H82 L90 44 V56 C90 58.2 88.2 60 86 60 H26 C23.8 60 22 58.2 22 56 Z" fill={`url(#${fillId})`} />
          <line x1="23" y1="45.5" x2="89" y2="45.5" strokeWidth="1.1" opacity="0.45" />
          {/* Front status LEDs */}
          <circle cx="33" cy="52.5" r="2" fill={online ? '#4ade80' : '#94a3b8'} stroke="none" />
          <circle cx="41" cy="52.5" r="1.5" fill="var(--cc-cool, #38bdf8)" stroke="none" opacity="0.85" />
          <line x1="60" y1="52.5" x2="80" y2="52.5" strokeWidth="1.5" opacity="0.55" />
        </g>
      )}

      {category === 'laptop' && (
        <g stroke={`url(#${gradId})`} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          {/* Thin-bezel display lid */}
          <rect x="26" y="13" width="60" height="39" rx="4.5" fill={`url(#${fillId})`} />
          <rect x="30" y="17" width="52" height="31" rx="2" strokeWidth="1.05" opacity="0.35" />
          {/* Camera dot */}
          <circle cx="56" cy="15" r="0.9" fill="currentColor" stroke="none" opacity="0.6" />
          {/* Unibody keyboard base */}
          <path d="M18 52 H94 L98 58.5 C98.5 60 97.4 61.5 95.8 61.5 H16.2 C14.6 61.5 13.5 60 14 58.5 Z" fill={`url(#${fillId})`} />
          {/* Trackpad notch */}
          <line x1="48" y1="56.5" x2="64" y2="56.5" strokeWidth="1.5" opacity="0.65" />
          <BrandGlyph brand={brand} x={56} y={32.5} />
        </g>
      )}

      {category === 'desktop' && (
        <g stroke={`url(#${gradId})`} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          {/* Monitor */}
          <rect x="18" y="14" width="52" height="34" rx="4" fill={`url(#${fillId})`} />
          <line x1="44" y1="48" x2="44" y2="58" />
          <line x1="32" y1="58" x2="56" y2="58" />
          {/* Side Tower */}
          <rect x="76" y="16" width="18" height="42" rx="3.5" fill={`url(#${fillId})`} />
          <line x1="81" y1="24" x2="89" y2="24" strokeWidth="1.2" opacity="0.55" />
          <line x1="81" y1="28.5" x2="89" y2="28.5" strokeWidth="1.2" opacity="0.55" />
          <circle cx="85" cy="50" r="1.8" fill={online ? '#4ade80' : '#94a3b8'} stroke="none" />
          <BrandGlyph brand={brand} x={44} y={31} />
        </g>
      )}

      {category === 'iphone' && (
        <g stroke={`url(#${gradId})`} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          {/* iPhone Titanium frame */}
          <rect x="38" y="8" width="36" height="60" rx="7.5" fill={`url(#${fillId})`} />
          {/* Side buttons */}
          <line x1="36.2" y1="21" x2="36.2" y2="27" strokeWidth="1.5" opacity="0.7" />
          <line x1="36.2" y1="30" x2="36.2" y2="36" strokeWidth="1.5" opacity="0.7" />
          <line x1="75.8" y1="25" x2="75.8" y2="34" strokeWidth="1.5" opacity="0.7" />
          {/* Dynamic Island */}
          <rect x="49.5" y="12.5" width="13" height="3.4" rx="1.7" fill="currentColor" stroke="none" opacity="0.72" />
          {/* Home indicator */}
          <line x1="49" y1="63" x2="63" y2="63" strokeWidth="1.6" opacity="0.65" />
          <BrandGlyph brand="apple" x={56} y={39} />
        </g>
      )}

      {category === 'ipad' && (
        <g stroke={`url(#${gradId})`} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          <rect x="22" y="13" width="68" height="50" rx="6.5" fill={`url(#${fillId})`} />
          <rect x="26" y="17" width="60" height="42" rx="3" strokeWidth="1.05" opacity="0.35" />
          <circle cx="56" cy="15" r="0.9" fill="currentColor" stroke="none" opacity="0.6" />
          <line x1="47" y1="56.5" x2="65" y2="56.5" strokeWidth="1.5" opacity="0.55" />
          <BrandGlyph brand="apple" x={56} y={38} />
        </g>
      )}

      {category === 'android' && (
        <g stroke={`url(#${gradId})`} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          {/* Modern full-screen Android smartphone */}
          <rect x="38" y="8" width="36" height="60" rx="6.5" fill={`url(#${fillId})`} />
          {/* Side volume + power */}
          <line x1="75.8" y1="20" x2="75.8" y2="29" strokeWidth="1.5" opacity="0.7" />
          <line x1="75.8" y1="33" x2="75.8" y2="39" strokeWidth="1.5" opacity="0.7" />
          {/* Punch-hole camera */}
          <circle cx="56" cy="13.5" r="1.5" fill="currentColor" stroke="none" opacity="0.75" />
          {/* Bottom gesture bar */}
          <line x1="49.5" y1="63" x2="62.5" y2="63" strokeWidth="1.5" opacity="0.55" />
          <BrandGlyph brand={brand} x={56} y={38.5} />
        </g>
      )}

      {category === 'iot' && (
        <g stroke={`url(#${gradId})`} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          {/* Smart IoT hexagon hub + signal waves */}
          <polygon points="56,14 78,26 78,50 56,62 34,50 34,26" fill={`url(#${fillId})`} />
          <circle cx="56" cy="38" r="7" strokeWidth="1.35" opacity="0.8" />
          <circle cx="56" cy="38" r="2.2" fill={online ? '#4ade80' : '#94a3b8'} stroke="none" />
          <path d="M23 30 A16 16 0 0 0 23 46" strokeWidth="1.25" opacity="0.55" />
          <path d="M89 30 A16 16 0 0 1 89 46" strokeWidth="1.25" opacity="0.55" />
        </g>
      )}
    </svg>
  )
}

export function DeviceBlueprintStage({
  kind,
  name,
  os,
  mac,
  online = true,
  dark = true,
}: {
  kind?: 'minipc' | 'router'
  name?: string
  os?: string
  mac?: string
  online?: boolean
  dark?: boolean
}) {
  const info = classifyDevice({ kind, name, os, mac })

  return (
    <div
      className={`relative flex h-[64px] w-[64px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border md:h-[96px] md:w-full ${
        dark ? 'border-white/[0.06] bg-white/[0.025]' : 'border-black/[0.05] bg-black/[0.02]'
      }`}
    >
      {/* Precision monochrome vector blueprint */}
      <div className="relative z-10 h-[50px] w-[58px] md:h-[72px] md:w-[108px]">
        <BlueprintSvg category={info.category} brand={info.brand} online={online} />
      </div>

      {/* Desktop bottom-right subtle brand label */}
      <span
        className={`pointer-events-none absolute right-2.5 bottom-2 z-10 hidden text-[10px] font-medium tracking-wide md:inline ${
          dark ? 'text-zinc-500' : 'text-zinc-400'
        }`}
      >
        {info.badge}
      </span>
    </div>
  )
}
