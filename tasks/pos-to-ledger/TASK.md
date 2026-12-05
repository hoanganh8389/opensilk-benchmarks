# Task: pos-to-ledger

Workload **B03** (accounting integration) · Tier **T2** · Status: **draft — contract under review, no acceptance script yet** · Kit for the `opensilk` arm: [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit)

## Business requirement

A shop's POS sells goods for cash and bank transfer. Every completed sale must reach the accounting ledger as a balanced double-entry journal, exactly once, traceable to the sale, and corrections must be made by a reversing document, never by editing history.

1. Record a sale: lines (item code, quantity, unit price, VAT rate), payment method, branch.
2. Post it: revenue, VAT output, cash or bank; cost of goods sold and inventory at the item's moving-average cost.
3. Posting the same sale twice is rejected (idempotent by sale id).
4. A refund creates a reversing document that links to the original sale.
5. The ledger is append-only; trial balance stays balanced after every operation.
6. Account mapping is configuration owned by the accountant, not hard-coded in the POS.

## To finalize before runs

- HTTP contract (sales, post, refund, journal by sale, trial balance) shared by both arms.
- `acceptance.mjs` with the checks above, using a fixed chart of accounts (Vietnam TT99 accounts in the fixture, with English labels).
- Time limit.

Contributions welcome — see CONTRIBUTING.md.
