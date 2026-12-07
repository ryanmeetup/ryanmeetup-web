# Partiful event sync

Once a day, Vercel Cron calls `/api/cron/partiful-sync` (14:17 UTC, set in
`apps/ryanmeetup/vercel.json`). The route reads the Ryan Meetup Partiful
profile (`socialProfileUrls.partiful`, the page `/join` redirects to) and
creates a Contentful **draft** `event` for each upcoming published event that
Contentful doesn't have yet. Nothing is published automatically.

## Reviewing a draft

New drafts appear in Contentful's entry list as Draft. Before publishing:

- **Chapter.** The sync guesses a chapter from an explicit
  "Ryan Meetup X Chapter" line, a chapter named in the title, the city's
  chapter in past events, or a city that shares a chapter's name. It never adds
  `Main`, so add it for national events. When nothing matches, the field is
  left empty.
- **Description.** The Contentful field holds 256 characters, so the sync
  keeps the opening prose and stops before lists.
- **City and venue.** These are empty when the Partiful listing has no
  location yet.
- **Time.** Every event is shown in its own local time, labeled with the
  venue's zone (taken from its state or province). Partiful saves the time in
  the zone of the account that created the event, often Eastern. Hosts type
  the venue's local time, so the sync keeps the clock time as typed and swaps
  in the venue's zone: "4:30" entered on an Eastern account for St. Paul shows
  as "4:30 PM CST". When the zones differ, the run warns that Partiful shows
  local guests a different start time. Fix the event's timezone on Partiful
  so the two match.

- **Ready to announce.** Turn this on once the details are final and the
  event goes into the next weekly chapter email. See
  [chapter-digest.md](chapter-digest.md).

The cover image is uploaded from Partiful and published as an asset, so it's
ready when the entry is.

## Dismissing an event

Matching uses the Partiful event ID in `href`, across every entry, including
drafts and archived ones. Partiful guest links (`/e/<id>`) and host edit links
(`/events/<id>/edit`) both count. **Archive** a draft to ignore an event;
deleting it brings it back on the next run.

## Environment

Both are set for Production on the `ryanmeetup-v2` Vercel project as
sensitive values:

- `CONTENTFUL_MANAGEMENT_TOKEN`: a Contentful personal access token. It
  carries its owner's permissions, so rotate it if that person leaves.
- `CRON_SECRET`: Vercel sends it as `Authorization: Bearer …`. Without it,
  every call is refused with 401.

Locally, `CONTENTFUL_MANAGEMENT_TOKEN` lives in `apps/ryanmeetup/.env.local`.

## Dry run

Add `?dryRun=1` to see what the sync would create without writing anything:

```sh
curl -H "Authorization: Bearer $CRON_SECRET" \
  "http://localhost:3001/api/cron/partiful-sync?dryRun=1"
```

## When it breaks

Partiful has no public API. The sync reads the JSON embedded in its profile
and event pages (`__NEXT_DATA__`). If Partiful changes that format, the run
fails with "Partiful's page format changed" instead of writing incomplete
drafts. Look for `partiful_sync_failed` in the Vercel logs. A failure on one
event is reported alongside the events that succeeded, and the run returns
500 so it shows as failed in Vercel's cron logs.
