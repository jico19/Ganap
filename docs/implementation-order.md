# Ganap implementation order

Official product description: **Student Club Events & Announcement Hub: Dashboard Aggregating Campus Organization Activities, Links and Venue Notices**

This is a phased implementation plan derived from `Week  1 - Scope & Requirements.md`, `docs/decision-log.md`, `docs/features.md`, `docs/rules.md`, `AGENTS.md`, and the current code. It is not a source of new requirements. Feature requirements and acceptance criteria stay in `docs/features.md`.

Implementation status is recorded per phase below.

## Current baseline

- **F-01 is done:** login, logout, session cookie, `/auth/me`, and the protected management route exist.
- **F-02 is implemented:** organization assignment, OSAS officer management, server-side ownership checks, and the direct-URL denial rule are exercised by editable records.
- **F-03 is implemented:** organization profiles, owner-only editing, HTTP/HTTPS link validation, and public published profiles exist.
- **F-04 to F-09 are implemented:** events, announcements, venue notices, lifecycle filtering, dashboard/detail views, search, and filters exist behind the shared approval gate.
- **Week 1 baseline is amended by D-02 and D-11:** the approval queue is required, and Phase 4-9 implementation details are recorded in `docs/decision-log.md`.

## Phase 0: Decision gate, no code

All phase decisions are recorded in `docs/decision-log.md`. Reopening a resolved item requires a user decision.

## Phase 1: Roles and ownership, F-02

Scope:

- Add organization assignment for officers.
- Add OSAS ability to manage officer accounts and deactivate them.
- Enforce ownership on the server, not only in the UI.
- Deny an officer opening another club's direct edit URL.

Done when both F-02 acceptance criteria pass.

Implemented in this phase: the ownership helper and its tests cover the direct-URL denial rule at the server boundary. The end-to-end direct-URL check moves to the first editable record in F-03/F-04.

## Phase 2: Organization directory and links, F-03

Scope:

- OSAS maintains organization names and officer assignments.
- Officers maintain only their own club description and labeled official links.
- Students open published profiles and links.
- Validate every link as HTTP or HTTPS on client and server.

Done when both F-03 acceptance criteria pass.

Implemented in this phase: the F-02 direct-URL denial rule is now exercised by the real `PATCH /api/organizations/:id/profile` route. Profile visibility uses the temporary OSAS-controlled `published` flag recorded in D-09.

## Phase 3: Lifecycle and approval foundation, F-07 plus F-13

Scope:

- Add draft, published, and archived states.
- Add the approved F-13 workflow recorded in D-10.
- Make public lists and direct public links enforce visibility server side.
- Ensure pending and rejected records are hidden from students.
- Let OSAS manage all content.

F-13 workflow details are specified in D-10 in `docs/decision-log.md`, so this phase implements the shared visibility gate.

Done when draft, archived, pending, and rejected records are hidden publicly, and approved published records are visible.

Implemented in this phase: organization profiles use the shared `draft`, `pending`, `rejected`, `published`, and `archived` statuses from D-10. Public list and detail routes query only `published`, and the temporary `published` flag from D-09 has a one-time migration script.

Phases 4–8 may be built behind the management surface, but no new content may be exposed publicly until this phase's approval gate is in place.

## Phase 4: Events, F-04 plus the cancelled part of F-08

Scope:

- Officer create and edit forms with only the listed fields: title, description, organization, category, start, end, venue, optional external link.
- Client and server validation for required fields.
- Reject end time before start time with a clear message.
- Officers mark events cancelled.
- Public event details show a clear cancelled status.

Done when F-04 and the event part of F-08 pass, and public exposure follows the Phase 3 approval gate.

Implemented in this phase: event CRUD, owner-only editing, cancelled status, client/server validation, and public published details.

## Phase 5: Announcements, F-05 plus the expiry part of F-08

Scope:

- Officer create and edit forms with only the listed fields.
- Required fields prevent saving.
- Published announcements show source organization and publication date.
- Expired announcements leave the current feed.

Done when F-05 and the announcement part of F-08 pass, and public exposure follows the Phase 3 approval gate.

Implemented in this phase: announcement CRUD, automatic publication date, expiry filtering, and public source organization display.

## Phase 6: Venue notices, F-06 plus the expiry part of F-08

Scope:

- OSAS-only notice form with venue name, notice type, affected period, details, and last update date.
- Public visibility only during the configured publication period.
- Notices identify venue and dates without creating or implying a booking.
- Expired notices leave the current feed.

Done when F-06 and the notice part of F-08 pass, and public exposure follows the Phase 3 approval gate.

Implemented in this phase: OSAS-only notice CRUD with free-text notice types, one configured period for affected/public visibility, and automatic last update date.

## Phase 7: Public dashboard and details, F-09 plus F-10

Scope:

- Dashboard shows upcoming events, current announcements, venue notices, and organization links.
- Upcoming events ordered by start date.
- Announcements ordered by newest publication.
- Detail views for events, announcements, and notices.
- Details match saved records, identify source organization or OSAS, and show latest update date.

Done when F-09 and F-10 pass using only approved, published, eligible records.

Implemented in this phase: public dashboard sections, detail views, source labels, latest update dates, and server-side eligibility checks.

## Phase 8: Search and filters, F-11 plus F-12

Scope:

- Keyword search over published content title and descriptive text.
- No-results empty state with a clear-search action.
- Event filters by organization, category, and date range.
- Announcement filters by organization and category.
- Combined filters use AND logic.
- Clearing filters restores the default view.

Done when F-11 and F-12 pass using only approved, published, eligible records.

Implemented in this phase: server-side keyword search, notice inclusion, AND-combined filters, empty states, and clear actions.

## Phase 9: Demonstration scenarios

Scope:

- Use stakeholder-reviewed sample content only; until supplied, use clearly labeled placeholder content.
- Demonstrate publishing, browsing, updating, and archiving.
- Include the approved F-13 flow once specified.
- Verify every acceptance criterion from `docs/features.md`.

Done when the scenarios can be run end to end with the approved sample content.

Implemented in this phase: `npm run seed:demo` loads clearly labeled placeholder content until stakeholder-reviewed content is supplied.

## Resolved decisions

Recorded in `docs/decision-log.md`:

1. Product identity: Ganap is the short name; the long title is the official description.
2. Approval queue: required after Week 1; Week 1 deferral is superseded.
3. System roles: student, officer, OSAS administrator; other Week 1 stakeholders are not app roles.
4. Venue notice ownership: OSAS.
5. Public visibility: published and currently eligible records only.
6. Responsive prototype: required.
7. Requirement IDs: Week 1 `FRxx` crosswalked to current `F-xx` IDs.
8. Session store, cookie settings, environment variables, scripts, and folder structure: settled in the READMEs and D-08.
9. F-13 approval workflow and shared lifecycle status: D-10.
10. Phase 4-9 categories, notice types, required fields, dates, search scope, demo content, verification, and UI direction: D-11.

## Decisions still needed before implementation

1. **Deployment target:** confirm before any deployment work.

## Next step

Implementation is complete through Phase 9. Confirm the deployment target before any deployment work.

Code changes should continue to follow the phase order above, with no feature work outside the feature IDs named in each phase.
