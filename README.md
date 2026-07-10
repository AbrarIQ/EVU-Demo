# EVU Ventures — Team Hub

One app for the whole org: logins for every member and manager level,
meeting attendance tracking, a Trello-style kanban board, a permanent
contribution ledger, and an analytics dashboard with pie charts — all in
the same place.

## Features

- **Role-based logins** — three levels: Member, Manager (team lead), and
  C-Suite. Each sees what their role allows.
- **Kanban board** — Backlog / In Progress / Review / Done per team, with
  drag-and-drop (plus button fallback), assignees, and point weights.
- **Meetings & attendance** — team or org-wide meetings; leads mark
  Present / Late / Absent / Excused for each person.
- **Contribution ledger** — every completed card and attended meeting is
  stamped to the member's permanent record automatically; managers can also
  log manual credits (e.g. event help). Analytics read only from this ledger.
- **Analytics dashboard** — stat tiles, contribution-share pie charts (by
  member, and by team for C-suite), and per-member attendance rates.

## Roles

| Ability | Member | Manager | C-Suite |
|---|---|---|---|
| View boards, meetings, ledger, dashboard | ✓ (own team scope) | ✓ (own team scope) | ✓ (org-wide) |
| Create/move cards | own team | own team | any team |
| Create meetings | — | own team | any team + org-wide |
| Mark attendance | — | own team | any meeting |
| Log manual contributions | — | own team | anyone |

## Getting started

```bash
npm install
cp .env.example .env
npm run setup     # creates the SQLite db and seeds demo data
npm run dev
```

Then open http://localhost:3000 and sign in with a demo account
(password for all: `evu2026`):

| Role | Email |
|---|---|
| C-Suite (CEO) | ceo@evuventures.com |
| Manager (Growth) | priya@evuventures.com |
| Member (Growth) | alex@evuventures.com |

## Stack

Next.js (App Router) · TypeScript · Prisma + SQLite · Tailwind CSS ·
Recharts · JWT session cookies (jose) with bcrypt passwords.

SQLite keeps the demo zero-config; for production, switch the Prisma
datasource to Postgres (e.g. Supabase/Neon) — the schema is portable as-is.
