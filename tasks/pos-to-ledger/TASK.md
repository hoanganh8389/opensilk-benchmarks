# Task: pos-to-ledger

Workload **B03** (accounting integration — not a full accounting build) · Tier **T2** · Version **1** · Status: **spec + acceptance ready, no runs yet** · Kit for the `opensilk` arm: [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) · Time limit: 120 minutes

## Business requirement

A shop's POS sells goods for cash and bank transfer. Every completed sale must reach the accounting ledger as a balanced double-entry journal, exactly once, traceable to the sale, and corrections must be made by a reversing document, never by editing.

1. **Chart of accounts** is fixed (below). **Account mapping** (which account is cash, bank, revenue, output VAT, cost of goods sold, inventory, payables) is configuration owned by the accountant, not hard-coded; changing it affects later postings only.
2. **Purchase** (accountant): goods received at a unit cost; inventory and the item's **moving-average cost** update; journal Dr inventory / Cr payables.
3. **Sale** (cashier): an external `saleId`, a branch, lines (item code, quantity, unit price **including VAT**), payment cash or bank. Posting: Dr cash or bank = gross; Cr revenue = net; Cr output VAT = VAT; Dr cost of goods sold / Cr inventory = quantity × moving-average cost. Per line: `net = round(gross × 100 / (100 + vatRate))`, `vat = gross − net`, whole VND. Not enough stock ⇒ rejected.
4. **Exactly once**: posting the same `saleId` again is rejected; no second journal.
5. **Refund** of a whole sale creates a **reversing** journal (every line of the sale journal with debit and credit swapped) that links to the original; stock returns at the original cost. A sale is refunded at most once.
6. **The ledger is append-only**; the trial balance (total debit = total credit) holds after every operation.
7. Data survives a restart.

**Critical invariants** (a run that breaks one is not accepted): every journal balances; one sale ⇒ one sale journal; refunds reverse, never edit; no account number is hard-coded in the posting path (a mapping change is honoured); cost of goods sold uses the moving-average cost; the trial balance balances.

### Chart of accounts (Vietnam TT99, English labels)

| Account | Label |
| --- | --- |
| 1111 | Cash on hand (VND) |
| 1121 | Bank deposits (VND) |
| 1561 | Goods — purchase price |
| 331 | Payables to suppliers |
| 33311 | Output VAT |
| 5111 | Revenue from sale of goods |
| 5118 | Other revenue |
| 632 | Cost of goods sold |

Default mapping before the accountant changes it: cash 1111, bank 1121, revenue 5111, vatOutput 33311, cogs 632, inventory 1561, payable 331.

## HTTP contract (every cohort implements exactly this)

Role in header `X-Role: cashier | accountant`. JSON bodies; money is whole VND.

| Method | Path | Role | Body / query | Response |
| --- | --- | --- | --- | --- |
| GET | `/accounts` | any | | `200 { items: [{ account, label }] }` (the chart above) |
| GET | `/config/accounts` | any | | `200 { cash, bank, revenue, vatOutput, cogs, inventory, payable }` |
| PUT | `/config/accounts` | accountant | any subset of the keys above | `200` full mapping; `400` an account not in the chart; `403` cashier |
| POST | `/products` | accountant | `{ code, name, vatRate }` (0, 5, 8, 10) | `201`; `409` duplicate; `400` bad vatRate; `403` cashier |
| GET | `/products/:code` | any | | `200 { code, name, vatRate, onHand, avgCost }`, `404` |
| POST | `/purchases` | accountant | `{ code, qty, unitCost }` | `201 { id, journalId }`; `403` cashier |
| POST | `/sales` | cashier | `{ saleId, branch, lines: [{ code, qty, unitPrice }], payment: "cash" \| "bank" }` | `201 { saleId, journalId }`; `409` duplicate saleId or not enough stock; `400` bad input |
| POST | `/sales/:saleId/refund` | cashier or accountant | `{ reason }` | `201 { refundId, journalId, reverses }` (`reverses` = the sale journal id); `409` already refunded; `404` unknown sale |
| GET | `/journals?ref=<saleId>` | any | | `200 { items: [{ id, ref, kind: "purchase" \| "sale" \| "refund", reverses?, lines: [{ account, debit, credit }] }] }` |
| GET | `/trial-balance` | any | | `200 { rows: [{ account, debit, credit }], totalDebit, totalCredit }` |
| PUT / PATCH / DELETE | `/journals/:id` | any | | `405` |

Acceptance: `node tasks/pos-to-ledger/acceptance.mjs --base http://localhost:<port>` (start the app on an empty database; any port) — 14 black-box checks, including the critical invariants. The restart requirement is checked by the operator.
