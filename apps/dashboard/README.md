# Mulverse dashboard

The dashboard follows the SvelteKit structure used by the `web` and `labs` apps:

- Each screen lives in its own `src/routes` folder and uses SvelteKit file-based routing.
- The root page lists applications; choosing an application opens `/applications/[applicationId]`.
- Application management and application customers are grouped separately from platform administration.
- Platform departments, employees, users, audit history, and settings have dedicated routes.
- English and Arabic are supported. The language switch persists the selection and enables RTL layout for Arabic.
- Shared Svelte components live under `src/lib/components`, with kebab-case filenames and `#lib` imports.
- Shared `@mulverse/ui` components, design tokens, and interaction feedback are used throughout.

Run `bun run dev` from this directory for local development. Paraglide compiles the shared locale catalogs from `../web/messages` before development, checks, and builds. `bun run check`, `bun run lint`, and `bun run build` validate the app.
