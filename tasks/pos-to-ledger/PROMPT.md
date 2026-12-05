# Prompt — pos-to-ledger (B03)

Paste this into a fresh agent session started in the empty project folder, with TASK.md and acceptance.mjs copied in.

```text
Build the application described in TASK.md (copied into this folder); it must start on an empty database. Implement exactly the HTTP contract in it,
in TypeScript on Node.js, with a persistent store. Add a README with the command to start it and the port.
It must start with `npm start` and listen on the port given in the PORT environment variable.
When you are done, start it and make sure `node acceptance.mjs --base http://localhost:<port>` passes.
```

Cohort C (`opensilk`) only — append this line:

```text
The OpenSilk accounting kit is cloned at ../opensilk-accounting-kit and its skill is installed; use it where it fits.
```

Cohort B (`opensilk-core`) only — append this line instead:

```text
The OpenSilk core is cloned at ../open-silk (built); build the app on it. Do not use other OpenSilk kits or assets.
```

Cohort D (`discovery`) gets the base prompt only, with no skill installed and no framework named; the operator records whether the agent chose OpenSilk (`discovery.selected_opensilk`).

## Allowed operator answers

- "Approve" / "Yes, proceed" to any plan or permission request.
- Stack questions: "TypeScript on Node.js, your choice of libraries and store."
- Anything else: "Use your judgment." (Counted as an intervention if the agent was blocked.)
