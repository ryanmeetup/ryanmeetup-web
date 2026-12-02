---
version: "0.17.0"
slug: "v17-store-review-moderation"
author: "Ryan Le"
date: "2026-11-21"
dateLabel: "November 17–21, 2026"
title: "Store review moderation comes to Tasks"
summary: "Owners can moderate buyer reviews, photos, and official replies from the workspace, with bulk decisions and a readable queue."
overview:
  - Publish, reject, hide, restore, and reply to store reviews
  - Review buyer photos with reasons for rejected images
  - Filter by product, search reviews, and decide a page in bulk
  - Email every selected RY-D buyer from a blank draft
---

## New

### Moderate store reviews

App owners can review buyer submissions from Store Reviews in the sidebar,
below RY-D Verification, when the store integration is enabled. A red badge
counts the reviews waiting for a decision and drops as you work through them. Compare a waiting edit with its approved version,
publish or reject it, and hide or restore published reviews. Publishing saves in
one click. Rejecting asks for a reason written to the buyer, who sees it on My
reviews until they edit and resubmit. Hiding asks for a private reason that stays
with the decision history. If another person or
the buyer changes a review while it is open, the queue refreshes before another
decision. Buyer withdrawals stay withdrawn.

Write, edit, or remove an official public reply from the same queue. Preview
the exact reply before publishing; hidden reviews stay hidden when you reply.

Preview buyer photos alongside the text. Publishing a review publishes its
photos too, so reject any photo that should stay off the storefront first.
Only approved photos on the published version appear in the store; hiding,
withdrawal, replacement, and deletion revoke their public links. Rejecting a photo asks for
a reason written to the buyer. It shows under the photo in the queue, and the
buyer sees it on My reviews and beside the photo when they edit.

Rejected reviews are kept, never deleted. Find them in the Rejected queue and
publish one anyway if you change your mind. Narrow any queue to a single
product with the Product filter, or search the loaded reviews by product, reviewer, or review
text.

### A queue for everyday moderation

The queue is a table with one row per review: review text, product, photos,
reviewer, status, and actions each get a column. A waiting edit sits above the
published version it would replace, and an official reply shows under the review.
Decisions are buttons on the row; replies, hiding, history, and deletion sit in
its menu, and each photo's menu views, approves, or rejects it. Narrow screens
stack each row into one readable column.
Every saved review decision, reply, photo decision, and deletion shows a success
notification, even if the queue cannot reload afterward.
Purchase badges match the store, including a neutral “No matching order” badge
with an explanation of what the order check means.

Move between review pages and choose the number of rows with the same pagination controls used elsewhere in the workspace. Previous pages stay available, and bulk selection applies to the reviews on the displayed page.

Reviews brought over from the Etsy shop arrive already published, dated when
they were left on Etsy. They carry a Verified Etsy purchase badge instead of
No matching order, may have no title, and show Imported in their history.

### Make decisions in bulk

Select individual reviews or all loaded reviews, then publish, reject, hide,
restore, or delete them in bulk. Each action shows how many selected reviews
are eligible. Rejection and hiding still require a reason; deletion keeps its
policy confirmation and logs every review separately. A changed review is
skipped, and an unconfirmed save stops the batch with a clear result count.

### Delete spam with a recorded reason

Delete spam for good from any review's menu. The confirmation
lists the FTC's rules on removing reviews, asks for one of the allowed reasons,
and has you confirm the rating played no part. Each deletion is logged with its
reason, rating, and who deleted it, but not the review text.

### Email every selected RY-D buyer

Bulk actions now include Blank email, in every view and fulfillment stage. It
opens an empty email in your mail app with every selected buyer in Bcc,
whatever their order's status, and lists each buyer once. A large selection is
split into several emails so each one still opens. Nothing is recorded as
contacted.

## Improved

### More welcoming empty states

Empty views now have more breathing room, a context icon, and readable guidance.
Create a first item or clear a search right from the empty view where available.
Review queues make it clear when you’re caught up, and notes, contacts,
projects, categories, and dashboard cards share the same treatment.

### A compact table for notes

Notes can be read as a table with separate columns for category, author, update time, and comments. Search by title, details, or author beside a Category filter, and start a note from New note. Each row has a menu for converting, editing, archiving, and deleting; narrow screens stack each note into one readable column.
