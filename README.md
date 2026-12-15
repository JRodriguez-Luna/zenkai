# Zenkai — Team Builder for Dragon Ball Legends

See which buffs actually reach your team.

Build a 6-unit team (3 battle, 3 support, a leader), press **Analyze**, and Zenkai shows which Z-Ability, Leader Bonus and ability buffs apply to each unit, and which ones don't reach it and why.

> Fan project, not affiliated with Bandai Namco.

## Status

In development. Plan and design: [`docs/SPEC.md`](docs/SPEC.md) and `docs/Zenkai-Requirements-Design.docx`.

## Stack

Next.js 16.5 (App Router) · TypeScript · Tailwind CSS v4 · Drizzle ORM · PostgreSQL (Neon) · Better Auth · Zod · Vercel

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run db:up                # Postgres 16 in Docker on port 5433
npm run db:migrate
npm run db:seed -- data/test-characters.json   # fictional test characters
npm run dev
```

Requires PostgreSQL 15+ (local Docker on port 5433 by default).

## Working with coding agents

Rules for agents live in [`AGENTS.md`](AGENTS.md); Claude Code reads [`CLAUDE.md`](CLAUDE.md), which imports it.
