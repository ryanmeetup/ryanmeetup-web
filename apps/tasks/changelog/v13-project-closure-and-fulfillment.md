---
version: "0.13.0"
slug: "v13-project-closure-and-fulfillment"
author: "Ryan Le"
date: "2026-10-23"
dateLabel: "October 23, 2026"
title: "Close projects and hand verified orders to fulfillment"
summary: "Complete and Dropped now close a project in one step, while RY-D fulfillment and buyer outreach work from selected orders."
overview:
  - Complete or drop a project without a separate Archive step
  - Generate fulfillment emails and CSVs for selected ready orders
  - Keep already-sent orders out of the next fulfillment file
  - Email selected pending buyers and record each sent group
---

## New

### Closed projects leave the current workspace

Projects marked Complete or Dropped move out of the Current view, Favorites, the sidebar, the calendar, search, and the project pickers for new tasks. Closing replaces the separate Archive step, so finishing a project is one change instead of two, and its timeline stops on the day it closed. Dropped covers the projects that end without shipping, so they no longer have to pose as Paused forever. Both remain available in a dedicated Closed view, keeping active navigation focused while preserving the project as a record.

## Improved

### Fulfillment files stay in sync

Generated files include only verified orders that have not already gone to fulfillment. Orders already sent, completed orders, and orders still being checked stay out of the next file and email draft. Fulfillment emails name the Ryan from linked form responses and identify the buyer separately for gifts. Regenerate refreshes the selected draft from the form.

Select ready orders across pages and choose Generate email & CSV to prepare exactly that selection for your email app. Emails and files are generated on demand. Mark orders Sent to fulfillment after emailing them, then Done when finished; the handoff shows the date it began.

### Sort by fulfillment progress

The Progress column sorts verified orders by handoff stage or production start date, with choices for either direction.

### Follow up with selected buyers

Single and bulk buyer emails share one draft workflow. Select all in the Pending queue and choose Email selected to nudge every buyer to verify in one Bcc draft, or Mark contacted to record outreach made elsewhere. Each order shows when its buyer was last contacted. Opening a draft records nothing; confirm each sent group separately. Large selections become smaller drafts, and retrying a confirmation cannot record it twice.
