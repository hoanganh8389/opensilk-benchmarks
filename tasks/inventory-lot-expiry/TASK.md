# Task: inventory-lot-expiry

Workload **B02** · Tier **T1** · Status: **draft — contract under review, no acceptance script yet** · Kit for the `opensilk` arm: [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit)

## Business requirement

A food or retail shop receives goods in lots with expiry dates and must sell the earliest-expiring lot first (FEFO).

1. **Receive** a lot: product code, lot number, expiry date, quantity, warehouse.
2. **Issue** goods: the server picks lots by earliest expiry (FEFO), splitting across lots when needed; expired lots are never picked.
3. **Transfer** between warehouses keeps the lot number and expiry; a transfer without a lot is rejected.
4. **Report**: on-hand by product, lot and warehouse; lots expiring within N days.
5. Movements are append-only; corrections are reversing movements.
6. Data survives a restart.

Not in scope: validated pharmaceutical use, costing, accounting posting (that is [pos-to-ledger](../pos-to-ledger/TASK.md)).

## To finalize before runs

- HTTP contract shared by every cohort (receive, issue, transfer, on-hand, expiring).
- `acceptance.mjs` with the checks above, including critical invariants (on-hand = sum of movements per lot; no expired lot issued; transfers keep lot + expiry).
- Time and token budget; hidden checks.
