# Ryan Meetup Monorepo Instructions

This file is the source of truth for agents working in this repository. Apply
these rules to every workspace unless a more specific `AGENTS.md` exists lower
in the directory tree.

## Goal

Keep every Ryan Meetup app recognizably part of the same product family while
keeping code small, reusable, accessible, and easy to change. Prefer one shared
implementation over parallel app-local versions, but do not force app-specific
business logic into a generic package.

## Repository Map

- `apps/ryanmeetup`: the primary Ryan Meetup site.
- `apps/ryancon`: the RyanCon site.
- `apps/tasks`: task-management app and workspace.
- `backend`: the shared RMT database, not an app. It holds the migrations,
  the scope manifest, the database tests, and the PRD catch-up tooling.
- `packages/brand`: shared fonts, brand theme CSS, and brand data such as
  Ryan Meetup's social profiles (`@ryanmeetup/brand/socials`).
- `packages/ui`: reusable visual primitives and generic compositions.
- `packages/contact`: shared contact-form behavior and integrations.
- `packages/hooks`: reusable client-side state and query hooks.
- `packages/metadata`: the shared Next.js page-metadata builder. Each app
  configures it once with its site name and origin in a local
  `buildPageMetadata`, and every page's title, canonical, Open Graph, and
  Twitter tags come from that.
- `packages/reviews`: private review-domain contracts shared by the store and
  Tasks moderation. The store server reads and writes review data in RMT
  directly; its Supabase secret, customer auth records, and credentials never
  belong in browser props.
- `packages/sponsors`: shared sponsor-domain components.
- `packages/utils`: framework-agnostic shared utilities.
- `@ryansle/shared-utils`: a private package from its own repo, shared with
  Ryan's other apps. It holds logic with no styling: dates, pagination, URL and
  search hooks, and list editing. Fix those there and release a new version,
  not in a copy here. Installing it needs the `NPM_RC` token; see its README.

The repository uses npm workspaces. Use the workspace scripts in the root
`package.json` or run scripts from the relevant app directory.

Each app's `dev` script pins its own port so two apps never race for one, and
so a Playwright run never lands on whichever app happened to claim it first:
tasks 3000 (its Supabase auth callbacks are registered there), ryanmeetup 3001,
store 3002, ryancon 3003. End-to-end servers run higher and separately —
tasks 3100, ryanmeetup 3101, store 3102 — each overridable with `PLAYWRIGHT_PORT`.

## The two Tasks instances

`apps/tasks` backs two deployments that share this repository and the `main`
branch but are otherwise completely separate — separate users, projects,
categories, and privileges:

|     | Domain                 | Vercel org          | Supabase project       |
| --- | ---------------------- | ------------------- | ---------------------- |
| RMT | `tasks.ryanmeetup.com` | `teamryan`          | `lvfaartgcpphuokoswcm` |
| PRD | `projects.ryanle.dev`  | `ryansles-projects` | `vjsnobmfsfrsnwukfaoq` |

Same Vercel account, different orgs. Different Supabase _accounts_, each with
its own storage buckets. Both receive every feature on merge, which is the
point of not forking.

How to work with them:

- **Never point one instance at the other's Supabase credentials, not even as a
  temporary diagnostic.** It fails silently — the app builds, signs in, and
  serves the other workspace's data under the wrong domain, and anything
  written lands in the wrong database. This has happened once already.
- Shared Tasks migrations must reach **both** projects. Ryan Meetup-only
  extensions listed in `backend/supabase/migration-scopes.json` reach RMT
  only. Use the scoped planner for PRD; never add fake history entries for
  excluded extensions. See "Supabase database changes" below.
- `NEXT_PUBLIC_*` values are inlined at build time, so a deployment keeps
  talking to whatever project it was built against. After changing environment
  variables, trigger a **fresh** deploy from `main` — redeploying an older one
  can reuse its previous environment snapshot.
- When a change is instance-specific, express it through `instance_settings`
  and `/admin/settings` rather than branching on the domain in code. A blank
  setting inherits the compiled default; see `lib/instance.ts`.
- Nothing in the repository names PRD's credentials. To check what a running
  instance actually resolved, read `/admin/integrations` rather than guessing
  from a local `.env.local`.

Fuller detail lives in `apps/tasks/docs/MULTI_INSTANCE.md`.

## Shared Ryan Meetup backend

Ryan's direction is to grow the existing **RMT** Supabase project
(`lvfaartgcpphuokoswcm`) into a shared backend for Ryan Meetup properties,
starting with store reviews. Add domain-owned tables and storage buckets to
that project with explicit app permissions. Keep Shopify buyer identity
separate from Tasks membership; a store buyer must not automatically become a
Tasks workspace member. PRD remains a separate personal instance.

The canonical migration history lives in `backend/supabase/migrations`, in the
`backend` workspace with its tooling. Moving that workspace to its own
repository is planned in `docs/planning/ryan-meetup-backend.md`. Do
not introduce a competing store migration history for the same database.
`backend/supabase/migration-scopes.json` declares RMT-only versions; other
migrations are shared. Store/shared-backend extensions use `store_` or `rmt_`
filenames and require an explicit `rmtOnly` entry. Keep applied SQL immutable.
PRD receives only shared Tasks migrations; existing RMT-only objects/history on
PRD, if any, stay untouched. Store credentials, integration configuration, and
customer data target RMT only. See `apps/store/docs/reference/review-database.md`.
The future cross-property Ryan Meetup account is scoped in
`docs/planning/ryan-meetup-accounts.md`.

## Before Making Changes

1. Inspect the relevant app and shared packages before adding a component,
   utility, token, dependency, or interaction.
2. Search with `rg` for an existing implementation and for similar UI in the
   other apps.
3. Check `@ryanmeetup/ui` before using a native control or building an
   app-local UI solution. When a suitable shared component exists, use it;
   use native elements directly only when the shared package has no appropriate
   component or there is a documented semantic or behavioral reason.
4. Preserve unrelated work in the worktree. Do not overwrite or reformat files
   outside the requested scope.
5. Treat the current source code and this file as more authoritative than old
   transfer guides. Update stale documentation when a change makes it wrong.

## Ownership and Package Boundaries

Choose the narrowest correct owner for new code.

### `packages/ui`

Put a component in `@ryanmeetup/ui` when it is presentation-focused,
brand-consistent, and useful in more than one app or feature. Examples include
buttons, cards, typography, fields, pills, icon controls, feedback states,
disclosures, section headers, social-link grids, logo treatments, and stat
cards.

Shared UI components must:

- accept content and behavior through props rather than importing app data;
- avoid app aliases such as `@/`;
- avoid imports from an app's `lib`, `hooks`, `actions`, or `components`;
- expose reusable prop types when consumers may need them;
- support `className` when composition reasonably requires it;
- use semantic HTML and preserve native element attributes where practical;
- include dark-mode, focus, disabled, and responsive behavior as applicable;
- be exported from `packages/ui/src/index.ts`.

Do not put CMS queries, route tables, analytics placement logic, EmailJS
configuration, or Ryan Meetup-only workflows in `packages/ui`.

### Feature packages

Use a feature package when code is shared but carries domain behavior:

- contact forms and submission behavior belong in `@ryanmeetup/contact`;
- sponsor-specific presentation and behavior belong in
  `@ryanmeetup/sponsors`;
- framework-agnostic conversion and validation helpers belong in
  `@ryanmeetup/utils`.

Feature packages may depend on `@ryanmeetup/ui`. `@ryanmeetup/ui` must not
depend on a feature package or an app.

### App-local code

Keep code app-local when it depends on that app's routes, CMS shape, page
composition, copy, analytics, or unique workflow. Page sections, Contentful
adapters, and route-specific orchestration usually remain inside the app. The
Ryan Meetup and RyanCon shells share `SiteHeader`, its mobile drawer,
`sitePaddingX`, `RyanMeetupFooter`, and `RyanMeetupFollowPanel`; each app's
`Layout` supplies its own routes, call to action, banners, and footer links.

If two apps contain near-identical local implementations, consolidate the
shared primitive or behavior first. Do not maintain copies that differ only by
small props or copy.

## Imports

- Import shared ownership directly from its package, for example
  `@ryanmeetup/ui`, `@ryanmeetup/contact`, or `@ryanmeetup/utils`.
- Use `@/` only for files owned by the current app.
- Do not create app-local barrels that re-export an entire shared package. Such
  barrels hide ownership and encourage accidental coupling.
- Avoid deep imports into another package's `src` directory. Use its public
  export surface.
- Use `import type` for type-only dependencies.
- Keep package manifests accurate. A package must declare every external
  runtime dependency it imports.
- Name a file after what it exports: components in PascalCase
  (`ProductCard.tsx`), hooks as `useThing.ts`, and other modules in
  `lib/` or `utils/` in kebab-case (`supabase-errors.ts`). macOS ignores case
  but CI does not, so match an import to the file name exactly.

## Shared Package Integration

When an app consumes a source-based workspace package:

- add the package to the app's dependencies;
- include it in `transpilePackages` when Next.js requires transpilation;
- add the package source to the app's Tailwind `@source` directives when it
  contains utility classes;
- ensure both Ryan Meetup and RyanCon receive the same change when they consume
  the package;
- verify the package does not rely on an app's global CSS beyond the shared
  brand theme.

Current shared Tailwind sources include `packages/ui/src`,
`packages/contact/src`, and `packages/sponsors/src`.

## Design Language

Use `@ryanmeetup/brand/theme.css` and existing shared components before adding
new styling conventions.

### Typography

- Use the shared `Heading`, `Text`, and `Kicker` components for their intended
  roles.
- Cooper is the display face. Use it for intentional headings, not body copy.
- Prefer clear sentence-case body copy and short uppercase metadata labels.
- Metadata commonly uses `text-xs font-semibold uppercase` with one of the
  brand letter-spacing steps: `tracking-caps-tight` (0.12em) for dense chips
  and table labels, `tracking-caps` (0.2em) for metadata, and
  `tracking-caps-wide` (0.3em, the `Kicker` default). Do not add arbitrary
  `tracking-[…em]` values, and do not use Tailwind's `tracking-wide`,
  `tracking-wider`, or `tracking-widest` on uppercase text; pick the nearest
  caps step. `tracking-wide` remains the body-copy spacing in `Text`, and
  `tracking-wider` belongs to the Cooper display treatments in `Heading`,
  `Wordmark`, and `NameTag`.
- Render a plain uppercase label with `MetaLabel` rather than repeating its
  classes: `size="xs"` (the default) for section labels, field captions, and
  `dt` terms, and `size="2xs"` for menu group headings, chips, and dense
  table labels. Pass `as` for the right element. A label inside a control,
  such as a filter button's stacked label, is part of the control and stays
  sentence case.
- Show when something happened with `Timestamp` rather than a hand-written
  `<time>` or `toLocaleString()`. Pass `label` for words such as "Updated" and
  `icon` in a metadata row. Use the formatters directly only where a string is
  required, such as a `title`, a toast, or search text. Due dates and event
  dates keep their own components.
- The type scale runs through Tailwind's steps plus the brand `text-2xs`
  (10px) for dense chips, badges, table labels, and calendar cells. Do not
  use arbitrary `text-[…px]` or `text-[…rem]` sizes for UI text, and never go
  below `text-2xs`. Exceptions: display or decorative sizes larger than
  `text-6xl`, `em` sizes that deliberately scale with adjacent display type,
  the name-tag graphic, the `xs` `Avatar`'s initials, and email previews that
  mirror an email client's styles.
- Uppercase is for labels you read, never for controls you click. Kickers,
  section labels, table column headers, and metadata may be uppercase.
  Buttons, links styled as buttons or calls to action, segmented switches,
  filter chips, toggles, menu items, and dropdowns use sentence case.
  `Button` applies no text transform, so do not add `uppercase` or a
  `tracking-caps*` step to it or to a hand-built control. A heading that also
  collapses its section, or a sortable column header, is still a label. Write
  control copy in sentence case in the source ("Get tickets", not
  "GET TICKETS") so it reads correctly to screen readers and translates
  cleanly. Decorative brand treatments such as the name-tag graphic are
  exempt.
- A `Kicker` or uppercase label above a heading must add information the
  heading lacks: a date, price, count, status, or tier. Never use one to
  restate the page or section name.
- A subtitle or dialog description must help someone decide or act. Leave it
  out when it restates the title, describes what the button does, or counts a
  list that is already visible. When removing one, check the component's other
  states for the same problem.
- Avoid adding arbitrary font families or duplicating font assets in apps.

### Color and surfaces

- Use opacity-based black/white neutrals and always consider light and dark
  themes together.
- Default borders are subtle: `border-black/10 dark:border-white/10`.
- Secondary text should remain readable, normally around
  `text-black/70 dark:text-white/70`; do not reduce contrast merely for visual
  subtlety.
- Text color opacity uses a fixed scale, the same step for black and white:
  full for primary text, `/80` for emphasized secondary text, and `/70` for
  secondary text, meaningful icons, and placeholders. Idle or decorative
  glyphs (trailing arrows, drag handles, empty stars, dashed "no owner"
  placeholders) use `/50`, the lowest step that still clears 3:1 for non-text
  UI. Placeholder artwork that stands in for a missing image uses `/15`. A
  hover state moves toward full, or dims a full-strength control to `/70`.
- Prefer shared `Card`, `Button`, `Pill`, and field variants over
  repeating long class strings.
- Reserve vivid colors for status, validation, or a deliberate campaign
  accent.

### Spacing and shape

- Prefer established gaps and spacing such as `gap-2`, `gap-4`, `gap-6`,
  `space-y-6`, and `space-y-12`.
- Cards generally use rounded corners, subtle borders, translucent surfaces,
  and restrained shadows. Use the brand elevation tokens: `shadow-drop` for a
  raised card, `shadow-drop-lg` for a page-level panel, and `shadow-overlay`
  for modals and drawers. Tailwind's `shadow-sm` and `shadow-lg` cover small
  controls. Do not add arbitrary `shadow-[…]` values except for a deliberate
  colored glow.
- Use hover lift sparingly and consistently. Interactive elements should not
  shift far enough to disturb surrounding layout.
- When two desktop columns have unequal content, balance them through alignment
  and meaningful grouping before adding filler copy.

## Responsive Behavior

Design mobile-first, then add complexity only when the available width supports
it.

Tailwind's standard breakpoints are the shared vocabulary:

- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px
- `2xl`: 1536px

Rules:

- Do not make a component dense merely because a breakpoint was reached.
- A standalone action button must span the available width on mobile and may
  return to its intrinsic width at `sm` or above. Button groups may use a
  different mobile layout when the relationship between their actions remains
  clear.
- Stagger nested responsive layouts. A two-column page and a two-column form
  should not both activate at the same breakpoint if that squeezes fields.
- Contact-style major page columns remain stacked below `xl`; dense form grids
  should wait until `2xl` when their card is inside another column.
- Compact, scannable controls such as icon grids may remain compact at every
  breakpoint when verbose lists add no value.
- Prevent label wrapping and clipped input values at intermediate desktop
  widths, not only mobile widths.
- Test at the boundary widths, especially 1024, 1280, and 1536 pixels.

## Images

- Use `next/image` for optimized app imagery unless there is a concrete reason
  not to.
- Every image needs meaningful `alt` text; decorative imagery should use an
  empty alt value.
- A `fill` image must have a positioned containing block, normally `relative`,
  with an explicit height or aspect ratio.
- Use Tailwind's built-in aspect syntax such as `aspect-[2/1]` or
  `aspect-[3/4]`.
- Do not use legacy `aspect-w-*` or `aspect-h-*` classes. The old aspect-ratio
  plugin is not part of the current Tailwind setup.
- Add new remote hosts to the relevant app's Next image configuration rather
  than bypassing image optimization.
- Include an appropriate `sizes` value for responsive `fill` images.

## Next.js and React

- Prefer Server Components by default. Add `"use client"` only when hooks,
  browser APIs, or interactive libraries require it.
- Keep user-facing query parameters human readable and shareable. Prefer stable
  names, slugs, or descriptive enum values over database IDs; resolve those
  values to internal IDs at the data boundary. Use an ID only when no reliable
  readable identifier exists or when the parameter is intentionally internal.
- Generate public links with readable query values from the outset; do not rely
  on a client-side normalization effect to replace an ID after navigation.
  When practical, continue accepting legacy ID values and replace them with the
  readable form so existing bookmarks remain useful. Internal API request query
  strings may use IDs when they are not browser navigation or shareable state.
- In current Next.js route pages, dynamic APIs such as `searchParams` may be
  promises. Type and `await` them before reading their properties.
- Keep data fetching and secrets server-side. Only expose intentionally public
  environment variables with the `NEXT_PUBLIC_` prefix.
- Use `next/link` for navigation and distinguish internal navigation from
  external links. External links opened in a new tab need safe `rel` values.
- Avoid index keys when a stable content identifier exists.
- Do not suppress hydration, type, or lint errors without documenting the
  concrete reason next to the suppression.

## Forms and Feedback

- Every editable form field must communicate whether it is required. Required
  fields must use the shared component's `required` prop (or native `required`
  semantics) so the visible red asterisk, ARIA state, and browser behavior
  agree. Optional fields must not display an `(optional)` suffix or any other
  optional marker. Apply this convention to create and edit forms, not search,
  filter, display-only, disabled, or action controls.
- A field with a default value is still required when the user must submit one
  of its allowed values. Keep UI required state aligned with client validation,
  API schemas, and database constraints; never mark a field optional when the
  save path rejects an empty value.

- For user-entered web URLs, accept bare domains and paths such as
  `example.com/resource`; use the shared `ensureHttpUrlScheme` or
  `normalizeHttpUrl` helpers from `@ryanmeetup/utils` so HTTPS is assumed when
  the scheme is omitted. Reuse these helpers in both the UI and API validation
  instead of adding app-local URL normalization.

- Use the shared field components so labels, required markers, focus rings,
  placeholders, errors, and theme behavior remain consistent.
- Every single-choice control must be `DropdownSelect`. A native `<select>`
  cannot be styled consistently across platforms and ignores the theme, so the
  native `Select` primitive was removed from `packages/ui`; do not reintroduce
  one, in an app or in the package. Use `variant="field"` for a labelled form
  field and `variant="compact"` for a toolbar or filter control. Reach for
  `MultiSelect` when more than one value may be chosen.
- Use the shared `Checkbox` for an on/off choice in a form or list and
  `Switch` for a setting that takes effect immediately. A view or layout
  switch between a few options that apply at once is `SegmentedControl`
  (`track` or `bare` in app toolbars, `pill` on the public sites). Do not style a native
  checkbox by hand; a visually hidden one is fine only behind a custom chip or
  box that draws its own state.
- Exception: star-review ratings use the shared `StarRating` control. Match its
  step to the review: the store's own reviews use half stars (0.5 to 5), and
  fractional averages remain supported. Keep other single-choice controls on
  `DropdownSelect`.
- All search inputs must use the shared debounced search behavior established by
  the task board. Update the input value immediately, debounce filtering and URL
  state, show a loading spinner in the input while the query is pending, and
  expose the same pending state over the main results area with `aria-busy`, a
  visible loading status, and temporarily disabled/dimmed stale results.
- Match a field's height to where it sits. Page-level fields and toolbars use
  the shared 32px on phones and 40px from `sm`. A search box inside a menu or
  popover stays 32px at every width: pass `compact` to `SearchInput`, and keep
  the built-in search in `DropdownSelect` and `MultiSelect` at `h-8`. When
  changing a shared field height, check open menus as well as pages.
- Every search placeholder, including the search box inside a `DropdownSelect`
  or `MultiSelect` menu, follows the template "Search by x, y, or z..." and
  names only fields the search actually matches, ending in three dots. One
  field is fine ("Search by tag name..."). Keep the list honest: when the
  haystack changes, update the placeholder.
- Labels must remain visible; placeholders supplement labels and do not replace
  them.
- Write placeholders and helper copy in the Ryan voice when appropriate, but
  keep the requested action clear.
- Disable submission only for a clear reason and expose loading, success, and
  error states accessibly.
- Do not allow long placeholder or entered values to be visibly clipped because
  a responsive grid activated too early.

## Accessibility

- All interactive elements must be keyboard reachable and have visible focus
  treatment.
- Icon-only buttons and links require an accessible name.
- Use real buttons for actions and links for navigation.
- Preserve Headless UI semantics when wrapping dialogs, disclosures, popovers,
  and transitions.
- Honor disabled states with both behavior and appropriate ARIA where needed.
- Do not communicate status or selection by color alone.
- Respect reduced-motion preferences for any substantial animation.

## Copy and Content

- Keep copy concise, warm, and lightly playful. Ryan jokes should support the
  message rather than obscure it.
- Prefer specific guidance over generic filler. For example, name relevant
  contact topics rather than saying only "How can we help?"
- Do not invent event facts, sponsor claims, statistics, or organizational
  policies.
- Keep shared components free of app-specific copy unless the component itself
  is intentionally Ryan-branded and the copy is stable across consumers.

## Validation

Validate in proportion to the change, from the affected workspace.

## Commits and Changelog

- Break completed work into several small, reviewable commits instead of one
  catch-all commit. Group files that implement the same behavior or concern,
  and keep unrelated features, fixes, refactors, tests, and documentation in
  separate commits.
- Use Conventional Commits for every commit message, including an appropriate
  scope when it clarifies ownership, for example `feat(tasks): add activity
filters` or `fix(ui): keep breadcrumb labels readable`.
- Keep each commit internally coherent: include directly related tests and
  documentation with the behavior they cover, and avoid splitting a change in
  a way that leaves an intermediate commit knowingly broken.
- When user-visible Tasks behavior changes, review the current release entry in
  `apps/tasks/lib/changelog.ts` and update it when the change is meaningful to
  users. Do not add implementation-only details or duplicate existing release
  notes.

### Supabase database changes

**`backend/supabase/migrations` is the source of truth, and every schema
change is a committed migration file.** Two instances run this app —
`tasks.ryanmeetup.com` and `projects.ryanle.dev` — on separate Supabase
projects in separate accounts. A change applied to one database and not written
down cannot reach the other, and the second instance simply comes up missing
it.

Earlier guidance here said the opposite: write the SQL in a temporary file,
apply it directly to the linked project, and delete the file. That is how nine
objects behind workspace provisioning and project visibility ended up in the
Ryan Meetup database and nowhere else, which broke the second instance's
deploys. Do not apply schema changes by hand, and never delete an applied
migration file.

For a database change:

1. Write a new file in `backend/supabase/migrations` with a timestamp after
   the latest one. Declare Ryan Meetup-only versions in
   `backend/supabase/migration-scopes.json`; shared Tasks migrations remain
   the default and must not depend on excluded extension objects on PRD.
   A new `public` table needs explicit `grant` statements in
   that same file; Supabase no longer grants new tables to the Data API roles.
   See "New tables grant nothing" in `backend/docs/DATABASE.md`. When it adds,
   removes, or changes the parameters of a public function, run
   `npm run catalog` from `backend` and commit the regenerated
   `backend/contract/functions.json` with it. That catalog is the contract
   Tasks checks its `.rpc()` calls against, and backend CI fails when it is
   stale.
2. Test both migration profiles from empty in isolated local stacks with
   `node scripts/test-store-customer-auth.mjs` and its `--target prd` variant
   from `backend`. The runner selects files before `supabase db reset`;
   do not reset the existing app stack or use a loopback `--db-url` as isolation.
   Then run
   `supabase db diff --linked --schema public` to see exactly what it changes
   relative to the linked project.
3. Run the relevant unit and route tests. The Playwright suite runs against a
   stub and verifies nothing about the schema.
4. Commit the file with the code that depends on it.
5. Apply the migration to every target in its scope:
   - **RMT** (`lvfaartgcpphuokoswcm`): this machine has CLI access. Run
     `supabase db push` from `backend` yourself and verify the remote migration state.
   - **PRD** (`vjsnobmfsfrsnwukfaoq`), **shared migrations only**: Ryan does not
     have CLI access. Never hand him `supabase link`, `supabase db push`, or other CLI instructions
     for PRD. Give him the exact, complete SQL block to paste into the PRD
     Supabase dashboard's **SQL Editor**, followed by a concrete verification
     query and its expected result. Source that SQL from the committed
     migration, make it safe to re-run where practical, and state explicitly
     that it must be run against PRD rather than RMT.

Use `backend/scripts/build-catchup-sql.mjs` to generate dashboard catch-up
SQL from actual history. It defaults to PRD's shared-only profile; `--target rmt`
includes extensions. Do not move/delete an applied migration, rewrite history,
or mark an RMT-only version applied on PRD to silence migration tooling.

Code that reads a table added by a migration that may not be applied yet can
tolerate a missing relation through `isMissingRelation` in
`lib/server/supabase-errors.ts` and fall back to defaults, so the deploy and
the migration can land in either order. That tolerance is only ever for a
missing table — every other database failure must propagate.

`apps/tasks/scripts/check-database-contract.mjs` runs before a production build
and fails the deploy when the configured database is reachable but missing the
contract. Fix the database rather than reaching for
`SKIP_DATABASE_CONTRACT_CHECK=1`.

See `backend/docs/DATABASE.md` for the schema baseline and verification
detail, and `apps/tasks/docs/MULTI_INSTANCE.md` for everything outside the
database — including the rule that an instance never borrows the other's
Supabase credentials, not even as a temporary diagnostic.

Minimum expectations:

1. Run ESLint on changed TypeScript/TSX files.
2. Run `git diff --check`, and format changed files with Prettier
   (`npx prettier --write <files>`); `npm run format:check` must stay clean.
   Format only the files you touched, so a commit never sweeps in a peer's
   unrelated edits.
3. Run relevant unit or Playwright tests when behavior changes.
4. Run the affected app build for package, configuration, routing, or
   production-rendering changes.
5. Visually inspect responsive or layout changes at mobile and relevant desktop
   boundary widths when browser tooling is available.

Useful commands:

```sh
npm run build:ryanmeetup
npm run build:ryancon
npm run build
npm run lint   # every workspace
npm test       # every workspace's unit tests, including packages/ui
npm run format:check
npm run lint --workspace=@ryanmeetup/ryanmeetup
npm run lint --workspace=@ryanmeetup/ryancon
```

If a check fails for an unrelated existing issue or restricted network access,
report the exact blocker. Do not claim the check passed.

## Change Checklist

Before handing off a change, confirm:

- no existing shared component or utility was needlessly duplicated;
- ownership is correct: UI, feature package, utility package, or app;
- new shared exports, dependencies, Tailwind sources, and transpilation config
  are complete;
- light mode, dark mode, mobile, and intermediate desktop widths remain usable;
- `next/image fill` containers are positioned and sized;
- interactive controls have semantics, labels, focus, and disabled behavior;
- app-specific data and routing did not leak into `packages/ui`;
- lint, formatting/diff, tests, and builds were run as appropriate;
- unrelated user changes remain untouched.
