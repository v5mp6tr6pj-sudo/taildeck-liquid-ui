<div align="center">
  <img src="public/assets/app_icon.png" alt="TailDeck Liquid UI Icon" width="84" style="border-radius:20px" />
  <h1>TailDeck Liquid UI</h1>
  <p>A minimalist, Apple Liquid Glass–inspired homelab &amp; home-firewall dashboard built with <strong>React 19</strong>, <strong>Tailwind CSS v4</strong>, <strong>Vite 6</strong>, and <strong>WebGL2 Liquid Glass</strong>.</p>
  <p>
    <a href="https://v5mp6tr6pj-sudo.github.io/taildeck-liquid-ui/"><strong>Live Interactive Demo →</strong></a>
    &nbsp;·&nbsp;
    <a href="https://v5mp6tr6pj-sudo.github.io/taildeck-liquid-ui/?theme=dark">Dark Mode</a>
    &nbsp;·&nbsp;
    <a href="https://v5mp6tr6pj-sudo.github.io/taildeck-liquid-ui/?theme=light">Light Mode</a>
  </p>
</div>

---

## Preview

### Dark Mode (Obsidian Liquid Glass)
![TailDeck Liquid UI - Dark Mode](docs/preview-dark.png)

### Light Mode (Alabaster Liquid Glass)
![TailDeck Liquid UI - Light Mode](docs/preview-light.png)

---

## Highlights

- **Monochrome Apple Liquid Glass** — Calm black-and-white optical glass cards with 45° silver-white Fresnel specular rims, zero neon clutter, and zero idle GPU spin.
- **Automatic Local-Timezone Day / Night** — Switches automatically between Light (`06:00–18:59`) and Obsidian Dark (`19:00–05:59`) based on the device's local timezone, with a single Sun/Moon button and monochrome wave transition.
- **Draggable Liquid Glass Vertical Rail (Desktop)** — Elastic pointer-tracked water-drop lens with velocity-based stretch and rubber-band overscroll.
- **Native-Like Mobile PWA** — Zero white launch flash (`theme-color` + `manifest.webmanifest`), silky rubber-band **pull-to-refresh**, and an icon-only floating WebGL2 Liquid Glass bottom dock.
- **Precision Inline SVG Hardware Blueprints** — Zero-network-request monochrome vector icons with 3-layer automatic device classification (OS → hostname/model heuristics → MAC OUI).
- **5 Focused Views** — Device Overview (with click-to-inspect detail modal), Device Control Radar, Privacy DNS X-Ray, Anti-Fraud & Honeypot Sentinel, and Isolated Browser Sandbox.

---

## Quick Start

```bash
cp .env.example .env.local
# Edit .env.local with your own homelab hostnames / portal URLs

npm install
npm run dev
```

### Run Interactive Demo Locally (No Backend Needed)

```bash
VITE_DEMO_MODE=true npm run dev
```

### Production Build

```bash
npm run build
```

The production bundle is emitted to `dist/` and expects a compatible JSON backend serving `/api/status`, `/api/privacy`, `/api/security`, `/api/sandbox`, and `/api/action`.

## Credits & License

- WebGL2 Liquid Glass UI primitives by [bilalgursen/liquid-glass](https://liquidglass.onemorethink.dev/) (MIT).
- MIT License.
