# Burrow

A calm, local-first personal daily planner built with React, TypeScript, Vite, Tailwind CSS, and optional **Supabase** cloud sync.

Burrow works out of the box locally in your browser (`burrow:v1` in `localStorage`) and seamlessly upgrades to multi-device Postgres persistence, authentication, and Realtime sync when connected to a Supabase project.

## Setup

```bash
npm install
npm run dev
```

### Connecting Supabase (Optional Cloud Backend)

1. Create a project at [supabase.com](https://supabase.com).
2. Run the schema migration [supabase/migrations/001_burrow_schema.sql](supabase/migrations/001_burrow_schema.sql) in your Supabase **SQL Editor**.
   - Creates `profiles`, `blocks`, `tasks`, `week_intentions`, `daily_priorities`, `rituals`, `ritual_logs`, and `notes`.
   - Enables Row Level Security (`auth.uid() = user_id`), auto-creates profile + starter rituals on signup, and enables Realtime replication.
3. Copy `.env.example` to `.env` and set your project credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Restart `npm run dev`, then open **Sign in** in the header or **Preferences → Supabase cloud sync**.

## Scripts

- `npm run dev` — Start the local Vite development server
- `npm run build` — Run TypeScript typechecking (`tsc -b`) and build the production bundle
- `npm run preview` — Preview the production build locally
- `npm test` — Run unit tests with Vitest

## Architecture

- **`supabase/migrations/`** — Full Postgres schema, triggers, RLS policies, and Realtime setup (`001_burrow_schema.sql`).
- **`src/lib/`** — Supabase client (`supabase.ts`), typed cloud sync repository (`supabaseSync.ts`), localStorage + BroadcastChannel cross-tab sync (`storage.ts`), time math (`time.ts`), focus math (`focusMath.ts`), task parser (`taskParser.ts`), and auto-scheduler (`planner.ts`).
- **`src/store/`** — TypeScript models (`types.ts`) and optimistic write-through Zustand store (`useBurrowStore.ts`).
- **`src/art/`** — Interactive time-aware room & rabbit/fish-bowl SVG illustration (`BurrowRabbitScene.tsx`, `roomPalette.ts`).
- **`src/features/`** — `today/`, `week/`, `tasks/`, `insights/`, and `notes/` views.
- **`src/components/`** — Navigation shell (`Navbar`, `BottomTabBar`), `AuthDialog`, `SearchDialog`, `FocusOverlay`, `MiniWindowContent`, `SettingsPopover`, and `BlockDialog`.
