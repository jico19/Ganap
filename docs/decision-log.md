# Decision log

This file records decisions that amend or clarify the Week 1 baseline in `Week  1 - Scope & Requirements.md`. It does not add new product scope. When a decision here conflicts with an earlier draft, this log governs.

Official product description: **Student Club Events & Announcement Hub: Dashboard Aggregating Campus Organization Activities, Links and Venue Notices**

Short name used in the repo and UI: **Ganap**

## D-01 Product identity

- **Decision:** `Ganap` is the short name. The long title above is the official product description and appears at the top of the charter and READMEs.
- **Supersedes:** Earlier docs that described the project only as a generic campus information dashboard.
- **Source:** Week 1 title and existing `Ganap` branding.

## D-02 Prepublication approval queue

- **Decision:** A prepublication approval queue is required. Content must not become public until it passes the queue.
- **Supersedes:** Week 1 "Proposed publishing responsibility," which deferred the queue unless OSAS required it during validation.
- **Status:** Required and confirmed. Workflow details are specified in D-10.
- **Effect on flow:** Officer flow is `create → validate → submit for approval → publish after approval → update or archive`.
- **Source:** `AGENTS.md`, `docs/rules.md`, and F-13 in `docs/features.md`.

## D-03 System roles vs stakeholders

- **Decision:** System roles are public student, club officer, and OSAS administrator.
- **Clarification:** Venue coordinator or authorized staff, project lead, instructor, and OSAS representative are stakeholders. They are not separate application roles unless a later decision says otherwise.
- **Source:** Week 1 stakeholder table and `AGENTS.md` role table.

## D-04 Venue notice ownership

- **Decision:** OSAS administrators post and manage venue notices.
- **Clarification:** A venue coordinator or authorized staff member may confirm details and communicate closures or restrictions to OSAS, but does not post notices in the prototype.
- **Supersedes:** Week 1 item "venue notice owner" listed as a review decision.
- **Source:** F-06 in `docs/features.md` and `docs/rules.md`.

## D-05 Public visibility

- **Decision:** Public pages and direct public links expose only published and currently eligible records.
- **Clarification:** Draft, archived, pending approval, and expired records remain hidden from students.
- **Supersedes:** Week 1 item "public visibility of information" listed as a review decision.
- **Source:** F-07, F-08, F-09 and `docs/rules.md`.

## D-06 Responsive prototype

- **Decision:** The prototype is responsive and must be usable at phone and desktop widths.
- **Source:** Week 1 scope statement.

## D-07 Requirement ID crosswalk

Week 1 uses `FRxx` IDs; implementation docs use `F-xx` IDs.

| Week 1 | Current | Topic |
|---|---|---|
| FR01 | F-01 | Account access |
| FR02 | F-02 | Roles and ownership |
| FR03 | F-03 | Organization directory and links |
| FR04 | F-04 | Event management |
| FR05 | F-05 | Announcement management |
| FR06 | F-06 | Venue notices |
| FR07 | F-07 | Content lifecycle |
| FR08 | F-09 | Public dashboard |
| FR09 | F-10 | Detail views |
| FR10 | F-11 | Keyword search |
| FR11 | F-12 | Filters |
| FR12 | F-08 | Cancelled and expired information |
| No Week 1 ID | F-13 | Prepublication approval queue, added after Week 1 by D-02 |

## D-08 Settled implementation details

The following Week 1/open-item TBDs are settled in the current code and READMEs:

- Repo layout: `frontend/` and `backend/`; ask before restructuring.
- Session store: connect-mongo with the `ganap.sid` cookie, httpOnly, SameSite=Lax, Secure in production, eight-hour lifetime.
- Environment variables: `MONGODB_URI`, `SESSION_SECRET`, `CLIENT_ORIGIN`, optional `DNS_SERVERS`, and `SEED_*`.
- Local scripts and run commands: see `frontend/README.md` and `backend/README.md`.

Secrets belong only in local `.env` files. Do not commit credentials.

## D-09 Organization profile visibility

- **Decision:** Organization profiles start unpublished. OSAS toggles the `published` flag until the F-07/F-13 lifecycle and approval model is specified.
- **Clarification:** The club description is optional. Officers save labeled HTTP/HTTPS links by replacing the full links array. No per-link endpoints or router are added in Phase 2.
- **Supersedes:** The open question in `docs/implementation-order.md` about whether organization profiles are always public once saved, for the prototype phase only.
- **Superseded by:** D-10 for the shared lifecycle status model.
- **Source:** Phase 2 implementation plan, accepted for implementation.

## D-10 F-13 approval workflow

- **Decision:** The approval queue covers events, announcements, and organization profiles. Venue notices stay OSAS-only and do not enter the queue.
- **Approver:** OSAS only.
- **Officer-facing pending state:** Officers see their own pending records as `Pending approval`; pending records are read-only.
- **Rejection:** OSAS rejects a pending record to `rejected`. No rejection-reason field is added in the prototype.
- **Edits to published content:** Any content edit returns a published record to `pending` for re-approval.
- **Status flow:** `draft → pending → published`, `pending → rejected → pending`, and non-archived records may be archived. Archived records are terminal in the prototype. Only `published` records are publicly visible, including by direct public link.
- **Supersedes:** The D-02 TBD workflow list and the temporary organization `published` flag in D-09.
- **Source:** Phase 3 plan accepted for implementation.

## D-11 Phase 4-9 implementation details

- **Decision:** Event and announcement categories and venue notice types are free text. No fixed school list is invented.
- **Required fields:** Every field listed in F-04, F-05, and F-06 is required except the event external link, announcement link, and announcement expiry date.
- **Dates:** Announcement publication date is set on first publish. Latest update date is automatic on save. Venue notices use one configured period for both affected dates and public visibility. Events leave the current feed after their end date/time.
- **Search:** Keyword search covers published events, announcements, and notices. Notices are searched by venue name, notice type, and details.
- **Demo content:** Stakeholder-reviewed content is still preferred. Until it is supplied, demo content must be clearly labeled as placeholder.
- **Verification and UI:** Automated checks are added alongside manual acceptance checks. The current responsive draft UI remains the design direction; no hi-fi redesign is part of this scope.
- **Supersedes:** The TBD items for categories, notice types, required fields, dates, sample content, verification, and UI direction in `docs/features.md`, `docs/rules.md`, `docs/implementation-order.md`, and `AGENTS.md`.
- **Still TBD:** Deployment target only.

## D-12 Organization deletion
- **Decision:** Deleting an organization permanently deletes its events and announcements and unassigns its officers. The action is OSAS-only and cannot be undone.
- **Supersedes:** The API guard that blocked deletion while an organization still had events or announcements.
- **Source:** User decision, 2026-11-27.
