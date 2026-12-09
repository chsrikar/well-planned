# Burrow

A calm, local-first personal daily planner built with React, TypeScript, Vite, and Tailwind CSS.

Burrow shows what is happening right now, what is next, and how much breathing room is left — without dense dashboards, accounts, or backend sync.

## Setup

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start the local Vite development server
- `npm run build` — Run TypeScript typechecking (`tsc -b`) and build the production bundle
- `npm run preview` — Preview the production build locally
- `npm test` — Run unit tests with Vitest (`src/lib/time.test.ts`, `src/lib/taskParser.test.ts`)

## Key Features

- **Today**: Full-bleed time-aware rabbit nook banner, **Right now** card with expanded Focus Ring timer (`+15 min`, **Stop & save** actual minutes, browser tab title countdown, and floating **Mini window** via Document Picture-in-Picture / fallback overlay), **Looking forward to** (`♥` block highlights), **Daily check** with **Plan my day**, interactive **Your day** timeline with clickable free gaps, **Your three** top daily priorities, **Little rituals**, **This week** intentions, and rotating **Little tip**.
- **Week**: 7-day Mon–Sun time-grid with interactive free gaps, category filter pills, weekly **Time by category** bars, draggable **Tasks** sidebar, and **Plan my week** auto-scheduler.
- **Tasks**: Smart inline task parser (`30m` / `1.5h`, `#Focus` / `#Health`, `!`), category cards, fitting-tasks banner with **Schedule all**, and **Schedule this week**.
- **Search (`Ctrl+K`)**: Instant search across blocks, tasks, and weekly intentions.

## Architecture

- **`src/art/`** — Original time-aware inline SVG room & rabbit illustration (`BurrowRabbitScene.tsx`).
- **`src/lib/`** — Pure time math (`time.ts`), smart task parser (`taskParser.ts`), gap auto-scheduler (`planner.ts`), `localStorage` persistence under `burrow:v1` (`storage.ts`), seed data (`seed.ts`), chime (`chime.ts`), and copy/tips (`copy.ts`).
- **`src/store/`** — Domain types (`types.ts`) and Zustand store (`useBurrowStore.ts`).
- **`src/features/`** — `today/`, `week/`, and `tasks/` views.
- **`src/components/`** — Navigation shell (`Navbar`, `BottomTabBar`), `SearchDialog`, `FocusOverlay`, `SettingsPopover`, `CategoryChip`, and `BlockDialog`.
