<p><img src="docs/brand/pb-horizontal-on-light.svg#gh-light-mode-only" alt="Progress Board" height="56"><img src="docs/brand/pb-horizontal-on-dark.svg#gh-dark-mode-only" alt="Progress Board" height="56"></p>

# Progress Board

A kanban-style feature pipeline where Claude does the building. Each project
has cards that move through **Backlog → Ready → Building → In review → Done**.
You drag them, and Claude moves them too. The **Build with Claude** button on a
card starts a Claude Code cloud session that implements the feature in the
project's GitHub repo and reports back to the board.

It's multi-user: anyone signs in with GitHub and gets their own board, their
own projects and usage numbers, and their own connector, usage and webhook
tokens (under **Connect Claude**, the key icon in the sidebar). Users never see
each other's data.

## How the Claude pieces fit together

| What | How |
|---|---|
| Start a build | The board calls the [Claude Code Routines API](https://platform.claude.com/docs/en/api/claude-code/routines-fire) for the project's routine, passing the card's title, description and acceptance criteria. Runs on your Claude subscription. |
| Claude reporting back | The board is an MCP server. Add it to claude.ai as a custom connector and attach it to your routines; Claude then calls `move_card` and `comment_on_card` as it works. |
| Safety net | A GitHub webhook moves a card to **In review** when a PR mentioning its key (e.g. `PPB-42`) opens, to **Done** when it merges, and back to **Ready** if it's closed unmerged. |
| Usage (5-hour and weekly) | Claude Code hands `rate_limits` to your status line. `scripts/statusline-usage.sh` forwards it to the board. Numbers are as fresh as your last Claude Code use. |
| Your projects | There's no public API for claude.ai projects, so the board keeps its own list. Import any of your GitHub repos in one click. |

The Routines API is experimental. Each routine fires at most 30 times an hour
and each account 100 times an hour. The board blocks re-firing the same card
within two minutes, since the API has no idempotency key.

## Deploy (Vercel + Neon)

1. **Database.** Create a free Postgres on [Neon](https://neon.tech). Copy the pooled connection string to `DATABASE_URL` and the direct one to `DIRECT_URL`.
2. **GitHub OAuth app.** GitHub → Settings → Developer settings → OAuth Apps → New. Homepage `https://<your-app>.vercel.app`, callback `https://<your-app>.vercel.app/api/auth/callback/github`. Copy the client id and secret.
3. **Secrets.** Generate `NEXTAUTH_SECRET` and `ENCRYPTION_KEY` with `openssl rand -base64 32`. Per-user tokens are created automatically at sign-up.
4. **Vercel.** Import this repo, add every variable from [`.env.example`](.env.example), and deploy. The build runs `prisma migrate deploy` for you.

Then sign in with GitHub. Anyone with a GitHub account can sign up; set
`ALLOWED_GITHUB_LOGINS` (comma-separated) to keep it to specific people.

## Connect Claude

Every link and token below is personal. Find yours under **Connect Claude**
(key icon at the bottom of the sidebar), with copy buttons and a Regenerate
button for each.

### 1. The Progress Board connector (once)
In claude.ai → Settings → Connectors → Add custom connector, paste your
connector link (`https://<your-app>/api/mcp/<your token>`). Keep it private:
the token is in the link. Connect Claude also shows the `claude mcp add`
command for Claude Code on your computer.

Tools: `list_projects`, `list_cards`, `get_card`, `create_card`, `update_card`,
`move_card`, `comment_on_card`, `start_build`. So you can also say "add a card
for dark mode to Shopfront and start building it" from any Claude chat.

### 2. A routine per project
Open a project's settings on the board and follow the three steps there:
create a routine at [claude.ai/code/routines](https://claude.ai/code/routines)
on the repo with the Progress Board connector attached, paste the suggested
prompt, add an **API** trigger, and paste its `trig_…` id and token back into
the board. Tokens are stored encrypted (AES-256-GCM).

The repo must be on GitHub with the Claude GitHub App installed.

### 3. Optional GitHub webhook
Repo → Settings → Webhooks → Add: your webhook URL and secret from Connect
Claude, content type `application/json`, event **Pull requests**.

### 4. Usage widget
```bash
cp scripts/statusline-usage.sh ~/.claude/statusline-usage.sh
chmod +x ~/.claude/statusline-usage.sh
# in your shell profile
export PROGRESS_BOARD_URL="https://<your-app>"
export PROGRESS_BOARD_USAGE_TOKEN="<your usage token from Connect Claude>"
```
and in `~/.claude/settings.json`:
```json
{ "statusLine": { "type": "command", "command": "~/.claude/statusline-usage.sh" } }
```
Needs `jq` and `curl`. Usage appears for Pro and Max plans after Claude Code's first response in a session.

## Local development
```bash
cp .env.example .env.local   # fill in values; a local Postgres works fine
npm install
npx prisma migrate dev
npm run dev
```

## Stack
Next.js 15 (App Router) · Prisma + Postgres · NextAuth (GitHub) · dnd-kit · Motion · Tailwind CSS 4.
