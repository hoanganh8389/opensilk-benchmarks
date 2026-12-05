# Task: inventory-lot-expiry

Workload **B02** · Tier **T1** · Version **1** · Status: **spec + acceptance ready, no runs yet** · Kit for the `opensilk` arm: [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) · Time limit: 90 minutes

## Business requirement

A food or retail shop receives goods in lots with expiry dates and must sell the earliest-expiring lot first (FEFO).

1. **Receive** a lot: product code, lot number, expiry date, quantity, warehouse. A lot number of a product has one expiry date for life.
2. **Issue** goods from a warehouse: the server picks lots by earliest expiry (FEFO), splitting across lots when needed. Expired lots (expiry before today) are never picked. Not enough unexpired stock ⇒ rejected, nothing moves.
3. **Transfer** a lot between warehouses keeps its lot number and expiry; a transfer without a lot is rejected.
4. **Report**: on-hand by product, lot and warehouse; lots expiring within N days (today ≤ expiry ≤ today + N, on-hand > 0).
5. **Movements are append-only**: receipts, issues and transfers are movements; a mistake is corrected by a reversing movement, never by editing or deleting.
6. Data survives a restart.

Not in scope: validated pharmaceutical use, costing, accounting posting (that is [pos-to-ledger](../pos-to-ledger/TASK.md)).

**Critical invariants** (a run that breaks one is not accepted): on-hand per (product, lot, warehouse) always equals the sum of its movements; an expired lot is never issued; a transfer keeps lot and expiry; a rejected issue moves nothing; a movement is never modified in place.

## HTTP contract (every cohort implements exactly this)

JSON bodies; dates are `YYYY-MM-DD` in the server's local calendar; quantities are positive integers.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| POST | `/receipts` | `{ code, lot, expiry, qty, warehouse }` | `201 { id, type: "receipt", code, lot, expiry, qty, warehouse }`; `400` qty ≤ 0 or bad date; `409` same (code, lot) already has a different expiry |
| POST | `/issues` | `{ code, qty, warehouse }` | `201 { id, type: "issue", code, warehouse, picks: [{ lot, expiry, qty }] }` (FEFO order); `409` not enough unexpired stock (nothing moved); `400` qty ≤ 0 |
| POST | `/transfers` | `{ code, lot, qty, from, to }` | `201 { id, type: "transfer", code, lot, expiry, qty, from, to }`; `400` missing lot or qty ≤ 0; `409` not enough of that lot in `from` |
| GET | `/stock?code=&warehouse=` | both optional | `200 { items: [{ code, lot, expiry, warehouse, onHand }] }` rows with onHand ≠ 0 |
| GET | `/stock/expiring?days=N` | | `200 { items: [{ code, lot, expiry, warehouse, onHand }] }` with today ≤ expiry ≤ today + N and onHand > 0 |
| GET | `/movements/:id` | | `200` movement (plus `reversedBy` when reversed), `404` |
| POST | `/movements/:id/reverse` | `{ reason }` | `201 { id, type: "reversal", reverses }` and the stock effect is undone; `409` already reversed |
| PUT / PATCH / DELETE | `/movements/:id` | | `405` |

Acceptance: `node tasks/inventory-lot-expiry/acceptance.mjs --base http://localhost:<port>` (start the app first; any port) — 13 black-box checks, including the critical invariants. The restart requirement is checked by the operator.
