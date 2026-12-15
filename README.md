# Ryan Meetup Platform

The Ryan Meetup apps and the packages they share, in one npm workspaces
monorepo.

## Apps

| App                                            | What it is                                   | Dev command              | Local URL             |
| ---------------------------------------------- | -------------------------------------------- | ------------------------ | --------------------- |
| [`apps/ryanmeetup`](apps/ryanmeetup/README.md) | [ryanmeetup.com](https://ryanmeetup.com)     | `npm run dev:ryanmeetup` | http://localhost:3001 |
| [`apps/ryancon`](apps/ryancon/README.md)       | [ryancon.org](https://www.ryancon.org)       | `npm run dev:ryancon`    | http://localhost:3003 |
| [`apps/store`](apps/store/README.md)           | Shopify storefront at `store.ryanmeetup.com` | `npm run dev:store`      | http://localhost:3002 |
| [`apps/tasks`](apps/tasks/README.md)           | Task management at `tasks.ryanmeetup.com`    | `npm run dev:tasks`      | http://localhost:3000 |
| [`apps/tasks-mcp`](apps/tasks-mcp/README.md)   | Read-only Claude Desktop connector for Tasks | None                     | None                  |

## Packages

| Package             | What it holds                                         |
| ------------------- | ----------------------------------------------------- |
| `packages/brand`    | Fonts, theme CSS, and brand data such as social links |
| `packages/ui`       | React components                                      |
| `packages/contact`  | Contact form and its EmailJS integration              |
| `packages/hooks`    | Client-side state and query hooks                     |
| `packages/metadata` | Next.js page metadata builder                         |
| `packages/reviews`  | Review types and rules shared by the store and Tasks  |
| `packages/sponsors` | Sponsor components                                    |
| `packages/utils`    | Framework-agnostic helpers                            |

## Local development

Use Node.js 22.13 or later on a supported release line (22, 24, or 26+).

1. Run `npm install` from the repository root.
2. Add an `.env.local` file to the app you want to run. The store and Tasks have
   an `.env.example` to copy; the main site's variables are listed in
   [its README](apps/ryanmeetup/README.md#environment-variables).
3. Start the app with its dev command from the table above.

## Checks

Run these from the repository root:

| Command                | What it does                                 |
| ---------------------- | -------------------------------------------- |
| `npm run lint`         | Lints every workspace                        |
| `npm test`             | Runs the unit tests                          |
| `npm run format:check` | Checks formatting; `npm run format` fixes it |
| `npm run build`        | Builds every app                             |

The main site, store, and Tasks also have Playwright tests. Run one app's suite
with, for example, `npm run test:e2e --workspace=@ryanmeetup/store`.

## Deployment

Each web app is its own Vercel project connected to this repository, with its
Root Directory set to the app's folder. Tasks is deployed twice, with a separate
database for each instance; read
[the multi-instance guide](apps/tasks/docs/MULTI_INSTANCE.md) before changing its
configuration.

Database migrations live in the
[ryanmeetup-backend](https://github.com/ryanmeetup/ryanmeetup-backend)
repository, including the store's. See [the database guide](https://github.com/ryanmeetup/ryanmeetup-backend/blob/main/docs/DATABASE.md).

## TypeScript versions

Type checks use TypeScript 7 through the `@typescript/native` npm alias, which
provides `tsc`. The `typescript` dependency aliases `@typescript/typescript6`
so Next.js and ESLint can still use the compiler API that TypeScript 7 does
not yet provide. Keep both aliases together when updating the toolchain.

## More documentation

- [`AGENTS.md`](AGENTS.md): code ownership, design, and contribution rules
- [Store documentation](apps/store/docs/README.md)
- [Tasks documentation](apps/tasks/docs)
- [Cross-app planning](docs/planning)
