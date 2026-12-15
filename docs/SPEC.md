# Zenkai — Spec

Condensed from `docs/Zenkai-Requirements-Design.docx` (v0.1, Dec 4 2026). Update this file when a decision changes.

## 1. Purpose

Dragon Ball Legends players build 6-unit teams (3 battle, 3 support) with a leader, but it's hard to tell which Z-Ability, Leader Bonus and ability buffs actually reach which units. Zenkai lets a player build a team, press **Analyze**, and see the buffs each unit gets, and which ones don't reach it and why. It is also the developer's portfolio project, so it needs real users.

**Goals**

- 8 of 10 tester teams get an analysis the tester confirms matches the game.
- 25 registered users who each saved at least 1 team, within 1 month of launch.
- New characters appear within 7 days of release.
- Live on Vercel with a README, linked on the résumé.

## 2. Roles

| Role   | Who            | Main needs                                                |
| ------ | -------------- | --------------------------------------------------------- |
| Admin  | the developer  | Run the scraper, fix character data, watch AI usage       |
| Player | Signed-in user | Build and analyze teams, save builds, enemy team, profile |
| Guest  | No account     | Browse characters, try the builder, 1 free Analyze        |

## 3. Scope

**v1**

- Character database scraped from legends.dbz.space into our own Postgres
- Browse/search/filter characters (name, tag, element, rarity, episode)
- Team builder: 3 battle (ordered) + 3 support slots, a leader, a Z-Ability level (I–IV) per unit
- Analyze: AI explains which buffs apply to each unit, with a "may be inaccurate" note
- Optional enemy team
- Sign up / sign in (Better Auth), profile with saved teams
- Save, edit, delete teams; delete account

**Out of scope (later)**: team recommendations from a player's collection, equipment auto-assignment, paid tier, public sharing/social, native mobile app, live calls to the source site.

**Constraints**: one part-time developer; hosting + AI under $15/month; fan project, not affiliated with Bandai Namco.

## 4. Functional requirements

| ID    | Story                                                | Done when                                                                                                                                                            | Priority |
| ----- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-1  | Guest browses and searches characters                | Search by name as you type; tag/element/rarity filters combine; detail page with Z-Ability, abilities, tags                                                          | Must     |
| FR-2  | Guest signs up / signs in                            | Email + password; session survives refresh; clear error on wrong password                                                                                            | Must     |
| FR-3  | Guest or player builds a team of 6 with a leader     | 3 battle slots (in order) + 3 support; no duplicates; exactly one leader; Z level per unit, default IV                                                               | Must     |
| FR-4  | Guest or player presses Analyze                      | Runs only on press; guests get 1 free then asked to sign up; each unit lists buffs + source; disclaimer always shown; failure shows an error                         | Must     |
| FR-5  | Instant answer for a lineup someone already analyzed | Same units, order, Z levels, leader and enemy team returns the saved result in < 1 s and doesn't count toward the limit; re-runs if character data or prompt changed | Must     |
| FR-6  | Player saves, renames, edits, deletes teams          | Shows on profile; persists; delete asks to confirm                                                                                                                   | Must     |
| FR-7  | Player views profile with saved teams                | Teams with leader + updated date; click opens builder                                                                                                                | Must     |
| FR-8  | Admin runs the scraper (weekly or on demand)         | New characters inserted, changed ones updated, no duplicates; each run logged                                                                                        | Must     |
| FR-9  | Player enters an enemy team                          | Up to 6 enemy units; analysis mentions enemy-related buffs/counters                                                                                                  | Should   |
| FR-10 | Player deletes account                               | Account, sessions, teams, requests deleted; signed out                                                                                                               | Should   |
| FR-11 | Player marks owned characters                        | Owned toggle; builder "owned only" filter                                                                                                                            | Could    |

## 5. Non-functional requirements

| ID    | Requirement                                                                                              | Verify                                            |
| ----- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| NFR-1 | Players only read/change their own teams, requests, profile; every server action checks the session user | Sign in as user B, try to load/edit user A's team |
| NFR-2 | AI keys server-only; new AI calls limited to 10/day per player, 1 per guest; cache hits free             | Search client bundle for the key; hit the limit   |
| NFR-3 | AI gets the stored ability text, never answers from memory; disclaimer on every result                   | Check prompt logs for 5 analyses                  |
| NFR-4 | Search and cached results < 1 s; new Analyze < 15 s with loading state                                   | Phone over 4G                                     |
| NFR-5 | Works at 375 px wide                                                                                     | Device mode + real phone                          |
| NFR-6 | New characters within 7 days                                                                             | Compare with the source after each banner         |
| NFR-7 | Under $15/month; max 200 new AI calls/day across all users                                               | Monthly bill                                      |

## 6. Permissions

| Action                            | Admin | Player                  | Guest  |
| --------------------------------- | ----- | ----------------------- | ------ |
| Browse / search characters        | ✓     | ✓                       | ✓      |
| Build a team (unsaved)            | ✓     | ✓                       | ✓      |
| Run Analyze                       | ✓     | 10 new/day, cached free | 1 free |
| Enter enemy team                  | ✓     | ✓                       | ✗      |
| Save / edit / delete a team       | own   | own                     | ✗      |
| View saved teams                  | own   | own                     | ✗      |
| Mark owned characters             | own   | own                     | ✗      |
| Edit profile / delete account     | own   | own                     | ✗      |
| Run scraper / edit character data | ✓     | ✗                       | ✗      |

## 7. Data model

Better Auth owns `user`, `session`, `account`, `verification` (add `role: player | admin` to `user`).

| Table                    | Key fields                                                                                                                                                                                                                                                                                               | Notes                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `character`              | id (game unit code, text: letters, digits, `-` and `_` only), slug (unique), name, rarity (`HERO` \| `EXTREME` \| `SPARKING` \| `ULTRA`), is_legends_limited (default false), element, episode, z_ability (jsonb, I–IV), abilities (jsonb), image_url, source_url, content_hash, released_at, updated_at | One DBL unit. Legends Limited is a banner, not a rarity: LL units are Sparking or Ultra |
| `tag`                    | id, kind (`tag` \| `episode` \| `element`), name                                                                                                                                                                                                                                                         | Anything a Z-Ability can target                                                         |
| `character_tag`          | character_id, tag_id (PK both)                                                                                                                                                                                                                                                                           | many-to-many                                                                            |
| `team`                   | id, user_id, name, leader_character_id, notes, created_at, updated_at                                                                                                                                                                                                                                    | A saved build                                                                           |
| `team_member`            | team_id, side (`ally` \| `enemy`), slot (1–6), position (`battle` \| `support`), character_id, z_ability_level (1–4)                                                                                                                                                                                     | PK (team_id, side, slot)                                                                |
| `analysis`               | id, input_hash (unique), model, prompt_version, result (jsonb), hit_count, created_at                                                                                                                                                                                                                    | Shared cache: one row per unique lineup                                                 |
| `analysis_request`       | id, user_id (null for guests), guest_id, analysis_id, cache_hit, created_at                                                                                                                                                                                                                              | Each Analyze press; drives daily limits                                                 |
| `scrape_run`             | id, started_at, finished_at, status (`running` \| `succeeded` \| `failed`), added_count, updated_count, skipped_count, error                                                                                                                                                                             | Scraper log                                                                             |
| `user_character` (Could) | user_id, character_id                                                                                                                                                                                                                                                                                    | Owned characters                                                                        |

## 8. Analyze

**Flow**: player presses Analyze → (guest who used the free try → ask to sign up) → validate team (6 units, no dupes, leader) → compute `input_hash` → cache hit? return it and log a free request → under the daily limit? (player 10, guest 1, global 200) → load ability text from DB → call the model → validate JSON with Zod (retry once) → save under `input_hash` → show results.

**Cache key (`input_hash`)**: SHA-256 of a JSON string with fixed key order, built from:

- leader id
- battle units **in slot order** (Starter Abilities trigger for whoever goes first), each with Z level
- support units **sorted by id**, each with Z level
- enemy units in slot order, each with Z level (a compact list: empty enemy slots are left out, so their position doesn't change the key; revisit with the battle-order open item in section 13)
- each unit's `content_hash`, paired with its id, in the same order as the unit lists above
- `PROMPT_VERSION` and the exact name of the model that answers

Only complete teams (6 different units and a leader) are hashed; anything else is rejected before hashing. Answers from the backup model are shown but not saved to the cache. Cached results, including ones with an enemy lineup, are shared across players: they're built only from public character data, while a player's saved enemy team (FR-9) stays private.

**Model**: free tier first — Gemini Flash (Google AI Studio), Groq as backup. Server only. Temperature 0, structured JSON output.

**Result format** (validate with Zod):

```json
{
  "units": [
    {
      "characterId": "dbl-123",
      "side": "ally",
      "position": "battle",
      "buffs": [
        {
          "sourceCharacterId": "dbl-456",
          "sourceType": "z_ability",
          "effect": "Base Strike Attack +37%",
          "condition": "always",
          "applies": true,
          "reason": "Has Tag: Saiyan",
          "confidence": "high"
        }
      ]
    }
  ],
  "summary": "One or two sentences about the team.",
  "warnings": ["Anything the model could not decide from the text."]
}
```

- `side`: `ally | enemy` · `position`: `battle | support` · `confidence`: `high | low`
- `sourceType`: `z_ability | main_ability | unique_ability | trait | special_skill`
- Every `characterId` must be one that was sent, or the reply is rejected and retried once.
- `applies: false` entries are the main feature: they show what does NOT reach a unit, and why.
- Low-confidence buffs and `warnings` show with a warning style.

**Game rules to keep in mind** (from legends.dbz.space help): the leader receives every party member's Z-Ability, and every member receives the leader's Z-Ability. Z-Abilities can target a tag, an episode or an element.

## 9. Scraper

- GitHub Actions workflow: weekly (Monday) + manual "Run workflow". Not a Vercel function (time limits).
- Step 1: character list page → every character URL. Step 2: each character → id, name, rarity, element, episode, tags, Z-Ability I–IV text, ability text (main, unique, traits, special skill), image URL, source URL.
- 1 request/second, User-Agent `Zenkai/0.1 (+https://github.com/JRodriguez-Luna/zenkai)` (the repo URL is the contact), stop after 3 errors in a row.
- `content_hash` of the parsed text; update the row (and `updated_at`) only when it changed.
- Missing required fields (name, element, Z-Ability) → skip and log; never overwrite good data with empty.
- Every run writes a `scrape_run`; more than 5% skipped = failed.
- 5 saved character pages in the repo as test fixtures.
- **Source**: legends.dbz.space (decided Dec 4 2026). Never dblegends.net: its terms forbid scraping. Before writing the scraper, check its robots.txt and confirm the fields against a saved character page in `tests/fixtures/`.

## 10. Screens and routes

| Screen                 | Route                           | Who                                                        |
| ---------------------- | ------------------------------- | ---------------------------------------------------------- |
| Home                   | `/`                             | Everyone                                                   |
| Characters             | `/characters`                   | Everyone                                                   |
| Character detail       | `/characters/[slug]`            | Everyone                                                   |
| Team builder + results | `/builder`, `/builder/[teamId]` | Everyone (Save/Analyze need sign-in or the free guest try) |
| Sign up / sign in      | `/sign-up`, `/sign-in`          | Guests                                                     |
| Profile (my teams)     | `/profile`                      | Players                                                    |
| Settings               | `/settings`                     | Players                                                    |
| Admin data             | `/admin`                        | Admin                                                      |

Mobile: results open as a sheet over the builder. Web (≥ 1024 px): characters, team and analysis are three panels side by side. Hi-fi mockups: https://claude.ai/artifact/EPCRniEP67F6ad3sficgEB

## 11. Design tokens

| Token                            | Value                                                                                                                                                                                            |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Background                       | `#0B0E14` · panels `#11161F` / `#141922` · borders `#1E2430` / `#262E3C`                                                                                                                         |
| Text                             | `#E9EDF3` · secondary `#C9D1DC` · muted `#9AA4B2`                                                                                                                                                |
| Accent (primary actions, leader) | `#FF8A1F` (text on it `#1A0E00`) · soft `#2A1A0A` / `#FFB066`                                                                                                                                    |
| Applies                          | `#4EA8FF` on `#0A1C30` (check icon)                                                                                                                                                              |
| Doesn't reach / low confidence   | `#FFB066` on `#2A1A0A` (X icon)                                                                                                                                                                  |
| Elements                         | RED `#FF5A5A` · YEL `#F5C542` · PUR `#B07CFF` · GRN `#4ADE80` · BLU `#4EA8FF` · LGT `#F2F2F2` · DRK `#7A5CC8` (always with the label; dark text on each, except white on DRK for 4.5:1 contrast) |
| Type                             | Space Grotesk (headings, wordmark) · Inter (body)                                                                                                                                                |
| Radius                           | 10–16 px cards, 12 px buttons · touch targets ≥ 44 px                                                                                                                                            |

## 12. Other decisions

- Unsaved team: kept in the browser (localStorage) so it follows the player between /characters and /builder. On /builder the URL holds it for sharing and reloads: `?b=<3 unit IDs>&s=<3 unit IDs>&z=<6 digits 1–4>&lead=<slot 1–6>`, IDs joined with `.`, an empty slot is empty. Opening a shared link replaces the unsaved team, with Undo. Any of the 6 slots can be leader.
- Guest free Analyze tracked with a signed, httpOnly `guest_id` cookie (clearing cookies gets around it; accepted).
- Footer: "Fan project, not affiliated with Bandai Namco. Character data from legends.dbz.space."
- Privacy page: what's stored (email, saved teams, Analyze log) and that deleting the account removes it.
- No character art until image permission is confirmed: colored tile with initials.

## 13. Open items

- Save proof of permission from legends.dbz.space in the repo.
- Confirm in game whether battle order beyond slot 1 changes buffs.
- Pick 10 testers (Reddit / Discord).

## 14. Build order

1. **Data + browse**: schema for `character`/`tag`/`character_tag`, scraper + fixtures, `/characters` and detail page.
2. **Builder**: team state, slots, leader, Z level, validation (no saving yet).
3. **Auth + save**: Better Auth tables and pages, `team`/`team_member`, profile, ownership checks.
4. **Analyze**: `analysis`/`analysis_request`, hash, prompt, Zod schema, limits, results UI.
5. **Polish + launch**: enemy team, delete account, privacy page, Vercel + Neon, testers.
