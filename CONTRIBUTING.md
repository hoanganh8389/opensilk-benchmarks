# Contributing

The most valuable contribution is a **run**: follow [docs/RUNNING.md](docs/RUNNING.md), add the result JSON, and open a PR with the transcript attached (reviewed for secrets).

Other contributions:

- **New task**: `tasks/<name>/TASK.md` (requirement + HTTP contract), `PROMPT.md`, `acceptance.mjs`, and a reference fixture in `test/fixtures/` proving the acceptance script is passable.
- **Other agents**: a transcript parser for Cursor, Codex or Gemini CLI next to `tools/tokens.mjs`, with tests.
- **Methodology**: argue for changes in an issue first; they apply to future runs only.

Runs that contradict the OpenSilk target are welcome; they are the point.

`npm test` must pass. Contributions are released under the MIT License.
