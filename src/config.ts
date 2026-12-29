const env = import.meta.env

export const APP_CONFIG = {
  hostName: env.VITE_HOST_NAME || 'Homelab Server',
  hostSubtitle: env.VITE_HOST_SUBTITLE || 'Linux · Exit Node',
  hostIp: env.VITE_HOST_IP || '192.168.1.50',
  routerName: env.VITE_ROUTER_NAME || 'OpenWrt Router',
  routerIp: env.VITE_ROUTER_IP || '192.168.1.1',
  portals: {
    nav: env.VITE_PORTAL_NAV || 'https://homelab.example.ts.net:8443',
    adguard: env.VITE_PORTAL_ADGUARD || 'https://homelab.example.ts.net:8440',
    router: env.VITE_PORTAL_ROUTER || 'https://homelab.example.ts.net:8441',
    search: env.VITE_PORTAL_SEARCH || 'https://homelab.example.ts.net:8448',
    bot: env.VITE_PORTAL_BOT || 'https://homelab.example.ts.net/',
  },
  sandboxUrl: env.VITE_SANDBOX_URL || 'https://homelab.example.ts.net:8446',
} as const
