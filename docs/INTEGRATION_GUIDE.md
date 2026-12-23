# Connect saved evidence to Moth

Run these commands from the repository root with Node.js 24.21.0. The published extract path works from a fresh clone. It uses existing records and needs no model or provider credentials.

```sh
npm ci --ignore-scripts
npm run evidence
npm run platform:evidence -- index --public
npm run platform:evidence -- search simulated refund histories
```

To index an existing local run, replace `RUN_ID` with its ID. The operator needs the complete archive in its original evidence layout and the Git commit available in the clone. For native Windows imports of local archives, set `GIT_BIN` to the full path of `git.exe` as described in the [configuration reference](CONFIGURATION.md). Import accepts verified closed repairs under `.proofshift/repairs/` and verified closed qualifications under `runs/local/`. On Unix, use `chmod 700 .proofshift` if the directory was previously created with broader permissions.

```sh
npm run platform:evidence -- index RUN_ID
npm run platform:evidence -- search duplicate refund
```

Use `npm run platform:evidence -- index-worker RUN_ID` to read a closed worker rehearsal from `.proofshift/partition-workers/`. Its committed receipts are checked through the existing frontier verifier. Search `worker verified` with that run ID to inspect cited worker evidence. No index command starts a run. Repeat an import to reuse its snapshot if the evidence is identical.

## Local API

Start the search-enabled workbench using the [deployment guide](DEPLOYMENT_GUIDE.md). Use `GET /api/platform/evidence?q=duplicate+refund` with the operator token in the Authorization header. Optional `run` and `revision` filters take a full run ID or full 40-character Git SHA. Results identify the run, revision, scope, source reference, original observation time and snapshot digest. Related records include up to two link hops. A same-revision link describes a shared source revision.

HTTP 400 indicates invalid filters or terms, 401 a missing or incorrect token, 403 a nonlocal client, and 503 a missing token configuration or index. The response is never cached. See the [security model](SECURITY_MODEL.md) for the trust boundary.

### Optional Neo4j boundary

The local workbench queries SQLite. To mirror a verified content-addressed snapshot, pass its ID and a configured driver session to `mirrorSnapshot(index, id, session)` from `engine/platform/neo4j-adapter.mjs`. Apply the exported `neo4jConstraints` in the destination database before writing. The adapter verifies the SQLite graph digest, carries node citations and revision links, and uses parameterized merges in one managed write transaction. Close the session in the caller. The adapter test exercises its transaction boundary; a live Neo4j endpoint was not configured. [Neo4j transaction API](https://neo4j.com/docs/javascript-manual/current/transactions/) · [Cypher merge and constraints](https://neo4j.com/docs/cypher-manual/current/clauses/merge/)
