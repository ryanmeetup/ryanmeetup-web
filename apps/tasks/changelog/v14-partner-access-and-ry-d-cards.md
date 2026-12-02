---
version: "0.14.0"
slug: "v14-partner-access-and-ry-d-cards"
author: "Ryan Le"
date: "2026-10-30"
dateLabel: "October 27–30, 2026"
title: "Partner access and print-ready RY-D cards"
summary: "Guest tiers give partners a focused workspace, while RY-D cards, stronger match suggestions, and clearer review tools prepare orders for printing."
overview:
  - Approve every line of a RY-D card before verification
  - Invite partners into guest tiers with selected teams
  - Keep RY-D Settings with owners and workspace-wide tiers
  - Preview a teammate or a combination of tier and teams
---

## New

### RY-D cards print exactly as approved

Each RY-D order now carries its card: first name, last name, location, and
Ryan since. The card starts from Chipply's Options Detail when the export has
it. Upload orders takes Chipply's full data export as well as the order summary. An
order with more than one RY-D is named after the upload, since only its first
card can be imported. A birthday with a two-digit year offers its year for you to accept, and
one with no year waits for you to add it. Locations are written as city and
state, such as "Brooklyn, NY", whenever both can be read. Verifying approves the card as
shown and needs every line, so nothing prints with a blank.

### Guest tiers for partners

A tier can now be a guest tier, for someone outside the organization such as
a fulfillment partner. Guests reach only the pages and work granted to their
tier or team. Projects, categories, and pages open to the workspace stay
closed to them, and their sidebar shows only what they can open.

### Cancel RY-D orders that never verify

Rejected is now Cancelled. Select the orders, or open one, and Cancel orders
drafts a request asking fulfillment to cancel and refund them, plus a Bcc
notice telling each buyer their order was cancelled and refunded and why.
Marking them cancelled takes them out of follow-up for good.

## Improved

### RY-D settings have their own access

RY-D Settings is locked separately from the queue, so someone can verify
orders and download card files without changing the review form, fulfillment's
address, the upload reminder, or the Google connection. Settings opens only to
app owners and workspace-wide tiers such as R-Suite, and no team or guest tier
can be added to it.

### Tiers and teams, side by side

The Access page lists organizational tiers and teams in their own sections,
each with its own create button and a line on what it is for. Tiers list from
highest to lowest, and their cards mark guest, workspace-wide, and new-member
default tiers.

Inviting a teammate sets their app role, tier, and teams in the same step, so
a partner arrives in a guest tier with only the team they work with. A guest
with nothing shared yet is welcomed with what the workspace is and who to ask
for access, instead of landing on an empty profile. A guest whose team has a
current project, such as RY-D, gets the Dashboard, Tasks, and that project's
page, showing only the projects shared with them.

### View as shows what they see

Viewing as a tier or a teammate now shows their workspace exactly: their
navigation, their buttons, and the pages a guest is sent to instead of the
Dashboard. You can move around as they would, but nothing in the preview can
be clicked, typed into, or dragged.

To check a combination before anyone holds it, such as a guest tier with the
RY-D team, pick a tier and any teams under Preview a combination on the Access
page.

### More RY-D matches found for you

Match suggestions now catch buyers the queue used to leave unmatched. An order number or order email typed anywhere on the form points straight at that order, including for gifts. One inbox written two ways, such as a Gmail address with or without dots or a `+tag`, counts as the same email. The same email name at another provider and a one-letter surname slip alongside a near email are offered as possible, and the buyer's own email is suggested even when the surname on the form differs. Every suggestion still says why and waits for a reviewer to verify.

### Steadier reviews and image previews

Order reviews keep a steady height, with collapsible Order, Card, and Notes
sections. On desktop, order details scroll separately from the form responses,
while the review actions stay in view.
Uploaded images open in a preview above the review, so closing one returns
to the same order and any unsaved changes.
Review actions explain what they do in tooltips. When Verify is unavailable,
its tooltip names the card fields that need attention, including when using
the keyboard.

### Drop in a Chipply export

Order files that aren't UTF-8 keep accented names like Pérez intact, and
values Excel wraps as `="607227"` import as `607227`.

The order file can be dragged straight onto the upload dialog, and anything other than a CSV is turned away before it is sent. It no longer needs a Verified? column: every new order starts pending and is matched to the form responses as soon as it lands.

### Faster bulk verification

Bulk verification now shares a form read across each group of orders, so large
selections save faster. Unfinished cards and refused decisions stay selected,
and orders already with fulfillment stay protected.

### A smaller Google permission grant

RY-D's Google connection now requests read access to the form and uploaded
files without spreadsheet write access. Existing connections keep working;
disconnect and reconnect once to replace the previous grant.
