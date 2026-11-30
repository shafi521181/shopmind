# AI-2C.3 admin test stability

Vitest 3.2.4. The admin config runs files one at a time: `fileParallelism: false`, `maxWorkers: 1`, `sequence.concurrent: false`. The default 5 second test timeout was not raised globally.

## Earlier parallel failures

During AI-2C.2, a parallel full suite timed out four tests at 5 seconds. Each of those files passed when run alone. That pattern fits CPU contention while many files transform together, not four separate product defects.

## This checkpoint

Serial full suite, first run: 127 passed, 2 failed, 129 total, 238.76s.

Both failures were in `src/components/shell/Sidebar.test.tsx` and both were 5 second timeouts:

- "renders the 17 approved groups for Admin and auto-opens only the active group" — reported around 6.8s
- "toggles groups, keeps gaps out of navigation and persists expansion for the session" — reported around 7.5s

The same file run alone, before any timeout change would have been required for these durations, finished those two tests in 4.3s and 2.8s. 12 passed. The suite load pushed the full-shell renders past 5 seconds.

`navigation.test.ts` (43 tests, including the route-ownership case at 1.5s) and `m7-operations.test.tsx` (4 tests) passed inside the serial suite. They were among the files that had timed out under parallel load.

## Change

`Sidebar.test.tsx` sets a 15 second timeout on that describe only. 15 seconds covers the measured 7.5 second suite duration. No other file's timeout was changed.

Second serial full suite, after that change: 33 files passed, 129 tests passed, 91.43s, exit 0.

That is one clean repeat. It does not prove the suite cannot time out again if the machine is under heavier load.

## Status

PASS for the serial suite after the measured sidebar timeout. The parallel configuration is not the acceptance configuration.
