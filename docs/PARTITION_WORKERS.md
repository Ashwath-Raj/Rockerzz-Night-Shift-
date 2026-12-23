# Rehearse bounded partition workers locally

Use Node.js 24.21.0 on Linux, Windows through WSL2, or macOS through the project Linux VM. The rehearsal needs no model credentials.

```bash
npm ci --ignore-scripts
npm run workers -- run 2
node --test tests/night/partition-pool.test.mjs
```

The first command launches two independent OS processes and runs the real boundary partition replays. The rehearsal prints its ID before work starts. For an interrupted rehearsal, use the same clean checkout and `npm run workers -- resume RUN_ID`. Its Git-ignored archive is under `.proofshift/partition-workers/`.

Workers receive a partition and a per-attempt lease over inherited IPC. The coordinator owns all writes. It validates a staged receipt before reuse and commits verified partitions through the existing Omega audit path. An exited worker or a lost lease consumes a durable attempt. Work is retried with backoff. The test kills a real worker, observes reassignment to a different PID, and verifies two partition commits on recovery. Each run also checks the source revision, dependency bytes, Node version and worker count before resuming.

The rehearsal checks local multiprocess coordination and never marks a run as qualified. Normal agent and qualification commands continue to use their existing executor. Authenticated remote transport, host admission and a shared durable coordinator remain separate work.

## Run one actual Omega campaign

```bash
npm run workers -- campaign 2
npm run platform:evidence -- index-worker RUN_ID
```

Omega executes the usual campaign graph and saves its checkpoint and tool receipts under the rehearsal. A deterministic local rule chooses the investigation family without invoking a model. The local worker coordinator launches real processes which register over inherited IPC, send heartbeats and complete disjoint refund partitions. The **Workers** page displays the saved activity, receipts and checkpoints. A separate control token can request a persistent stop for an open rehearsal. A stopped run stays stopped and the original records remain available for review.
