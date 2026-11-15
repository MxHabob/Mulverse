# People content registry

Each person gets a complete package in a separate folder:

```text
content/src/people/<slug>/
  assets/
  index.ts
  links.ts
  media.ts
  profile.ts
  projects.ts
  services.ts
  types.ts
```

After creating a package, register it in `index.ts`.

The shared team roster lives in `team.ts`. It reuses the founder profile and marks
unconfirmed entries as placeholders; replace those entries with approved details before publishing.