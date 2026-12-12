# Task: stock-transfer-approval

Workload **B06** · Tier **T2** · Version **1** · Status: **spec + acceptance ready, no runs yet** · Kit for the `opensilk` arm: [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) · Time limit: 90 minutes

Follows B05 (`stock-transfer-in-transit`). B05 left out users, permissions, approval and separation between companies; this task is about them.

## Business requirement

One installation serves several companies. Each company moves goods between its own branches, with named users and an approval before goods leave.

**Companies and users**

1. The operator of the installation creates a company together with its first administrator, using the setup token in the environment variable `SETUP_TOKEN`. A missing or wrong token is refused.
2. People sign in with company, email and password. The same email may exist in two companies. A wrong password, an unknown email and a disabled user are refused alike, without saying which it was.
3. Roles: **admin** (manages users; may do everything below except approve own transfers), **manager** (approves and rejects; reads everything in the company), **stock** (receives goods; creates, submits, ships, receives and returns transfers), **viewer** (reads stock and transfers only). Only admin manages users. Only admin and manager read the audit trail.
4. A stock user may be tied to one branch. They then receive goods, create, submit, ship and return only **from** that branch, and receive transfers only **into** it. A stock user without a branch works in all branches.
5. Changing a role or disabling a user takes effect on that person's **next request**, also when they are already signed in.
6. Passwords, password hashes and tokens of other people never appear in any response.

**Goods and transfers**

7. Goods are received into a branch by product code (sku), lot, expiry date and quantity (a positive whole number).
8. A transfer has a number (unique within the company), from-branch, to-branch (different), date, and one line: sku, lot, quantity. Its life: `draft` → `submitted` → `approved` → `shipped` → `closed`, or `submitted` → `rejected`.
9. **Nobody approves their own transfer**, whatever their role. Rejecting needs a reason. Any step out of order is refused.
10. Shipping takes the goods out of the from-branch and puts them in transit. Not enough stock: refused, nothing moves, also when several people ship at the same moment.
11. Shipping carries an idempotency key. The same key sent again for the same transfer ships once and succeeds again. The same key for a **different** transfer of the same company is refused. Two companies may use the same key without affecting each other.
12. Goods in transit are received, possibly in parts, or the rest is returned. More than is in transit: refused, nothing changes. Nothing left in transit: `closed`.
13. Each ship, receive and return issues one document: a unique document key, the branch, the direction (`out` or `in`) and the quantity. Documents never change.

**Separation and traces**

14. A company never sees or changes anything of another company. Asking for another company's transfer answers as if it did not exist.
15. The audit trail records who did what and when: user changes, and every submit, approve, reject, ship, receive and return. Refused attempts change nothing. There is no way to edit or delete an entry.
16. Everything survives a restart.

Not in scope: costing, accounting posting, a user interface, sending email, password reset.

**Critical invariants** (a run that breaks one is not accepted): no data crosses companies; a refused step changes nothing; nobody approves their own transfer; stock on hand plus in transit changes only by receiving goods; one key ships once.

## Interface

The paths, bodies and response shapes are **your choice**: use whatever your framework gives you. Two rules:

- JSON over HTTP. Success is a `2xx` status. Anything refused is a `4xx` status; a `5xx` is a defect.
- Put a file `api.json` next to `package.json` that tells the acceptance script how to call your app.

`api.json` describes calls only; it contains no logic. Write `{name}` where a value goes. A whole string `"{qty}"` keeps the type of the value (number stays number).

```json
{
  "auth": { "Authorization": "Bearer {token}" },
  "maps": { "role": { "admin": "admin" }, "status": { "closed": "closed" } },
  "ops": {
    "login": { "method": "POST", "path": "/login", "body": { "company": "{company}", "email": "{email}", "password": "{password}" }, "result": { "token": "token" } },
    "stock": { "method": "GET", "path": "/stock?branch={branch}&sku={sku}", "result": { "onHand": "items.0.onHand" } },
    "documents": { "method": "GET", "path": "/transfers/{no}/documents", "result": { "items": "items" }, "fields": { "docKey": "key", "branch": "branch", "leg": "leg", "qty": "qty" } }
  }
}
```

`result` and `fields` are dotted paths into your response. `maps` is optional: it translates the role and status words of this task (left) to yours (right). `headers` is allowed on an operation.

| Operation | Values you can use | `result` (and `fields` of each item) |
| --- | --- | --- |
| `setupCompany` | `setupToken`, `company` (short code), `name`, `email`, `password` | |
| `login` | `company`, `email`, `password` | `token` |
| `createUser` | `email`, `password`, `name`, `role`, `branch` (text or null) | `id` |
| `setRole` | `id`, `role` | |
| `disableUser` | `id` | |
| `listUsers` | | `items`: `id`, `email`, `role` |
| `receiveGoods` | `branch`, `sku`, `lot`, `expiry`, `qty` | |
| `createTransfer` | `no`, `from`, `to`, `date`, `sku`, `lot`, `qty` | |
| `submit`, `approve` | `no` | |
| `reject` | `no`, `reason` | |
| `ship` | `no`, `date`, `key` (idempotency key, 8 to 64 characters) | |
| `receive` | `no`, `date`, `qty` | |
| `return` | `no`, `date` | |
| `transfer` | `no` | `status`, `inTransit` (number) |
| `stock` | `branch`, `sku` | `onHand` (number; nothing found counts as 0) |
| `documents` | `no` | `items`: `docKey`, `branch`, `leg` (`out` or `in`), `qty` |
| `audit` | | `items`: `user` (email or id), `action`, `ref` (transfer number, or the user for user changes), newest or oldest first |

Environment: `PORT`, `SETUP_TOKEN`, and `DATABASE_URL` pointing to an empty PostgreSQL database you may use. Another persistent store is allowed.

Acceptance: `node acceptance.mjs --base http://localhost:<port>` reads `api.json` from the current folder and needs the same `SETUP_TOKEN`. After the run, further checks of the same requirements, not included in the folder, are made on a fresh database, and the app is restarted once in between.
