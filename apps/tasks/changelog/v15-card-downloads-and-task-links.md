---
version: "0.15.0"
slug: "v15-card-downloads-and-task-links"
author: "Ryan Le"
date: "2026-11-11"
dateLabel: "November 2–11, 2026"
title: "RY-D card downloads and richer task links"
summary: "Selected RY-D cards can be downloaded again without moving an order, while task links gain titles and previews and attachment saves become steadier."
overview:
  - Download selected cards with the column names fulfillment uses
  - Find missing card lines and correct a sent card
  - Show older finished orders only when needed
  - Add custom task-link titles and preview images
---

## New

### Download selected RY-D cards

In the Verified view, select orders in Ready to send or Sent to fulfillment,
or Select all, and choose Download cards CSV for a four-column file in
fulfillment's own wording (Order ID#, First & Last, Location, Date).
Downloading moves no stage, so the same cards can be downloaded again any time.
A card missing its name, location, or year is left out of the file and shows
a warning beside the Ryan's name saying which lines it needs. Set the Card
filter to Missing a line to list only those orders.
A card that has gone to fulfillment is locked; click the lock beside Card in its
review to correct it without moving the order out of Sent to fulfillment.

### Track production separately

Verified orders have a separate In production stage between Sent to fulfillment and Done. Mark orders in production once fulfillment confirms they are being made; the stage records its start date and can be skipped.

### Richer task links

Task links can also have a title you choose, including links added while creating a task. Links show a preview image when the destination provides one, with the usual link icon as a fallback.

## Improved

### Fill cards from a later full export

A full Chipply export now fills in cards for orders that first arrived in an order summary, unless their card was already saved.

### Finished RY-D orders step aside

Orders marked done more than 30 days ago no longer load with the queue, so it stays quick as the weeks pile up. The Done filter says how many are tucked away, and Show older brings them back.

### A clearer way back from missing pages

Missing pages now show a name-tag 404 with links back to the task board and
workspace home, plus guidance for checking shared links and access.

## Fixed

### Task attachments appear once

Adding a link or uploading a file no longer shows it twice when the live update arrives before the save finishes. Removing an attachment leaves the task's other attachments in place.

### Tooltips load reliably

Pages with tooltips no longer fail to load when their content arrives from the server.

### Search stays readable on small screens

The header search leaves more room for its placeholder when its clear and loading controls are hidden.
