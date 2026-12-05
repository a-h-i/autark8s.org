# autark8s Design Identity & Website Specification (`autark8s.org`)

**Status:** Draft for approval (pending builder check). Amended 2026-12-05: the R1 arc mark is replaced by a wordmark-first identity (§5.1).  
**Target state:** General-audience OSS launch (CLI, local VM sandbox, desktop GUI app, provider-tier docs, versioned releases)  
**Scope:** Brand & design token system (`autark8s` visual identity across web, diagrams, CLI, and desktop app) + `autark8s.org` website architecture and page specifications.

---

## 1. Intent & Why

`autark8s` began as an internal company infrastructure repository and is on a roadmap to mature into a general-audience open-source project. Adopting it today requires cloning a large repository and carrying high operational cognitive load. Reaching a general audience requires lowering that barrier (via a CLI, local VM sandbox, desktop GUI, provider decoupling, and versioned upgrades) alongside a credible CNCF-grade front door at `autark8s.org`.

Settling the **design identity** first ensures that `autark8s.org`, the repository's architecture diagrams, and the upcoming desktop management app (roadmap item 7) share one coherent visual language, token system, and UI component vocabulary from day one.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Establish a distinct, hardware-serious brand identity and shared design system before building the desktop GUI app.
- Give prospective adopters a clear CNCF-style project website covering landing (`/`, topology & proof first), `/quickstart`, `/docs`, `/compare`, `/use-cases`, `/philosophy`, `/changelog`, and `/security`.
- Lead with the core differentiator: **no management cluster** — plain Linux hosts carrying independent peer clusters, with every layer from disk encryption to dashboards in one Git repository owned by the adopter.
- Publish `docs/` and `design/` directly from this repository as the single source of truth for documentation, eliminating doc drift.
- Keep the web stack 100% open, self-contained, and self-hostable (static HTML output, self-hosted open fonts, zero external CDN or SaaS dependencies).

### Non-Goals
- Building or launching `autark8s.org` immediately; this spec targets the post-CLI/sandbox/desktop-app launch state while the product matures.
- Hiding current engineering trade-offs or operational expectations; the site explicitly documents who is better served elsewhere.
- Any hosted SaaS control plane, user accounts, telemetry collection, or paid tier.
- Rewriting or duplicating existing `docs/` and `design/` markdown into separate website-only files.

### Anti-Goals
- **Vendor lock-in on the website itself:** no proprietary hosting-only runtime features (no SSR server requirement, no image-optimization lock-in), no Google Fonts / third-party font CDNs, and no commercial analytics black boxes.
- **Generic cloud-native cliché:** no purple/indigo AI gradients or glossy SaaS fluff.
- **Dishonest comparisons:** never omit where competitors (e.g., `hetzner-k3s`, `onedr0p/cluster-template`, `Syself Autopilot`, `Harvester`, `Cozystack`, `Cluster API`) are faster or a better fit.

---

## 3. Constraints

- **Open fonts & assets:** Typography must use SIL Open Font License (OFL) fonts bundled locally as `WOFF2`. Third-party project logos in `design/assets/` remain subject to their owners' licences and trademark terms listed in `design/assets/README.md` (used solely to name projects used, claiming no endorsement).
- **Static & self-hostable:** The entire website compiles to static files (`HTML`/`CSS`/`JS`/assets) deployable on GitHub Pages, Caddy/Nginx inside an `autark8s` cluster, or any static host.
- **Two-road documentation rule:** Docs pages must present the **plain SSH road** first as the primary path, with provider-specific convenience tooling shown as a secondary path alongside provider tiers (`first class`, `verified`, `should work`).
- **Dual-surface readability:** Dark-first chrome for the marketing site and desktop app; warm light-paper default (`#FAF9F6`) with dark-mode toggle parity for long-form `/docs/*` reading.

---

## 4. Build Approaches Evaluated & Chosen

| Approach | Summary | Tradeoff | Decision |
|---|---|---|---|
| **Astro + Starlight + `design-tokens/`** | Custom Astro islands for landing/compare + Starlight for `docs/` & `design/`, sharing CSS/JSON tokens. | Near-zero JS and native light-docs/dark-hero split, but UI components aren't directly shared with a React desktop app. | Rejected |
| **Docusaurus (React)** | Standard CNCF React docs + custom pages. | Pure React, but heavier client bundle and high friction overriding Infima CSS for the dark landing + light-paper docs split. | Rejected |
| **Hugo + custom theme** | Single Go binary fitting `mise.toml`. | Fast static builds, but poor ergonomics for interactive topology, Motion transitions, and filterable 16-tool comparison UI. | Rejected |
| **Vite + React + Tailwind + Motion + MDX (SSG)** | React app compiled via Vite with build-time static pre-rendering (SSG), `Shiki` syntax highlighting, and `Pagefind` static search. | Requires wiring SSG pre-rendering, sidebar generation, and Pagefind at build time; **wins** on full Tailwind/Motion/MDX freedom and 1:1 component reuse with a future Tauri + React desktop app while still outputting pure static HTML. | **Chosen** |

---

## 5. Part 1 — Design Identity & Token System

### 5.1 Brand Thesis & Wordmark (`W1 · Wordmark + Copper 8`)
- **Thesis:** *"No center / self-sufficient peers"* — *autarkeia* (self-sufficiency) and `autark8s`'s #1 architectural differentiator (no management cluster in the middle). The thesis lives in the language, the tagline and the site; the mark no longer tries to draw it.
- **Primary identity:** lowercase `autark8s` set in `Space Grotesk` Bold (wght 700) at `-0.03em` tracking, outlined to paths so nothing depends on the font loading. The `8` is Forged Copper and every other letter is neutral. Nothing sits beside the name: there is no separate symbol.
- **The 8:** the small-size cut, not a second mark — one letter of the wordmark, the one that already carries the colour and the k8s meaning.
- **Variants required at asset export:**
  1. **Wordmark:** dark (`#F4F4F5` ink, `8` in `#E07A38`) and light (`#18181B` ink, `8` in `#C2410C`), plus a monochrome `currentColor` path for print, CLI headers and badges.
  2. **Favicon:** the `8` alone on an obsidian tile `#181C24` with the copper glyph, drawn in a 64-unit box with a 12% inset so it survives being scaled to `16px`; light twin on paper. The tile is what makes it recognisable in a row of tabs, so it is not optional.
  3. **App tile:** 512-unit rounded obsidian tile carrying the full wordmark, for launchers and social cards at `128px` and above. At `64px` and below the wordmark is a smudge, so the same slot uses the `8` on the same tile.
  4. **Pronunciation badge:** optional monospace `/aw-TAR-kess/`, never inside the lockup.
- **Sizes:** the wordmark at `48px` tall and above; the `8` at `47px` and below and for every icon slot (tab, dock, launcher, social avatar). Never the wordmark and the `8` in one lockup.
- **Optical corrections:** the digit is kerned into the word (`-36` font units after the `k`, `-15` before the `s`) so it does not float; the favicon glyph keeps a 12% inset.
- **Rejected: `R1 · Circular Peer Arcs`.** Three arcs around an empty centre read as Ubuntu's Circle of Friends, and at `24px` and below any three-arc ring is a loading spinner — the silhouette, not the gap tuning, causes both. Also tried and rejected: faceted hex ring (the default hexagon of every infra project since Helm), struts (a play button below `32px`), bastion `A` and keep (assemblies that read as a mess), empty core (collapses to a dotted circle). The comparison pages were throwaway; the built assets live in `autark8s.org/brand/`.

### 5.2 Color Tokens (`P1 · Obsidian + Forged Copper`)
Chrome remains strictly monochrome so data, cluster boundaries, and live health signals carry unambiguous meaning.

**Dark Mode (Default for Marketing Pages, Hero, Desktop App):**
- `--bg-canvas`: `#090B0E` (Obsidian base)
- `--bg-surface`: `#11141A` (Primary cards & panels)
- `--bg-elevated`: `#161B24` (Popovers, active panels, hover states)
- `--bg-code`: `#0D1016`
- `--border-subtle`: `#22262E`
- `--border-strong`: `#303642`
- `--text-primary`: `#F4F4F5`
- `--text-secondary`: `#A1A1AA`
- `--text-muted`: `#82828C` (was `#71717A`, which measured 4.08:1 and failed AA; this is 5.18:1 on canvas, 4.85:1 on surface)
- `--accent-primary`: `#E07A38` (Forged Copper — primary CTAs, brand highlights, active nav)
- `--accent-primary-hover`: `#EC8B4D`
- `--accent-surface`: `rgba(224, 122, 56, 0.14)`
- `--accent-border`: `#4D2D18`

**Light Mode (Default for `/docs/*`, `/quickstart`, `/philosophy` long-form reading, toggleable to dark):**
- `--bg-canvas`: `#FAF9F6` (Warm drafting paper)
- `--bg-surface`: `#FFFFFF`
- `--bg-elevated`: `#F4F2EC`
- `--bg-code`: `#F1EFEA`
- `--border-subtle`: `#E4E2DA`
- `--border-strong`: `#CFCBC0`
- `--text-primary`: `#18181B`
- `--text-secondary`: `#52525B`
- `--text-muted`: `#6B6B74` (was `#71717A`; 5.0:1 on paper)
- `--accent-primary`: `#C2410C` (Deep Terracotta Copper — AA+ contrast on paper)
- `--accent-primary-hover`: `#9A3412`
- `--accent-surface`: `rgba(194, 65, 12, 0.10)`
- `--accent-border`: `#FDBA74`

**Semantic Status Tokens (Reserved strictly for live state, checks, and alerts — never decorative):**
- `--status-ok`: `#10B981` (dark) / `#15803D` (light) — passing checks, reconciled Flux/Talos state
- `--status-warn`: `#F59E0B` (dark) / `#B45309` (light) — degraded, pending, or unverified tier
- `--status-error`: `#EF4444` (dark) / `#B91C1C` (light) — failing check, unreachable host

**Topology & Diagram Cluster Tokens (Isolated to diagrams, cluster badges, and telemetry):**
- Cluster A (`observability` / central): Steel Cyan (`#38BDF8` dark / `#0969DA` light)
- Cluster B (`ci` / ephemeral): Copper Amber (`#E07A38` dark / `#9A6700` light)
- Cluster C (`apps` / workload): Sage Emerald (`#34D399` dark / `#1A7F37` light)
- Host Substrate: Neutral Slate (`#94A3B8` dark / `#59636E` light)

### 5.3 Typography (100% Self-Hosted SIL OFL)
*(Call made: selected exact SIL OFL font trio; user confirmed open self-hosted fonts.)*
- **Display / Headings:** `Space Grotesk` (600, 700), tight tracking (`-0.03em` hero, `-0.02em` h2/h3).
- **UI & Long-form Body:** `Inter` (400, 500, 600), comfortable measure (`65ch`–`72ch` in docs), `1.6`–`1.65` line-height in docs.
- **Code, CLI, Rules & Telemetry:** `JetBrains Mono` (400, 500, 600), `font-variant-numeric: tabular-nums` enforced on all host CPU/RAM/disk capacity numbers, check counts, and comparison metrics.
- **Bundling:** Local `WOFF2` files shipped in the build output with `font-display: swap`; zero requests to external font services.

### 5.4 Diagram Style & Shared Package Structure
- **Diagram evolution:** Upgrade `design/assets/architecture-overview.svg` and `architecture-layers.svg` from static GitHub-styled SVGs into token-driven SVG components (with static SVG exports retained in `autark8s` for `README.md` on GitHub).
- **Multi-repo package boundary:**
  - `autark8s.org` stays its own separate GitHub repository (replacing the current placeholder `CNAME` GitHub Pages setup while preserving `public/CNAME` and static Pages deployment).
  - At build time, `autark8s.org` pulls `docs/`, `design/`, `design/assets/`, `CHANGELOG.md`, and `SECURITY.md` from the `autark8s` repository (pinned tag/ref or checkout in CI) as the single source of truth.
  - **Shared Design System *(call made)*:** Keep `design-tokens/` (canonical JSON tokens + CSS custom properties + Tailwind preset) and shared React/Tailwind UI primitives (`Wordmark`, `TopologyDiagram`, `LayerStackDiagram`, `StatusPill`, `HostCard`, `CodeBlock`, `RuleCallout`) in a shared package/directory (e.g., `packages/design-system` in `autark8s` or a small dedicated package consumed by both `autark8s.org` and the future desktop app) so tokens and core visual components stay identical across the website and desktop GUI.

---

## 6. Part 2 — Website Specification (`autark8s.org`)

### 6.1 Information Architecture & Navigation
**Top Navigation (sticky, minimal monochrome):**
- Left: `autark8s` wordmark with the copper `8` (`/`), no separate symbol
- Center links: `Quickstart` (`/quickstart`) · `Docs` (`/docs`) · `Compare` (`/compare`) · `Use Cases` (`/use-cases`) · `Philosophy` (`/philosophy`) · `Changelog` (`/changelog`)
- Right utilities: `Search` trigger (`⌘K` / `/` opening Pagefind modal) · Theme toggle (respects page default: dark on marketing, light paper on docs) · `GitHub` link with star/release badge (fetched at build time or plain link, zero client third-party trackers).

**Footer:**
- Routes above + `/security` (`SECURITY.md` & CVE posture), pronunciation cue (`aw-TAR-kess`), MPL-2.0 licence notice, and explicit third-party logo attribution link (`design/assets/README.md`).

### 6.2 Landing Page (`/`, Flow A — Topology & Proof First)
Six vertical bands with restrained `motion` transitions (prefers-reduced-motion respected):

1. **Band 1 — Hero ("No management cluster"):**
   - Eyebrow badge: `MPL-2.0 · Bare-Metal Multi-Cluster Kubernetes`
   - Headline: **"Several production clusters on as many servers as you want."**
   - Subheadline: *"Plain Linux hosts underneath. Independent Talos clusters spanning across them. Every layer from LUKS to Grafana in one Git repo you own — with zero management cluster in the middle."*
   - Primary CTA: `Try Local Sandbox` → `/quickstart#sandbox`
   - Secondary CTA: `SSH Quickstart` → `/quickstart#ssh` + copyable CLI snippet (`$ autark8s init` / `$ autark8s sandbox up`).

2. **Band 2 — Interactive Architecture Diagram (Signature Visual):**
   - View toggle: **Hosts × Peer Clusters** *(default)* vs **Four-Layer Stack**.
   - *Hosts × Peer Clusters view:* Interactive rendering of `host-1`, `host-2`, `host-3` (libvirt/KVM) carrying VMs of `observability` (Cyan), `ci` (Amber), and `example-forgejo` (Emerald). Hovering/clicking a cluster highlights its VMs across hosts and shows: *"Losing `ci` leaves `observability` and workloads untouched."* Hovering/clicking a host shows its CPU pinning, local virtio storage, and failure boundary.
   - *Four-Layer Stack view:* Interactive stack of `Host (Ansible)` → `Node (OpenTofu + Talos)` → `Platform (Flux + Cilium/Envoy/TopoLVM/CNPG)` → `Apps (LGTM / CI / Workloads)`.

3. **Band 3 — CLI + Desktop App (Repo-Driven Tooling):**
   - Two-column showcase proving that lowering cognitive load does **not** take away Git ownership:
     - **Left (`autark8s` CLI):** Terminal preview showing `autark8s init` (selecting layers & cluster templates), `autark8s check`, and `autark8s upgrade` driving the repo scripts cleanly.
     - **Right (Desktop GUI App):** Interactive-style preview frame (matching P1 dark chrome) displaying live topology, cluster health pills (`● 27/27 ok`), click-to-SSH virtual terminal hook, and SOPS secret management — explicitly framed as *a window over your Git repo, never a separate state database*.

4. **Band 4 — Built-in Rigor Proof Strip:**
   - 4 tabular-numeral stat cards linking directly into `/docs/design`:
     - `26` Architecture & Design Docs (Rules, Choices, Samples)
     - `27` Static & Schema Checks (`scripts/check`)
     - `~700` Script & Platform Tests
     - `0` Paid Tiers or Management Planes (`MPL-2.0`)

5. **Band 5 — Honest Fit ("Built for / Better served elsewhere"):**
   - Two-column comparison summary directly from `positioning.md`:
     - **Built for you if:** you want production clusters on servers you control, multi-cluster isolation without a management cluster, day-one central observability, and full ownership of every layer.
     - **Better served elsewhere if:** you want one cluster on Hetzner Cloud in 3 minutes (`hetzner-k3s`, `kube-hetzner`), someone else to run it (`Syself Autopilot`), a single home cluster (`onedr0p/cluster-template`), a VMware-style UI appliance (`Harvester`), or hundreds of managed clusters (`Cluster API`, `Gardener`, `Rancher`).
   - CTA: `Compare all 16 tools →` (`/compare`).

6. **Band 6 — Use Cases & Ecosystem Strip:**
   - 3–4 compact use-case cards linking to `/use-cases`.
   - Monochrome/muted ecosystem bar naming underlying technologies (`AlmaLinux`, `libvirt`, `Talos`, `OpenTofu`, `Flux`, `Cilium`, `Envoy`, `Grafana LGTM`) with required trademark disclaimer link.

### 6.3 Page Specifications

- **`/quickstart` — Two-Track Onboarding:**
  - **Track 1: Local VM Sandbox** — try the full multi-cluster + central observability topology locally on one workstation with stand-in services in minutes before renting hardware.
  - **Track 2: Real Servers (`autark8s init`)** — follows the **Two-Road Rule**:
    - Default tab: **Plain SSH Road** (works on any server with SSH access and an OS).
    - Secondary tab: **Provider Helper Road** (e.g., Hetzner Robot API / rescue system / auction helper), annotated with Provider Tiers (`First class`, `Verified`, `Should work`).
  - Ends with: running `scripts/check` / `autark8s check`, inspecting topology in the Desktop App, and next steps into Runbooks.

- **`/docs/*` — Single-Source Technical Documentation (Light Paper Default):**
  - Build pipeline ingests `docs/` and `design/` directly from the repo root (rewriting relative `.md` links to `/docs/...` routes and copying referenced SVGs/assets at build time).
  - Top-level sidebar groups:
    1. **Overview & Concepts** (`README`, `getting-started`, Hosts vs Nodes vs Clusters, 4 Layers)
    2. **Design & Enforced Rules** (`design/` — 26 pages, rendering custom callout badges for **Rule** + enforcing check name, **Choice**, and **Sample** per `design/README.md`)
    3. **Runbooks** (`docs/runbooks/`)
    4. **Procedures** (`docs/procedures/`)
    5. **Troubleshooting** (`docs/troubleshooting/`)
    6. **Providers & CLI / Desktop Reference** (Provider Tiers matrix + CLI commands + Desktop App capabilities)
  - Includes build-time `Shiki` highlighting (copper/obsidian theme in dark, clean carbon/paper in light), copy buttons, on-page heading TOC, and `Pagefind` static search (`⌘K`).

- **`/compare` — Honest 16-Tool Matrix:**
  - Presents the 5 categories (`Cluster installers`, `Fleet managers`, `Appliance platforms`, `Templates`, `Managed services`).
  - Interactive filterable comparison matrix (filter by category or capability: *Manages host below k8s*, *Multi-cluster on shared servers*, *Owned in Git*, *Ships platform + observability*, *Update path*, *Smallest way to try*, *Licence/cost*) built directly from `comparison.md`.
  - Dedicated **"Who is better served elsewhere"** decision guide (`If you want X → look at Y`).
  - **Honest Cost & Cognitive Load note:** Transparently addresses operational engineering hours vs managed fees (e.g., Syself Autopilot's pricing benchmark) and how the CLI, sandbox, and desktop app reduce day-one/day-two friction without hiding the underlying stack.

- **`/use-cases`:**
  - Structured around concrete deployment shapes:
    1. **Multi-Cluster Bare-Metal Production** (the shipped 3-cluster pattern: `observability` + `ci` + `apps` on shared dedicated servers).
    2. **Exiting Managed Cloud Spend** (dedicated CPU pinning, local NVMe virtio storage, predictable flat server bills).
    3. **Sovereign / Self-Hosted / Regulated Infrastructure** (LUKS host encryption, default-deny network policies, SOPS/age client-side encrypted state, zero external control plane).
    4. **Home Lab, University & Multi-Provider Mesh** (post-roadmap WireGuard/node mesh + mixed bare-metal/VPS data planes).

- **`/philosophy`:**
  - Long-form essay (light-paper reading mode) covering: *Autarkeia* (`/aw-TAR-kess/`), why **"no management cluster"** is non-negotiable, why Talos VMs sit on plain Linux hosts instead of bare metal alone, why one repo beats split toolchains (and how the CLI preserves ownership without the fork-trap), why every design rule names what enforces it, and why MPL-2.0 with no paid tier.

- **`/changelog` & `/security`:**
  - `/changelog`: Rendered from repo `CHANGELOG.md` with version anchors, breaking-change callouts, and `autark8s update` migration notes.
  - `/security`: Rendered from `SECURITY.md`, covering security posture (default-deny Cilium, host nftables, LUKS, SOPS/age), responsible disclosure contact, and supported release policy.

---

## 7. Calls Made During Spec (For Owner Check)

- **Exact open font trio:** Selected `Space Grotesk` + `Inter` + `JetBrains Mono` (all SIL OFL 1.1) to match the technical hardware + clean-manual tone.
- **Exact hex palette values:** Selected Obsidian (`#090B0E` / `#11141A`), Forged Copper (`#E07A38` dark / `#C2410C` light), Warm Paper (`#FAF9F6`), and Emerald (`#10B981`).
- **Separate `autark8s.org` repo + build-time docs sync:** Per owner direction, `autark8s.org` remains a separate repo (preserving `CNAME` for GitHub Pages) and fetches `docs/`, `design/`, `CHANGELOG.md`, and `SECURITY.md` from `autark8s` at build time rather than duplicating markdown across repos.
- **Shared design-system distribution:** Marked as a single shared token/UI package consumed by both `autark8s.org` and the future desktop app rather than copy-pasting tokens between repos.
- **Wordmark-first identity:** No abstract mark. The wordmark with the copper `8` is the identity, and the `8` is its small-size cut. `R1` and every abstract alternative were rejected after being rendered at real sizes (§5.1).
- **Muted text contrast:** `--text-muted` moved off `#71717A` in both themes because it measured 4.08:1 and failed AA (§5.2).

---

## 8. Left to the Builder (Implementation Planning)

- Choosing the specific Vite SSG/routing mechanism (e.g., React Router v7 pre-render mode, `vite-ssg`, or `Vike`) and MDX + `Shiki` + `Pagefind` build pipeline.
- Choosing the exact distribution mechanism for the shared `design-tokens` / `ui` primitives across `autark8s.org` and the future desktop app (e.g., Git submodule, npm/OCI package on GitHub Packages, or build-time checkout) and the CI trigger/ref-pinning workflow that rebuilds `autark8s.org` when `autark8s` docs or releases update.
- Wordmark export set: PNG/ICO favicon fallbacks at `16`/`32`/`48` and the `og-image` social card. The outlined SVGs already exist in `autark8s.org/brand/`; regenerate them with `brand/tools/build-wordmark.py` if the type or tracking changes.
- Responsive breakpoints, keyboard accessibility (`⌘K` search, diagram focus/keyboard navigation, WCAG AA contrast verification), and `prefers-reduced-motion` support.
- Link-rewriting plugin/loader mapping `docs/*.md` and `design/*.md` relative links and `design/assets/*` references cleanly to `/docs/*` routes without breaking repo-relative links on GitHub.
- GitHub Actions workflow in `autark8s.org` (`CNAME` preserved in `public/`, static build verification + GitHub Pages deploy, plus container/static artifact option for self-hosting on `autark8s`).
