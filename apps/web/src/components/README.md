# Web components

## Organization

- `components/ui/`: reusable primitives with no product or page knowledge.
- `components/pages/<page>/`: page-level composition and page-specific styles.
- `components/<feature>/`: reusable feature modules such as navigation, loading, and people profiles.
- `components/icons/`: icon components only.

Keep data and domain contracts outside visual components. Prefer typed props and explicit dependencies over querying the document globally. Client components own browser-only effects and must clean up listeners, timers, GSAP timelines, and subscriptions in their effect cleanup.

## Naming

Use `kebab-case` for filenames and folders, `PascalCase` for React component symbols, and `camelCase` for functions and variables. Use TypeScript for new components. Keep CSS modules beside the component that owns them.