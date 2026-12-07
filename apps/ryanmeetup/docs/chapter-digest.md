# Weekly chapter email

Every Monday at 15:00 UTC (10 AM Eastern), Vercel Cron calls
`/api/cron/chapter-digest` (set in `apps/ryanmeetup/vercel.json`). Each active
chapter's followers get one email listing the chapter's new events and any new
national events. A chapter with nothing new gets no email.

## What counts as new

An event goes out when it is:

- published in Contentful;
- marked **Ready to announce**;
- today or later;
- not yet stamped **Announced**.

After it goes out, the job stamps the event's **Announced** field, so it is
never sent twice. To send an event again, clear **Announced**. If the event had
no unpublished changes, the job republishes it with the stamp. Otherwise it
leaves the stamp in the draft, so it never publishes an editor's work in
progress, and the stamp still counts.

Events tagged `Main` are national: every active chapter's email lists them
once, in a "National events" section, even when they also name a chapter.

An event whose only chapters are inactive stays unannounced, and the run lists
it under `unrouted`. It goes out if one of its chapters becomes active while
the event is still upcoming.

Someone who follows two chapters gets two emails, and the national events
appear in both.

## Who gets it

A visitor follows chapters from the form on an active chapter's page. Each
chapter is a Kit tag named `Chapter: <city>`. The form creates the tag the
first time someone follows the chapter. A chapter with no followers is skipped,
and its events count as announced.

New addresses start inactive and join the Kit form `KIT_FORM_ID`. That form's
double opt-in email confirms them, and Kit sends nothing else until they do.
An existing subscriber keeps their status and just gains the tags. **The form
must have double opt-in turned on** (Kit: the form's settings, Incentive, "Send
incentive email"). Without it, new followers stay inactive and never receive
anything.

The email body is HTML wrapped in the Kit account's default email template,
which adds the unsubscribe link and mailing address. Keep that template a
"Classic" one. A "Starting point" template expects the content to include the
unsubscribe link itself, and Kit refuses to send without one.

## Environment

Set these for Production on the `ryanmeetup-v2` Vercel project, alongside
`CONTENTFUL_MANAGEMENT_TOKEN` and `CRON_SECRET` from the
[Partiful sync](partiful-sync.md):

- `KIT_API_KEY`: a Kit v4 API key (Kit: Settings, Developer). It can read and
  email the whole list, so mark it sensitive.
- `KIT_FORM_ID`: the numeric ID of the form new followers join (it's in the
  form's edit URL).

## Dry run

Add `?dryRun=1` to see each chapter's subject line, events and follower count
without sending or stamping anything. A dry run works without `KIT_API_KEY`;
follower counts then come back `null`.

```sh
curl -H "Authorization: Bearer $CRON_SECRET" \
  "http://localhost:3001/api/cron/chapter-digest?dryRun=1"
```

## When it breaks

Look for `chapter_digest` and `chapter_digest_failed` in the Vercel logs, and
`follow_chapters_failed` for signups. If one chapter's broadcast fails, the
others still go out. That chapter's events stay unannounced, so they go out
the next week, and the run returns 500 so it shows as failed in Vercel's cron
logs.
