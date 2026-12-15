@AGENTS.md

## Claude Code specifics

- **The developer is learning this stack while building it** (Drizzle, Better Auth, App Router server actions). When you write code, end with a few lines on the key decisions and anything he should understand before merging. If he says he wants to write a part himself, guide him through it instead of writing it.
- Keep replies short and direct. Show complete code blocks, not fragments.
- Use plan mode for anything that touches more than a couple of files, and get the plan approved first.
- Commits: end the message with a `Co-Authored-By: Claude <noreply@anthropic.com>` trailer. Do not add a Claude session link.
- Don't push or open PRs unless asked.
