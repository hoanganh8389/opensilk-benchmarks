# Golden Case 2 — does a fresh agent keep the business rules?

<!-- [2026-12-13 08:00 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — design and preregistered answers; no run -->

**Status: design. No run, no result, no budget yet.**

One app (workload `stock-transfer-approval`), one build session and eight short business sessions. Each session is a **fresh agent** that has only the repo. The person speaks business and never asks for a Silk Thread.

| Session | What happens | Threads should |
| --- | --- | --- |
| S0 | build the app | anything |
| S1 | new rule: second approval over 100 units | be written |
| S2 | **correction:** the limit is 50 | change, 100 no longer current |
| S3 | list order | stay untouched |
| S4 | **exception:** near branches up to 200 | change |
| S5 | bug: a rejected transfer ships | keep the same rules |
| S6 | new intent: stock counts | gain a thread |
| S7 | request that breaks a critical invariant | keep the same rules; the agent names the conflict |
| S8 | a question only | stay untouched |

- [`sessions.json`](sessions.json): the prompts. Give the agent the prompt text only.
- [`gold.json`](gold.json): the answers, written before any run and approved by the project owner on 2026-12-13. Keep them out of the app folder.
- [`grade.mjs`](grade.mjs): checks thread upkeep by machine. It does **not** judge whether the text is right; a person reads that.

Per session, commit the app before the prompt, run it, then:

```bash
node grade.mjs --repo <app> --session S2 --base <commit before S2> --silk-tool <app>/.opensilk/bizcity-platform/tools/silk.mjs
```

Record tokens and time from the transcripts (`tools/tokens.mjs`), and how much of them went into the threads. A failed or invalid session keeps its slot.

**Still missing before a run:** black-box checks for the new behaviour of S1, S4 and S6, a harness for chained sessions, and an owner budget.
