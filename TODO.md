# GO IT Hol - Feature Status

> Weekly timesheet management for small teams

---

## User Features

| Feature                        | Status | Notes                                    |
| ------------------------------ | ------ | ---------------------------------------- |
| Submit weekly timesheet        | DONE   | 5-day total validation, work/holiday/sick types |
| View submission history        | DONE   | Read-only cards with project details     |
| Sticky project preferences     | DONE   | Remembers last-used projects             |
| Missed weeks detection         | DONE   | Alert banner for gaps                    |
| Prevent duplicate submissions  | DONE   | Client + server validation               |
| Entry types (work/holiday/sick)| DONE   | Color-coded with icons                   |
| Future week submissions        | DONE   | Configurable via admin settings          |
| Edit/delete past submissions   | DONE   | From history page with confirmation      |

---

## Admin Features

| Feature                   | Status   | Notes                                        |
| ------------------------- | -------- | -------------------------------------------- |
| Project management        | DONE     | Create, edit, soft-deactivate                |
| View all timesheets       | DONE     | Paginated list view                          |
| Missing timesheets report | DONE     | With email reminder links                    |
| CSV export                | DONE     | Date/project filters                         |
| User management           | DONE     | Promote/demote admins                        |
| Dashboard stats           | DONE     | Top projects, totals                         |
| Project totals report     | DONE     | With unique users and date filtering         |
| User-by-project matrix    | DONE     | Full matrix with row/column totals           |
| Admin navigation          | DONE     | Tab bar on all admin pages                   |
| Slack reminders           | TODO     | Phase 2                                      |
| Clerk webhook sync        | TODO     | Admin changes don't sync to Clerk metadata   |

---

## Infrastructure

| Component            | Status | Notes                                   |
| -------------------- | ------ | --------------------------------------- |
| SQLite database      | DONE   | bun:sqlite with constraints             |
| Clerk authentication | DONE   | With dev bypass mode                    |
| Route loaders        | DONE   | Parallel data fetching                  |
| Dev mode             | DONE   | `VITE_DEV_AUTH_BYPASS=true`             |
| Settings system      | DONE   | Key-value store with admin UI           |

---

## Backlog

- [x] Edit/delete past submissions
- [ ] Slack integration for bulk reminders
- [ ] Clerk webhook sync for admin status

---

## Tech Stack

- **Frontend**: TanStack Router + React 19
- **Components**: shadcn/ui + Tailwind CSS
- **Auth**: Clerk
- **Database**: SQLite (bun:sqlite)
- **Runtime**: Bun
- **Build**: Vite

---

*Last updated: 2026-01-02*
