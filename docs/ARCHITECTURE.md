# MULVERSE Monorepo Architecture & Design System Guide

## 1. Monorepo Architecture & Dependency Graph

MULVERSE uses a strict, single-direction layered dependency architecture with **zero circular dependencies**:

```text
Layer 0 (Config)      : @mulverse/tsconfig
                           │
Layer 1 (Brand Core)  : @mulverse/identity
                        (Master Brand Strategy, Invariant 277×367 Mark,
                         Primitive Tokens, Brand Tokens, Semantic Token Contract)
                           │
Layer 2 (Universes)   : @mulverse/universes
                        (Universe Registry, Theme Engine, [data-universe] CSS Isolation)
                           │
Layer 3 (UI System)   : @mulverse/ui
                        (Theme-agnostic Primitives, Composed shadcn/bits-ui Components,
                         BrandMark, UniverseProvider, UniverseBadge, Icons, Interactions)
                           │
Layer 4 (Domain/App)  : @mulverse/content, @mulverse/catalog, @mulverse/auth,
                        @mulverse/location, @mulverse/sdk, @mulverse/svelte-grid
                           │
Layer 5 (Applications): apps/web, apps/labs, apps/store, apps/commerce, apps/dashboard
```

### Dependency Rules
1. Lower layers **never** import from higher layers or applications.
2. Applications **never** duplicate shared UI components, tokens, or brand definitions.
3. `@mulverse/ui` components **must** reference semantic tokens (`--background`, `--foreground`, `--primary`, `--border`, `--radius-control`), never hardcoded hex/oklch brand colors.

---

## 2. Package Responsibilities

| Package | Responsibility |
| :--- | :--- |
| `@mulverse/identity` | Single Source of Truth for MULVERSE Master Brand, invariant `277×367` Mark (`MULVERSE_MARK`), primitive scales (`primitives.css`), brand tokens (`master.css`), and semantic role contract (`semantic.css`). |
| `@mulverse/universes` | Creative Multiverse Registry & Theme Engine (`applyUniverse`, `resolveUniverseCssVars`, `registerUniverse`), plus isolated `[data-universe="<id>"]` CSS stylesheets (`universes.css`). |
| `@mulverse/ui` | Shared Svelte 5 UI system built on `bits-ui` + `tailwind-variants` + Tailwind v4. Bridges `@mulverse/identity` and `@mulverse/universes` into accessible, theme-agnostic components plus `BrandMark`, `UniverseProvider`, and `UniverseBadge`. |
| `@mulverse/content` | (`packages/content`) Domain & editorial content (company copy, people, products, showcase universe media), consuming `@mulverse/identity` for brand constants. |
| `@mulverse/catalog` | Product catalog queries and partner brand SVG assets. |
| `@mulverse/svelte-grid` | High-performance data grid engine & Svelte component. |
| `@mulverse/auth`, `@mulverse/location`, `@mulverse/sdk`, `@mulverse/tsconfig` | Auth state, geo/currency utilities, generated OpenAPI SDK, and shared TS configs. |

---

## 3. Design Tokens Architecture
Tokens are strictly separated into 4 layers inside `@mulverse/identity` and `@mulverse/universes`:
1. **Primitive Tokens** (`primitives.css`): Raw scales (`--radius-*`, `--z-index-*`, `--duration-*`, `--ease-*`, `--text-*`, `--layout-*`).
2. **Brand Tokens** (`master.css`): Master Brand values (`--brand-primary`, `--brand-secondary`, `--brand-background`, `--brand-foreground`, `--brand-neutral`, `--brand-text`).
3. **Semantic Tokens** (`semantic.css`): UI role mappings (`--background`, `--foreground`, `--card`, `--primary`, `--muted`, `--border`, `--ring`, `--radius-control`).
4. **Universe Tokens** (`universes.css`): Scoped overrides under `[data-universe="<id>"]` (supporting independent palettes, typography, radii, and motion).

---

## 4. How to Connect an Application to a Universe

### Option A: Static / SSR Root Binding (`app.html`)
Set `data-universe` on `<html>`:
```html
<html lang="en" data-universe="master">
```
Or for a specific creative universe:
```html
<html lang="en" data-universe="cryo-void" class="dark">
```

### Option B: Scoped or Runtime Switching (`UniverseProvider` or `applyUniverse`)
```svelte
<script lang="ts">
  import { UniverseProvider, BrandMark, UniverseBadge, Button } from "@mulverse/ui";
</script>

<UniverseProvider universe="chroma-toon" class="p-8 bg-background text-foreground">
  <UniverseBadge universe="chroma-toon" />
  <BrandMark universe="chroma-toon" size="lg" />
  <Button>Enter Universe</Button>
</UniverseProvider>
```
Or globally at runtime:
```ts
import { applyUniverse } from "@mulverse/universes";
applyUniverse("solar-ember");
```

---

## 5. How to Add a New Universe
1. **Design Kit:** Copy `brand/universe-system/_template/` to `brand/universes/<slug>/` and document its 60-30-10 palette, typography, mark treatment, and rules.
2. **Code Registration:** Add the definition to `packages/universes/src/registry.ts` (or call `registerUniverse(def)` dynamically) and add its `[data-universe="<id>"]` CSS block to `packages/universes/src/styles/universes.css`.
3. **Zero UI Changes:** All `@mulverse/ui` components automatically adapt via semantic tokens.

---

## 6. Development & Build Commands
```bash
bun run typecheck   # Typecheck all packages & apps via Turborepo
bun run build       # Build all packages & apps
bun run lint        # Run Biome linting across monorepo
bun run test        # Run package & app test suites
```
