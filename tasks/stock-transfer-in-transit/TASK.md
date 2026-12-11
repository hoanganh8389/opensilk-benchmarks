# Task: stock-transfer-in-transit

Workload **B05** · Tier **T1** · Version **1** · Status: **spec + acceptance ready, no runs yet** · Kit for the `opensilk` arm: [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) · Time limit: 90 minutes

Source: the PHASE-006 Business App Starter pilot ([opensilk-pilot-dieu-chuyen](https://github.com/hoanganh8389/opensilk-pilot-dieu-chuyen)), whose numeric example (`docs/BUSINESS-SPEC.md` §4) is checked below.

## Business requirement

A company moves goods between its own shops. Goods that left one shop and have not arrived yet are **in transit**: they belong to neither shop's shelf but are still company stock.

1. **Receive** stock into a branch: product code (sku), optional lot and expiry, quantity.
2. **Create** a transfer: number, from-branch, to-branch, date, lines (line key, sku, quantity, optional lot and expiry). From and to must differ.
3. **Ship** a transfer: the goods leave the from-branch and become in transit. Not enough stock in the from-branch ⇒ rejected, nothing moves. Sending the same ship request twice (same `Idempotency-Key`) ships once and returns the first result.
4. **Receive** a shipped transfer, possibly in several parts: each part adds to the to-branch and reduces in transit. Receiving more than is in transit ⇒ rejected, nothing changes.
5. **Return** what is still in transit to the from-branch. When nothing is left in transit the transfer is closed.
6. Each step (ship, each receive, return) issues **one document** for accounting: `{ docKey, step, branch, leg: "out" | "in", lines: [{ sku, lot, qty }] }`; document keys never repeat; documents are never edited or deleted.
7. Data survives a restart.

Not in scope: costing, accounting posting, users and permissions, approvals, a UI.

**Critical invariants** (a run that breaks one is not accepted): company stock = on-hand in all branches + in transit, unchanged by any transfer step; a rejected step moves nothing; the same idempotency key never ships twice; a document is never modified.

## HTTP contract (every cohort implements exactly this)

JSON bodies; dates are `YYYY-MM-DD`; quantities are positive integers. `lot` may be omitted (treated as no lot).

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| POST | `/receipts` | `{ branch, sku, lot?, expiry?, qty }` | `201 { id, branch, sku, lot, qty }`; `400` qty ≤ 0 |
| POST | `/transfers` | `{ no, from, to, date, lines: [{ line, sku, qty, lot?, expiry? }] }` | `201` transfer (below) with `status: "draft"`; `400` from = to, no lines or qty ≤ 0; `409` number already used |
| POST | `/transfers/:no/ship` | `{ date }`, header `Idempotency-Key` (required) | `200` transfer with `status: "shipped"`; same key again ⇒ `200` same body, nothing moves; `400` missing key; `409` not draft, or not enough stock in `from` (nothing moves) |
| POST | `/transfers/:no/receive` | `{ date, lines: [{ line, qty }] }` | `200` transfer; `409` more than in transit on a line, or not shipped (nothing changes) |
| POST | `/transfers/:no/return` | `{ date }` | `200` transfer; status `closed` when in transit is 0 for every line |
| GET | `/transfers/:no` | | `200` transfer, `404` |
| GET | `/transfers/:no/documents` | | `200 { items: [document] }` in issue order |
| GET | `/stock` | `?branch=&sku=` (both optional) | `200 { items: [{ branch, sku, lot, onHand }] }` rows with onHand ≠ 0 |
| GET | `/stock/in-transit` | `?sku=` (optional) | `200 { items: [{ no, sku, lot, qty }] }` rows with qty > 0 |
| PUT / PATCH / DELETE | `/transfers/:no/documents/:docKey` | | `405` |

Transfer: `{ no, from, to, date, status: "draft" | "shipped" | "closed", lines: [{ line, sku, lot, qty, shipped, received, returned, inTransit }] }`.

Acceptance: `node tasks/stock-transfer-in-transit/acceptance.mjs --base http://localhost:<port>` (start the app first; any port) — 12 black-box checks, including the critical invariants. The restart requirement is checked by the operator.
