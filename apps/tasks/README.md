# Ryan Meetup Tasks

A private task-management workspace built with Next.js and Supabase. The same
code runs two separate instances, each with its own database and users; read the
[multi-instance guide](docs/MULTI_INSTANCE.md) before changing configuration.

## Local development

From the repository root:

```sh
npm install
npm run dev:tasks
```

Open http://localhost:3000. Without the Supabase variables, the app runs in demo
mode with sample data. To use a real database, copy `.env.example` to
`.env.local` and fill it in.

## Checks

Run these from `apps/tasks`:

| Command             | What it does                                          |
| ------------------- | ----------------------------------------------------- |
| `npm run typecheck` | Checks types                                          |
| `npm test`          | Runs the unit tests                                   |
| `npm run test:e2e`  | Runs the Playwright tests                             |
| `npm run test:ci`   | Runs all of the above plus the RY-D and review suites |

## Documentation

- [Database and migrations](https://github.com/ryanmeetup/ryanmeetup-backend/blob/main/docs/DATABASE.md)
- [Running multiple instances](docs/MULTI_INSTANCE.md)
- [Task emails](docs/TASK_EMAILS.md)
- [Google Calendar](docs/GOOGLE_CALENDAR.md)
- [RY-D verification](docs/RYD_VERIFICATION.md)
- [Read-only MCP access](docs/MCP.md)
- [Versioning and changelog](docs/VERSIONING.md)
- [Incidents](docs/INCIDENTS.md)
