# People feature

This feature is composed from small visual sections and the typed content package `@mulverse/content`.

- Presentation components receive content from the package.
- Browser effects stay inside client components and return complete cleanup functions.
- GSAP selectors are scoped to a component root where possible.
- New components use `.tsx` and explicit DOM/event types.

The existing JSX sections are migrated incrementally to avoid changing visual behavior during the refactor.