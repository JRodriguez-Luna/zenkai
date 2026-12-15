# Zenkai — guide for coding agents

Zenkai is a team builder for Dragon Ball Legends: players build a 6-unit team and press **Analyze** to see which buffs actually reach each unit. Personal portfolio project, one developer.

**Source of truth:** [`docs/SPEC.md`](docs/SPEC.md) (requirements, data model, AI format, decisions). The full design doc with diagrams and mockups is `docs/Zenkai-Requirements-Design.docx`. If code and SPEC disagree, ask; if a decision changes, update SPEC.md in the same change.

## Stack (as installed)

- Next.js 16.5 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Prettier (+ tailwind plugin)
- Drizzle ORM 1.0 (rc) + drizzle-kit · `pg` (node-postgres)
- PostgreSQL 15+: local Docker on port 5433 in development, Neon in production
- Better Auth (email + password, Drizzle adapter) · Zod 4 · tsx for scripts
- Package manager: **npm**. Hosting: Vercel.

Next.js 16 differs from older versions. Before writing Next.js code, check the docs in `node_modules/next/dist/docs/` rather than relying on memory.

## Commands

```bash
npm run dev            # dev server
npm run build          # production build
npm run lint           # eslint
npm run typecheck      # next typegen + tsc --noEmit
npm test               # vitest run
npm run format         # prettier --write .
npm run format:check
npm run db:up          # start local Postgres (Docker, port 5433)
npm run db:down        # stop it (data is kept in a volume)
npm run db:generate    # SQL migration from src/db/schema.ts
npm run db:migrate     # apply migrations
npm run db:studio      # browse the database
npm run db:seed        # load data/seed-characters.json (safe to rerun; or pass -- <file>)
npx tsx scripts/<file>.ts   # run a script
```

Tests are Vitest. Put a test next to the code it covers as `*.test.ts`.

## Layout

```
src/app/            routes (App Router)
src/db/schema.ts    Drizzle schema (all tables)
src/db/index.ts     db client (server-only)
src/lib/            server logic (auth, analysis, hashing)
scripts/            scraper, seed and one-off scripts
data/               seed-characters.json and test-characters.json (fictional, for Analyze)
drizzle/            generated migrations (do not hand-edit applied ones)
docs/               SPEC.md and the design doc
```

## Rules

**Security and data**

- Database, auth and AI code are server-only (`import "server-only"`). Never call the AI provider from the client.
- Every server action or route that reads or changes a team, analysis request or profile checks that the session user owns it.
- Validate all input with Zod at the server boundary.
- Never read, print or commit `.env.local` or secrets. New env vars go in `.env.example` with a placeholder.

**Database**

- Change `src/db/schema.ts` → `npm run db:generate` → review the SQL → `npm run db:migrate`.
- Never edit a migration that has been applied. Ask before dropping a table or column.
- The `users` table in `schema.ts` is a tutorial placeholder: replace it with the Better Auth tables and the tables in SPEC.md.

**Analyze** (SPEC section 8)

- The rules engine decides every buff. The AI only explains its results and must return the JSON in SPEC.md, validated with Zod.
- The rules engine stays pure: no database, network or AI.
- Explanations are cached by `input_hash`. Changing the rules means bumping `RULES_VERSION`; changing the prompt means bumping `PROMPT_VERSION`.
- Cached results never count toward the daily limit.

**Character data and scraper** (SPEC section 9)

- On hold: don't build or run a scraper until SPEC.md names an approved source. Never use dblegends.net.
- `data/test-characters.json` is fictional and never goes to production.
- 1 request per second, identifying User-Agent, stop after 3 errors in a row.
- Never overwrite good data with empty data; update a row only when its `content_hash` changes.
- Parsing is tested against saved HTML fixtures, not the live site.

**UI**

- Mobile first; the web layouts are in the design doc (section 9.1).
- Use the design tokens in `src/app/globals.css` (SPEC.md section 11) through their Tailwind classes, such as `bg-panel` and `text-fg-muted`, not raw hex values. Real `<button>`/`<a>`/`<label>`, 44px touch targets, 4.5:1 text contrast.
- No character art images until the image question in SPEC.md is settled: use the colored initials tile.

**Working style**

- One feature or issue per branch. Small, focused commits ([Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`).
- Before calling work done, run `npm run lint`, `npm run typecheck` and `npm test`, and fix what fails. CI (`.github/workflows/ci.yml`) runs these plus `format:check` and `build` on every PR.
- Ask before adding a dependency. No unrelated refactors.
- Commit trailers name the agent that wrote the change. Add only the trailer for the
  agent that wrote it:
  - Claude: `Co-authored-by: Claude <noreply@anthropic.com>`
  - DeepSeek via OpenCode: `Co-authored-by: DeepSeek V4.1 Flash (via OpenCode) <noreply@deepseek.com>`
  - Any other AI agent: add `Co-authored-by: <model name> (via <tool>) <noreply@...>`
    using the agent's own model and tool name. Never guess a name you don't know.
  - Work the developer wrote himself gets no trailer.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
