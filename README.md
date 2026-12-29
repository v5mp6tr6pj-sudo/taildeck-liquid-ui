# TailDeck Liquid UI

A minimalist, Apple Liquid Glass–inspired homelab & home-firewall dashboard built with **React 19**, **Tailwind CSS v4**, **Vite 6**, and **WebGL2 Liquid Glass** ([bilalgursen/liquid-glass](https://liquidglass.onemorethink.dev/)).

## Highlights

- **Monochrome Apple Liquid Glass Aesthetic** — Calm black-and-white optical glass cards with 45° Fresnel specular rims, zero neon clutter, and zero idle GPU spin.
- **Automatic Local-Timezone Day / Night Mode** — Automatically switches between pure Light (06:00–18:59) and deep Obsidian Dark (19:00–05:59) based on the user's local timezone, with a single Sun/Moon toggle and monochrome wave transition.
- **Draggable Liquid Glass Vertical Icon Rail (Desktop)** — Elastic pointer-tracked water-drop lens with velocity-based stretch and rubber-band overscroll.
- **Icon-Only Floating WebGL2 Dock (Mobile)** — Clean iOS-style floating tab bar with real WebGL2 glass lens refraction and PWA Home Screen icon support.
- **Precision Inline SVG Hardware Blueprints** — Zero-network-request monochrome vector icons with 3-layer automatic device classification (OS → hostname/model heuristics → MAC OUI).
- **5 Focused Views** — Device Overview (with click-to-inspect detail modal), Device Control Radar, Privacy DNS X-Ray, Anti-Fraud & Honeypot Sentinel, and Isolated Browser Sandbox.

## Quick Start

```bash
cp .env.example .env.local
# Edit .env.local with your own homelab hostnames / portal URLs

npm install
npm run dev
```

### Production Build

```bash
npm run build
```

The production bundle is emitted to `dist/` and expects a compatible JSON backend serving `/api/status`, `/api/privacy`, `/api/security`, `/api/sandbox`, and `/api/action`.

## License

MIT
