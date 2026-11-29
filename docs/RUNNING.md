# Running a benchmark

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
