# FEATURES.md

Official product description: **Student Club Events & Announcement Hub: Dashboard Aggregating Campus Organization Activities, Links and Venue Notices**

Source: `Week  1 - Scope & Requirements.md`, amended by `docs/decision-log.md`. Each feature lists its requirement and acceptance criteria exactly as agreed; do not extend them without asking.

Week 1 uses `FRxx` IDs; these implementation docs use `F-xx` IDs. See the crosswalk in D-07 of `docs/decision-log.md`.

## Access and roles

### F-01 Account access
- Officers and OSAS administrators can log in and log out. Public students need no account.
- Accept: valid credentials open authorized management screens; invalid credentials are rejected; after logout, protected actions require login.

### F-02 Roles and ownership
- OSAS manages officer accounts and organization assignments. Officers manage only their own organization's content.
- Accept: an officer cannot edit another club's record, including by opening its direct edit URL; an administrator can deactivate an officer account.

### F-03 Organization directory and links
- OSAS maintains organization names and officer assignments. Officers maintain their own club description and official links.
- Accept: students can open a published profile and its labeled links; a link must be a valid HTTP or HTTPS URL before saving.

## Content management

### F-04 Event management
- Officers create and edit events with: title, description, organization, category, start date/time, end date/time, venue, optional external link.
- Accept: valid events save; missing required fields or an end time before the start time produce clear validation errors.

### F-05 Announcement management
- Officers create and edit announcements with: title, body, organization, category, optional link, optional expiry date.
- Accept: a published announcement shows its source organization and publication date; invalid required fields prevent saving.

### F-06 Venue notices
- OSAS administrators post: venue name, notice type, affected period, details, last update date.
- Accept: a notice is visible during its configured publication period; it identifies the affected venue and dates without creating a booking.

### F-07 Content lifecycle
- Officers manage draft, published, and archived states for their content. OSAS can manage all content.
- Accept: draft and archived records are hidden from public pages and direct public links; eligible published records are visible.
- Note: how this interacts with the approval queue (F-13) is decided in D-10 in `docs/decision-log.md`.

### F-08 Cancelled and expired information
- Officers mark events cancelled; expired announcements and notices leave the current feed.
- Accept: cancelled events show a clear status on public details; an expired item no longer appears among current announcements or notices.

### F-13 Prepublication approval queue (required)
- Status: required, confirmed after Week 1. This supersedes the Week 1 note in "Proposed publishing responsibility" that deferred the queue unless OSAS required it. See D-02 in `docs/decision-log.md`.
- Content must not become public until it passes the queue.
- Workflow details are specified in D-10 in `docs/decision-log.md`: covered content, approver, pending officer view, rejection handling, and re-review of edits to published content.
- Accept: pending, rejected, draft, and archived records are not publicly visible; approved published records become visible under F-07/F-09.

## Student-facing

### F-09 Public dashboard
- Students view upcoming events, current announcements, venue notices, and organization links.
- Accept: only published and currently eligible content appears; upcoming events ordered by start date; announcements by newest publication.

### F-10 Detail views
- Students open full event, announcement, or notice details and related external links.
- Accept: displayed details match the saved record, identify the source organization or OSAS, and show the latest update date.

### F-11 Keyword search
- Students search published content by title or descriptive text.
- Accept: a matching keyword returns eligible results; no matches show a clear empty state and an option to clear the search.

### F-12 Filters
- Events: filter by organization, category, and date range. Announcements: filter by organization and category.
- Accept: combined filters return records meeting all selected criteria; clearing filters restores the default view.

## Demonstration scenarios

Publishing, browsing, updating, and archiving, using stakeholder-reviewed sample content. Until that content is supplied, clearly labeled placeholder content may be used (D-11). Approval-queue behavior is included once the F-13 workflow is specified.
