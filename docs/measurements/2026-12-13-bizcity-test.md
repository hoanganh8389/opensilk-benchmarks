# Measurement: `bizcity-test` vs the native test command (2026-12-13)

<!-- [2026-12-13 10:03 PM Johnny Chu - Chu Hoàng Anh] PHASE-007 ATR-06 — số đo bizcity-test so với lệnh gốc -->

This is **not** a SilkBench result and says nothing about AI tokens. It measures wall time of one test suite on one shared developer machine. Two runner repetitions per setting: do not quote it as a general speed-up.

## Protocol

| Item | Value |
|---|---|
| Suite | `packages/platform/test/*.test.mjs` of open-silk: 180 files, 955 cases, `node:test`, real PostgreSQL |
| Code | open-silk branch `feat/atr-hardening` at `ad4cb952` (merged later), plus a container-only commit adding `bizcity.test.json` |
| Runtime | `node:22` container, 4 CPUs, 6 GB; `postgres:16-alpine` container, 4 CPUs, 3 GB; 16-CPU Windows host with other containers running |
| Native | `node --test --test-concurrency=1` |
| Runner | `bizcity-test run --workers N`, one file per batch, 6 files that create server-wide roles run alone, one warm-up batch |
| Config | `database.env = BATCH_DATABASE_URL` (these tests create their own databases from `TEST_DATABASE_URL`); 12 files with environment skips declared |
| Order | alternating by repetition |

```bash
measure() { # label cmd...
  label=$1; shift
  : > /tmp/mem; ( while true; do cat /sys/fs/cgroup/memory.current >> /tmp/mem; sleep 0.5; done ) & s=$!
  c0=$(awk '/^usage_usec/{print $2}' /sys/fs/cgroup/cpu.stat); t0=$(date +%s%3N)
  "$@" >/out/$label.log 2>&1; rc=$?
  t1=$(date +%s%3N); c1=$(awk '/^usage_usec/{print $2}' /sys/fs/cgroup/cpu.stat); kill $s 2>/dev/null; wait $s 2>/dev/null
  peak=$(sort -n /tmp/mem | tail -1)
  sum=$(grep -hE '^# (tests|pass|fail|skipped|cancelled)|^(PASS|FAIL|BLOCKED|ERROR|UNKNOWN|TIMEOUT)' /out/$label.log | tr '\n' ' ')
  echo "$label exit=$rc wall_s=$(( (t1-t0)/1000 )) cpu_s=$(( (c1-c0)/1000000 )) peak_mb=$(( peak/1048576 )) | $sum" | tee -a /out/results.txt
}
```

## Results (all runner runs below are PASS, full)

| Setting | Runs | Wall s (all) | Median wall s | Median CPU s | Median peak MB (test container) |
|---|---|---|---|---|---|
| native | 5 | 586, 630, 644, 660, 666 | 644 | 336 | 996 |
| 1 worker | 2 | 654, 770 | 712 | 354 | 1066 |
| 2 workers | 2 | 316, 375 | 346 | 330 | 1127 |
| 4 workers | 2 | 288, 304 | 296 | 458 | 1283 |

Against the native median: 1 worker is about 10% slower, 2 workers about 1.9× faster, 4 workers about 2.2× faster. Going from 2 to 4 workers gained little and used about 40% more CPU time.

Case counts: native 944 passed + 11 skipped = 955; runner 943 passed + 12 skipped = 955. The extra skip is a test that skips itself when `TEST_DB_SUFFIX` is set, which the runner always does.

| Runner run | run_id |
|---|---|
| 1 worker | `20261213T141716027Z-6ebc1a407103c596`, `20261213T144011739Z-ebb39cd9775a3157` |
| 2 workers | `20261213T143006170Z-780397e6c4f66fce`, `20261213T145106316Z-4e2c8d49f9a3641a` |
| 4 workers | `20261213T143523075Z-2bb6850ff07d6cde`, `20261213T145722171Z-b303ae99e9969bdb` |

The evidence folders stay on the maintainer's machine (local only; CI was not running).

## Failed and discarded runs

- First series: all six runner runs **FAIL** (940 passed, 3 failed, 12 skipped) in `migrate.test.mjs`, while native passed. Cause: the measurement config exported the batch database as `DATABASE_URL`, and that test uses `DATABASE_URL ??= …`. Wall seconds, for the record: 1 worker 820 / 664, 2 workers 317 / 408, 4 workers 323 / 252.
- Two later attempts did not start because of errors in the measurement script; no test ran.

## Not measured

Disk use, PostgreSQL memory and CPU, AI token cost, Vitest suites, and any application with more than one business module: **UNKNOWN**.
