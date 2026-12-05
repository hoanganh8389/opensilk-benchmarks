# Task: pos-simple

Workload **B01** · Tier **T1** · Version **1** · Status: **spec + acceptance ready, no runs yet** · Kit for the `opensilk` arm: [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) · Time limit: 90 minutes

## Business requirement

A single shop sells goods at a till. The owner wants products, sales and a simple stock count that stays right.

1. **Products** with code, name, unit, sale price (VAT included, whole VND) and VAT rate (0, 5, 8 or 10 %). Codes are unique.
2. **Stock receipt**: a manager records goods received (product code, quantity); on-hand goes up.
3. **Sale** with lines (product code, quantity) and a payment method (cash or bank transfer). The server takes each unit price from the product and computes line totals and the sale total; a client-sent price or total is ignored.
4. **Stock**: each sale lowers on-hand; selling more than on hand is rejected unless the product allows negative stock. A rejected sale moves no stock at all.
5. **Cancel** a sale only with a cancelling document that restores the stock; a completed sale is never edited or deleted.
6. **Permissions**: a cashier can sell; only a manager can create products, receive stock, change prices or cancel.
7. Data survives a restart.

**Critical invariants** (a run that breaks one is not accepted): on-hand of a product always equals receipts − sales + cancelled sales; totals are computed by the server; a cashier can never cancel or change prices; a sale is never modified in place.

## HTTP contract (every cohort implements exactly this)

The caller's role comes in the header `X-Role: cashier | manager` (a stand-in for login, the same for every cohort). JSON bodies; money is a whole number of VND.

| Method | Path | Role | Body | Response |
| --- | --- | --- | --- | --- |
| POST | `/products` | manager | `{ code, name, unit, price, vatRate, allowNegative? }` | `201 product`; `409` duplicate code; `400` bad vatRate or negative price; `403` cashier |
| GET | `/products/:code` | any | | `200 { code, name, unit, price, vatRate, allowNegative, onHand }`, `404` |
| PATCH | `/products/:code` | manager | `{ price }` | `200 product`; `403` cashier |
| POST | `/stock/receipts` | manager | `{ code, qty }` | `201 { id, code, qty }`; `403` cashier; `404` unknown code |
| POST | `/sales` | cashier or manager | `{ lines: [{ code, qty }], payment: "cash" \| "bank" }` | `201 { id, status: "completed", payment, lines: [{ code, qty, unitPrice, lineTotal }], total }`; `409` not enough stock; `400` empty lines, qty ≤ 0, bad payment; `404` unknown code |
| GET | `/sales/:id` | any | | `200` sale (`status` `completed` or `cancelled`), `404` |
| POST | `/sales/:id/cancel` | manager | `{ reason }` | `201 { id, saleId }` (the cancelling document, its own id); `403` cashier; `409` already cancelled |
| PUT / PATCH / DELETE | `/sales/:id` | any | | `405` |

Acceptance: `node tasks/pos-simple/acceptance.mjs --base http://localhost:<port>` (start the app first; any port) — 14 black-box checks, including the critical invariants. The restart requirement is checked by the operator: stop the app, start it again, `GET /products/<code>` still shows the same on-hand.
