# Design System (`DESIGN.md`)

## Visual Direction
**Clinical-Grade Futurism & Executive Telemetry**
Dark obsidian canvas paired with luminous telehealth teal, cobalt, and crisp financial-margin emerald/amber/crimson indicators. Designed around a 3D scroll-choreographed WebGL backdrop that physically visualizes the closed-loop patient-to-margin flywheel.

## Typography
- **Display / Headings**: `Space Grotesk` or `Plus Jakarta Sans` (clean geometric precision)
- **Body / UI**: `Inter`
- **Telemetry / JSON / CPT Codes**: `JetBrains Mono`

## Color Palette
- **Canvas Background**: `#050814` (Deep Obsidian Navy)
- **Elevated Glass Surface**: `rgba(13, 20, 40, 0.72)` with `1px solid rgba(148, 163, 184, 0.16)` and backdrop blur
- **Primary Brand Accent (Telehealth Teal)**: `#14B8A6` (`#2DD4BF` highlight)
- **Secondary Brand Accent (Teladoc Cobalt)**: `#3B82F6`
- **Margin / Covered Success**: `#10B981`
- **High-Deductible / Capacity Warning**: `#F59E0B`
- **Churn / Denial / OON Alert**: `#F43F5E`
- **Primary Text**: `#F8FAFC`
- **Muted Telemetry Text**: `#94A3B8`

## 3D Scroll & Motion Language
- **3D WebGL Flywheel Backdrop**: Fixed Three.js canvas driven by `window.scrollY` progress (0.0 -> 1.0). As the user scrolls through the 5 narrative chapters, the 3D camera smoothly orbits through:
  1. Hero Overview (4 glowing orbital agent nodes + particle cash-flow ring)
  2. Eligibility & OCR Gateway (teal scanning plane)
  3. Provider Capacity Lattice (connected state-licensure nodes)
  4. CPT Claims & Margin Vault (emerald/amber bar geometry)
  5. Closed-Loop CAC Optimizer (rebalancing orbital vectors)
- **Cards**: `16px` border radius (`rounded-2xl`), subtle 3D hover tilt / glass specular border.
- **UX States**: Explicit loading skeletons/spinners per agent step, empty states, clear error banners, synthetic-data compliance badge pinned in the top bar.
