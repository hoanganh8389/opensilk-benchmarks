# Task: crm-contacts

Workload **B04** · Tier **T1** · Status: **spec ready, no runs yet** · Kit for the `opensilk` arm: [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) · Time limit: 90 minutes

## Business requirement

A small business wants one customer record per person, whatever channel the person used, with a history of every interaction that can never be rewritten.

1. **Contacts** with name, phones, emails. Phones are normalized (digits only, Vietnamese `0` prefix ↔ `+84`); emails are lower-cased.
2. **One id per person.** Creating a contact with a phone or email that already exists returns the existing contact (HTTP 200) instead of a duplicate.
3. **Merge.** Two contacts can be merged; the loser's id keeps resolving to the winner, its phones/emails/touches move to the winner.
4. **Touch log.** Append-only list of interactions (channel, direction, text, timestamp). There is no update or delete endpoint; attempts return 405.
5. **Search** by name, phone or email fragment.
6. Data survives a restart (any persistent store).

## HTTP contract (both arms implement exactly this)

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| POST | `/contacts` | `{ name, phones?: [], emails?: [] }` | `201 { id, name, phones, emails }` new, `200` same shape if it matched an existing person |
| GET | `/contacts/:id` | | `200` contact (merged ids resolve to the winner), `404` |
| GET | `/contacts?q=` | | `200 { items: [contact] }` |
| POST | `/contacts/merge` | `{ winnerId, loserId }` | `200` winner contact |
| POST | `/contacts/:id/touches` | `{ channel, direction: "in"\|"out", text }` | `201 { id, contactId, channel, direction, text, at }` |
| GET | `/contacts/:id/touches` | | `200 { items: [touch] }` newest first |
| PUT / PATCH / DELETE | `/contacts/:id/touches/:touchId` | | `405` |

Acceptance: `node tasks/crm-contacts/acceptance.mjs --base http://localhost:<port>` (the app must be started first; any port).
