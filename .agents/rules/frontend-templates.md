---
trigger: glob
globs: "src/templates/**, src/features/**, src/pages/**, src/components/**, src/hooks/**, src/services/**"
description: "React 18, Tailwind, mobile-first invitation template, KZ/RU i18n, and client API rules for MyShaqyru.kz."
---

# Frontend & Template Rules

## Conventions & State
- Use `kebab-case` filenames, `PascalCase` components, `camelCase` functions/variables, `use*` hooks, and `@/` path alias (`src/`).
- Styling: Tailwind CSS + `cn()` from `@/lib/utils`. Never use global `* { outline: none !important }` or disable zoom (`user-scalable=no`); preserve `:focus-visible` accessibility.
- Server state: TanStack Query (`@tanstack/react-query`) backed by `src/services/api.js`. Global invitation state: `useInvitation()` / `useConfig()`. Avoid side effects (e.g., `localStorage` writes) inside `useMemo` or render.

## Templates & Multi-Event Support
- Register all invitation templates lazily in `src/templates/registry.js`. Keep `?template=` preview overrides strictly locked to `demo` / `demo-*` UIDs.
- Reuse shared logic from `src/templates/shared/` (`useWishesRsvp`, `invitation-meta.js`, `countdown.js`, `calendar.js`, `use-section-spy.js`) instead of duplicating state or submission logic.
- Support both couple events (`wedding`, `kyz_uzatu`, `betashar`) and solo-celebrant events (`sundet_toy`, `tusau_keser`, `jubilee`) via `getCelebrantNames()` and `getEventCopy()` — never hardcode `"мен"` between names without checking `isPair`.
- Guard optional fields (`config.maps_embed`, `config.maps_url`, photos, audio) so missing values render cleanly without broken `<iframe>` or missing-image icons.
- Design mobile-first (360–430px viewports) and handle iOS Safari viewport quirks cleanly (`100dvh`/`100lvh`).

## Bilingual Copy & Client Security
- Write natural Kazakh (`kz`, default) and Russian (`ru`); avoid awkward machine translations (`дұға`, `дұа`, `Қадірлі қонақтар!` on marketing copy).
- Send host access keys via `X-Stats-Key` header in API requests rather than URL query parameters.
