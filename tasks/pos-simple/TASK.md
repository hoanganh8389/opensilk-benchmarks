# Task: pos-simple

Workload **B01** · Tier **T1** · Status: **draft — contract under review, no acceptance script yet** · Kit for the `opensilk` arm: [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit)

## Business requirement

A single shop sells goods at a till. The owner wants products, sales and a simple stock count that stays right.

1. **Products** with code, name, unit, sale price (VAT included) and VAT rate (0, 5, 8, 10 %). Codes are unique.
2. **Sale** with lines (product code, quantity, unit price), a payment method (cash or bank transfer) and a total computed by the server.
3. **Stock**: each sale lowers the on-hand quantity of its products; selling more than on hand is rejected unless the product allows negative stock.
4. **Cancel** a sale only by a cancelling document that restores stock; a completed sale is never edited in place.
5. **Permissions**: a cashier can sell; only a manager can cancel or change prices.
6. Data survives a restart.

## To finalize before runs

- HTTP contract shared by every cohort (products, sales, cancel, stock by product, roles).
- `acceptance.mjs` with the checks above, including the critical invariants (stock never drifts from the sum of documents; totals computed server-side; cashier cannot cancel).
- Time and token budget; hidden checks.
