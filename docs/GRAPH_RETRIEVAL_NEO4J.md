# Persistent graph retrieval in Moth

Moth can read the private SQLite evidence index or a Neo4j mirror. The HTTP workbench uses a shared backend contract for metadata, exact nodes, search, direct neighbors, bounded traversal and cross-run evidence. Neo4j is the default when configured. The browser labels the backend and exposes SQLite as an explicit alternative. An unreachable Neo4j service returns a retrieval error without switching or reporting empty evidence.

## Configure and index

Use an authorized user and a dedicated test database. Add the following settings to the Git-ignored root `.env.local`. Read and write clients can use different credentials. The workbench account needs read permission on the evidence graph. Schema initialization, import and ancestry commands require the appropriate write permissions. Remote connections must use a TLS-verified URI.

```dotenv
PROOFSHIFT_NEO4J_URI=bolt://127.0.0.1:7687
PROOFSHIFT_NEO4J_USER=
PROOFSHIFT_NEO4J_PASSWORD=
PROOFSHIFT_NEO4J_DATABASE=neo4j
```

```sh
npm ci --ignore-scripts
npm run platform:evidence -- index --public
npm run graph:neo4j -- init
npm run graph:neo4j -- mirror SNAPSHOT
npm run graph:neo4j -- snapshot SNAPSHOT
npm run graph:neo4j -- search simulated refund histories
npm run graph:neo4j -- node SNAPSHOT qualification-result
npm run graph:neo4j -- graph SNAPSHOT qualification-result
```

Use the snapshot ID printed by the index command. Repeat with a saved verified worker rehearsal or verified repair. Mirror both source snapshots before recording Git lineage using the full source revisions.

```sh
npm run platform:evidence -- index-worker RUN_ID
npm run graph:neo4j -- mirror WORKER_SNAPSHOT
npm run graph:neo4j -- lineage ANCESTOR_SHA DESCENDANT_SHA
npm run graph:neo4j -- cross SNAPSHOT qualification-result revision-lineage
npm run build
npm run platform:preview
```

The lineage command requires the source Git objects and verifies ancestry in the current checkout. Use the Moth search form to select **Neo4j**, find a record, open **Related evidence** and select **Verified Git ancestry**. Follow the linked run and compare its own snapshot, revision and citation. The existing qualification and new worker rehearsal are independently dated sources.

## Guarantees and limits

- Import reads a verified immutable SQLite snapshot. Neo4j constraints key each snapshot, source revision and scoped evidence node. One transaction imports its nodes and edges and compares the resulting graph with the SQLite source. A conflicting citation, duplicate record or missing or extra edge aborts the write. Reapplying the same snapshot is idempotent.
- Neo4j lookups use authorized caller-owned sessions and managed read transactions. Query values are parameters. Search accepts up to twelve distinct terms, pages of at most twenty results and offsets up to 1,000. Traversal is capped at three hops and twelve neighbor expansions. Filters include exact run, revision, scope, kind and worker PID.
- Edges preserve recorded repair-to-test and worker partition history. Cross-run queries use a shared pinned revision, a verified failure family or persisted Git ancestry. A shared failure family describes two comparable observations. Each returned finding retains its original source reference and source revision.
- SQLite searches current indexed snapshots. Neo4j searches the immutable snapshots an operator explicitly mirrored, including history. Neo4j alone stores the explicitly verified Git ancestry edges. That distinction can produce different result sets. The verified worker rehearsal graph retains its original digest across this change.
- The mirror is opt-in. It transfers only snapshots explicitly selected by the operator. Mirror private evidence only into a database authorized to store that evidence. [Neo4j managed transactions](https://neo4j.com/docs/javascript-manual/current/transactions/) · [Cypher constraints and MERGE](https://neo4j.com/docs/cypher-manual/current/clauses/merge/)

## Verification

The local integration uses Neo4j Community 5.26.19 bound to loopback. The archived qualification snapshot `5cad8b6942be5ff4b84709c60a3814a4f6b3c2054163de0cf8624b681545867c` imported 451 nodes and 450 relationships. A verified worker rehearsal `smoke-4uy8A3` at `7cb082f9a786771d2b9564fa11ad5fc40c88dde7` imported 11 nodes and 16 relationships. The live test compared Neo4j results with SQLite, verified citations and pagination, followed real Git ancestry, repeated the import and checked failure rollback.

```sh
node --env-file=.env.local tests/neo4j-live.mjs QUALIFICATION_SNAPSHOT WORKER_SNAPSHOT
npm test
```

The standalone test intentionally writes to its configured **test** graph. The tests in `tests/night/neo4j-adapter.test.mjs` use an explicitly mocked driver for parameter binding, bounded requests and service failure behavior. The full Chromium suite runs SQLite by default; the live Neo4j path was exercised separately.

A Chromium run opened Moth against the live Neo4j test database before and after restarting both the app and database. The same qualification finding and cross-revision worker link retained their citations. While Neo4j was stopped, Moth showed the backend error and returned the same archived finding only after SQLite was selected explicitly. The full local suite passed 25 refund and 244 night tests, plus the responsive Chromium checks. The dependency audit found zero known production dependency advisories.
