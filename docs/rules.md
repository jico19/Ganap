# RULES.md

Official product description: **Student Club Events & Announcement Hub: Dashboard Aggregating Campus Organization Activities, Links and Venue Notices**

Source: `Week  1 - Scope & Requirements.md`, amended by `docs/decision-log.md`. Where an earlier draft conflicts with the decision log, the decision log governs.

## Agent behavior

- Do not invent features, fields, routes, or dependencies not described in `AGENTS.md`, `docs/features.md`, or `docs/decision-log.md`.
- If a requirement is unclear or missing, stop and ask the user. List what is unknown.
- Keep changes scoped to the requested feature (reference IDs like F-04).
- Use only the stack in `AGENTS.md`: React + Vite, Express, Mongoose, MongoDB Atlas. Ask before adding other major libraries or services.
- Authentication uses session cookies. Cookie and session store settings are decided in `docs/decision-log.md` D-08 and `backend/README.md`.
- Repo is `Ganap/` with `frontend/` and `backend/` folders. Ask before restructuring.
- Do not hardcode secrets; use environment variables. Variable names are listed in `backend/README.md` and D-08 of `docs/decision-log.md`.

## Access and authorization

- Public students never need an account; public pages and APIs expose published, eligible content only.
- Management actions require login. After logout, protected actions must be rejected.
- Ownership must be enforced on the server, not only hidden in the UI. An officer opening another club's direct edit URL must be denied.
- Officers manage only their own organization's content and profile.
- OSAS administrators can manage all content, officer accounts, organization assignments, and venue notices.
- Deactivated officer accounts cannot act.
- Venue coordinator or authorized staff, project lead, instructor, and OSAS representative are stakeholders, not separate system roles. See D-03.

## Content visibility

- Draft, archived, pending approval, and rejected records are hidden from public pages and direct public links.
- Public lists show only published and currently eligible content.
- Expired announcements and notices are removed from the current feed.
- Venue notices show only during their configured publication period.
- Cancelled events remain viewable with a clear cancelled status on the public details.

## Approval queue

- A prepublication approval queue is required. Content must not become public until it passes the queue.
- This supersedes the Week 1 note that deferred the queue unless OSAS required it. See D-02 in `docs/decision-log.md`.
- Workflow (approver, rejection handling, re-review of edits, covered content types) is specified in D-10 in `docs/decision-log.md`. Ask before changing it.

## Ordering

- Upcoming events: ordered by start date.
- Announcements: newest publication first.
- Other ordering rules are TBD.

## Validation

- Validate on both client and server. Show clear error messages.
- Event: required fields present; end date/time must not be before start date/time.
- Announcement: required fields present.
- Links (organization links, event/announcement links): must be a valid HTTP or HTTPS URL before saving.
- Required and optional fields are specified in D-11 in `docs/decision-log.md`.

## Display

- Details must match the saved record.
- Show the source organization (or OSAS for notices) and the latest update date.
- Announcements show publication date.
- Search with no results shows an empty state with an option to clear the search.
- Clearing filters restores the default view.
- The prototype is responsive and must be usable at phone and desktop widths. See D-06.

## Venue notices

- A notice identifies the affected venue and dates. It must not create or imply a booking.
- OSAS administrators post and manage notices. A venue coordinator or authorized staff member may confirm details outside the app. See D-04.

## Deferred / out of scope

- Anything not listed in `docs/features.md` or `docs/decision-log.md`.
- Automated social media scraping or synchronization.
- Event registration and attendance.
- Payments and student clearance.
- Chat and email/SMS/push notifications.
- Native mobile applications.
- Venue booking or conflict detection. Venue notices communicate information and do not reserve a venue.
