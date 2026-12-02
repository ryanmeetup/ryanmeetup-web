---
version: "0.12.0"
slug: "v12-ry-d-verification"
author: "Ryan Le"
date: "2026-10-22"
dateLabel: "October 20–22, 2026"
title: "RY-D verification joins the workspace"
summary: "A dedicated order queue brings form matching, buyer follow-up, delegated reviews, and safer imports into one workflow."
overview:
  - Review imported RY-D orders against their form responses
  - Delegate verification to the RY-D access team
  - Review unmatched responses and decide orders in bulk
  - Schedule weekly upload reminders and recover failed refreshes
---

## New

### Review RY-D orders against the form

Upload an order CSV, review suggested form matches, and verify orders from a sortable, paginated queue. Open uploaded evidence alongside the form answers, link the right response, and follow production progress from the workspace.

### Delegate RY-D operations

The RY-D access team can manage verification, fulfillment, settings, and the
Google connection. Administrator tiers and app owners retain access, while
other members need the RY-D team grant.

If RY-D's page-access configuration is missing, access stays with app owners
until it is restored. Reviews and reminder recipients follow the same rule.

### Read every unmatched response

Both submission layouts now offer complete response details, including every upload and answer. Shared uploads appear once, people stay together across pages, and search finds names, emails, and form answers. Bulk selections follow the filtered people across pages.

### Remember the weekly RY-D upload

RY-D can email the verification team to check for fulfillment's next order file, with a configurable day and hour in the workspace time zone.

## Improved

### Reliable RY-D imports

Uploads now save their orders, counts, and history together. Overlapping uploads report only what each added, and retrying the same upload keeps its original result. Damaged CSV rows are reported before saving.

### Safer RY-D reviews

Pairing evidence and verifying an order now save together. Conflicting reviewers cannot claim the same response, stale decisions are refused, and production changes keep their audit history in the same transaction. Changing the verification form requires resolving its saved pairings first.

Ambiguous name and email questions now show a warning and keep their answers
available for review. Invalid order emails no longer fall back to a different
Google sign-in address. Settings also distinguishes the buyer verification
link from the form reviewers read, so changing one does not imply both changed.

### Keep email-less submissions separate

Form responses without a usable email stay separate in Unmatched submissions. Linking one attaches only that response, and email actions stay unavailable until there is an address to contact.

### Safer RY-D bulk actions

Large production selections save in bounded groups with visible progress and safe retries. Mixed backward moves save together. Unmatched emails confirm each sent draft independently, contact retries cannot count twice, and a person's responses link together. Actions wait while search results catch up.

Select orders to verify, request more information, or reject them together. Confirm before saving; orders already with fulfillment stay protected, and failed decisions stay selected for another try.

### Refresh without losing saved changes

Refresh picks up new form responses without leaving the queue. Confirmed reviews, pairings, settings, and removed responses stay visible if reloading fails, with a clear retry action.

### Faster evidence loading

Evidence thumbnails share brief form reads, so opening several uploads no longer reloads every form answer for each file. Google requests time out and stop when their readers cancel, while each file still requires current RY-D access.

### More reliable verification

Large order queues and fulfillment exports keep every order, and saved CSV cells survive changes to column capitalization or later files. Verification handles malformed social links and uploaded filenames with international characters, avoids combining names from different responses into a strong match, and keeps rejected orders out of reminder actions. RY-D access stays closed when its permission checks are unavailable.
