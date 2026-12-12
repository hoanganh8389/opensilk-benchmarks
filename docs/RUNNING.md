# Running a benchmark

## Automated (SilkBench harness)

```bash
export ANTHROPIC_API_KEY=...            # a clean profile has no login; the key is read from the environment only
npm run bench -- --task pos-simple --arm baseline --run 1 --profile windows-dev
npm run bench -- --task pos-simple --arm opensilk --run 1 --profile windows-dev [--kit-dir ../opensilk-erp-kit]
npm run bench -- --task pos-simple --arm opensilk-core --run 1 --profile linux-ref --core-dir ../open-silk
npm run bench -- --task pos-simple --arm opensilk --run 1 --profile windows-dev --dry-run   # the plan and the exact prompt, nothing runs
```

One run = one cohort of one task. `tools/run.mjs`:

1. makes a fresh folder `<workdir>/<task>/<profile>/<arm>-<run>/app` (default workdir `../osb-runs`) with `TASK.md` and `acceptance.mjs`, and sets up the cohort (kit + skill for `opensilk`, a built core for `opensilk-core`);
2. runs `claude -p` with the cohort's prompt from `PROMPT.md`, `--model claude-sonnet-5-5` (override with `--model`), a known `--session-id`, `--permission-mode bypassPermissions`, and `CLAUDE_CONFIG_DIR` set to a fresh folder — no user CLAUDE.md, memory or settings — killed at the task's time limit;
3. starts the app with `npm start` on a free `PORT`, runs the acceptance script, stops the app;
4. counts tokens from that run's own transcript (kept in the run folder, not in the repo) and writes `results/<task>/<profile>/<arm>-<run>.json` (never overwritten). A Windows native crash (`3221226505`) is recorded as `invalid` with its reason.

**Safety:** the agent runs with `bypassPermissions` inside the run folder. Run the harness in a throwaway VM or container (`linux-ref`: Docker `node:24.15.0-bookworm`) or under a throwaway Windows user — never on a machine with secrets or production data. Persistence is still checked by hand (restart the app, data still there). Then `npm test && npm run report`.

`--fake-agent <dir>` copies a ready app instead of running an agent: a harness self-test only, never a benchmark result (the receipt says so).

### Library Impact

```bash
node tools/experiment.mjs check
node tools/experiment.mjs layers --library-dir ../bizcity-platform/library --release <core version>   # which treatments have content today
node tools/experiment.mjs plan --task stock-transfer-in-transit --seed 20261212
npm run bench -- --task stock-transfer-in-transit --arm opensilk-core --treatment LI-2 --run 1 --profile linux-ref \
  --core-dir ../open-silk --library-dir ../bizcity-platform/library --release <core version> --dry-run
```

Without `--dry-run` the harness stops until `experiments/library-impact.json` is locked.

## By hand

One run = one arm of one task, in a fresh agent session. Repeat until each arm has at least 5 passing runs.

## 1. Prepare a clean folder

```bash
mkdir -p ~/osb/crm-contacts/baseline-1 && cd ~/osb/crm-contacts/baseline-1
cp <this-repo>/tasks/crm-contacts/TASK.md <this-repo>/tasks/crm-contacts/acceptance.mjs .
git init -q && git add -A && git commit -qm start
```

`opensilk` arm: also clone the kit next to it and install its skill:

```bash
git clone https://github.com/hoanganh8389/opensilk-crm-kit.git ../opensilk-crm-kit
node ../opensilk-crm-kit/tools/opensilk.mjs install-skill --project .
```

## 2. Run the agent

Start the agent in the folder with a clean profile (no user-level CLAUDE.md, AGENTS.md or memory). Paste the prompt from `tasks/<task>/PROMPT.md`. Answer only with the allowed answers listed there; count anything else as an intervention.

## 3. Accept

Start the app as its README says, then:

```bash
node acceptance.mjs --base http://localhost:<port>
```

Restart the app and run it again (persistence).

## 4. Count tokens

Claude Code stores the transcript in `~/.claude/projects/<folder-slug>/<session-id>.jsonl`:

```bash
node <this-repo>/tools/tokens.mjs --latest ~/.claude/projects/<folder-slug> --json > tokens.json
```

## 5. Record

Create `results/<task>/<arm>-<n>.json` (schema: [`results/schema.json`](../results/schema.json)), paste the `tokens.json` object into `tokens`, then:

```bash
npm test && npm run report
```

Commit the result file and the regenerated BENCHMARKS.md. Keep the transcript; attach it to the PR (it may contain local paths — review before sharing).
