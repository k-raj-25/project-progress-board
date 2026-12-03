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
The board must have a public URL first (deployed, or a tunnel; see "Run it
locally" step 5). Then open a project's settings on the board (gear icon). It
walks you through these steps with copy buttons:

1. Open [claude.ai/code/routines](https://claude.ai/code/routines) and click
   **New**. The **New scheduled task** window opens.
2. **Name:** `Build cards · <project name>`.
3. **Instructions:** paste the prompt from the board's settings window.
4. **Trigger:** click **+** on the right of the Trigger row and choose **API**.
   Remove the Schedule trigger if you can (a scheduled run has no card, so
   Claude stops). Note the `trig_…` id and click **Generate token**; the token
   is shown once. If they only appear after saving, create the task first and
   open it again.
5. **Repository:** pick the project's repo from the dropdown.
6. **Advanced settings → Connectors:** switch on **Progress Board**.
7. Click **Create**, then paste the `trig_…` id and the token into the board's
   project settings and click **Save settings**.

Tokens are stored encrypted (AES-256-GCM). The repo must be on GitHub with the
Claude GitHub App installed.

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

## Run it locally

### 1. Prerequisites
- Node.js 20 or newer (`node -v`)
- Postgres 14 or newer. The quickest way is Docker:
  ```bash
  docker run -d --name board-db -p 5432:5432 \
    -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=board postgres:16
  ```
  A free [Neon](https://neon.tech) database works too.

### 2. A GitHub OAuth app for localhost
GitHub → Settings → Developer settings → OAuth Apps → **New OAuth App**:
- Homepage URL: `http://localhost:3000`
- Authorization callback URL: `http://localhost:3000/api/auth/callback/github`

Copy the Client ID, then generate and copy a client secret.

### 3. Environment
```bash
git clone https://github.com/k-raj-25/project-progress-board
cd project-progress-board
cp .env.example .env
```
Fill in `.env`. Use `.env`, not `.env.local`, because Prisma only reads `.env`:
```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/board"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/board"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="<openssl rand -base64 32>"
GITHUB_ID="<client id>"
GITHUB_SECRET="<client secret>"
ALLOWED_GITHUB_LOGINS=""   # optional, e.g. "k-raj-25"
ENCRYPTION_KEY="<openssl rand -base64 32>"
```

### 4. Install, create the tables, start
```bash
npm install
npx prisma migrate dev     # creates the tables
npm run dev                # http://localhost:3000
```
Sign in with GitHub, then import a repo as your first project.

### 5. Connect Claude while running locally
- **Claude Code on the same machine:** open **Connect Claude** (key icon in the
  sidebar) and run the `claude mcp add …` command it shows. Claude Code can then
  list, create and move your cards.
- **Usage gauges:** follow "Usage widget" above, with `PROGRESS_BOARD_URL="http://localhost:3000"`.
- **claude.ai connectors, routines and GitHub webhooks** run in the cloud and
  can't reach `localhost`. To try them locally, expose the board with a tunnel
  such as `npx cloudflared tunnel --url http://localhost:3000` or `ngrok http 3000`.
  Then set `NEXTAUTH_URL` to the tunnel URL, add that URL's callback to your
  OAuth app, and restart `npm run dev`. The Connect Claude links then use the
  public URL.

### Useful commands
| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npx prisma studio` | Browse the database in your browser |
| `npm run build:local && npm start` | Production build without running migrations |

## Stack
Next.js 15 (App Router) · Prisma + Postgres · NextAuth (GitHub) · dnd-kit · Motion · Tailwind CSS 4.
