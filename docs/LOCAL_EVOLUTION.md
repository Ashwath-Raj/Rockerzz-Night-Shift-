# Run the developer approval workflow locally

Use Node.js 24.21.0 in a dedicated ProofShift checkout. The workflow uses an owner-only SQLite database under `.proofshift/evolution/`. It controls an opt-in refund search command on that computer. The normal repair, workbench, and qualification commands use their original settings.

## Initialize a local store

These commands generate a signing key and a synthetic evaluator input. The private key and evaluator input stay under the Git-ignored `.proofshift` directory. Use a trusted single-user machine. For an independent evaluation, a different authorized operator should supply an unseen dataset before initialization. These illustrative cases are suitable for a functional rehearsal.

```bash
umask 077
mkdir -p .proofshift/evolution-input
npm run evolution -- keygen .proofshift/evolution-input/reviewer.pem .proofshift/evolution-input/reviewer.pub
cat > .proofshift/evolution-input/holdout.json <<'JSON'
{"schema":1,"generation":"demo-v1","budget":12,"cases":[{"family":"alpha","left":250,"right":500},{"family":"beta","left":120,"right":240}]}
JSON
npm run evolution -- init owner/refunds local-demo maintainer \
  .proofshift/evolution-input/reviewer.pub .proofshift/evolution-input/holdout.json
npm run evolution -- admit shift-before
npm run evolution -- search shift-before
```

## Compare, review and admit

The initial shift pins the existing priority. Compare a single configuration change against that baseline. Both sides use the same input and exploration limit. The evaluator checks whether each side reproduces the duplicate and whether the repaired ledger passes. A mandatory regression holds the candidate. Cases and the evaluator source are fingerprinted. Three distinct submissions share the pinned holdout's budget.

```bash
npm run evolution -- evaluate lost-first lost .proofshift/evolution-input/holdout.json
```

Inspect the candidate ID and per-case counts. Replace `CANDIDATE_DIGEST` with the printed digest. A signed approval becomes eligible for the next admission. The approval command leaves the current release pointer unchanged.

```bash
npm run evolution -- decide CANDIDATE_DIGEST approve maintainer review-one \
  .proofshift/evolution-input/reviewer.pem
npm run evolution -- admit shift-after review-one
npm run evolution -- search shift-after
npm run evolution -- resume shift-before
npm run evolution -- status
npm run evolution -- audit
```

The restarted old shift keeps its original release. To retry an admission that may already have committed, repeat the exact shift ID and decision ID. The store returns the original receipt.

Use `npm run evolution -- pause` to stop local admissions and pinned searches. `npm run evolution -- clear-pause` lifts the pause. `npm run evolution -- revoke maintainer` disables the configured review key. Restriction changes invalidate earlier authorization generations. The local machine owner administers these operations.

## Boundaries

The checkout and local OS account are trusted. The key identifies an explicitly configured reviewer in this local store. Shared identity, separately deployed signing and evaluation services, protected repository merge ingestion, isolated multi-host execution, and centralized emergency enforcement require further integration. The local store accepts only reviewed configuration changes on its pinned source revision. It does not merge Git branches or publish deployments. The main [implementation audit](IMPLEMENTATION_AUDIT.md) tracks the remaining design work.

## Queue a candidate for an assigned reviewer

The OS owner can enroll a reviewer using their public key. Enrollment grants local authority to sign decisions on assigned candidates. Retain the signing key on the reviewer's trusted machine. For a local rehearsal the existing `maintainer` key works without enrollment.

```bash
npm run evolution -- review-add teammate .proofshift/evolution-input/teammate.pub
npm run evolution -- review-request review-one CANDIDATE_DIGEST maintainer
npm run evolution -- review-queue
```

Inspect the candidate and evaluation from the queue. The reviewer writes a short rationale to a private file. Record an `approve`, `reject` or `revise` decision using the assigned key.

```bash
umask 077
printf '%s\n' 'Reviewed the pinned candidate and paired replay results.' > .proofshift/evolution-input/rationale.txt
npm run evolution -- decide CANDIDATE_DIGEST approve maintainer decision-one \
  .proofshift/evolution-input/reviewer.pem .proofshift/evolution-input/rationale.txt
npm run evolution -- review-queue
npm run evolution -- admit shift-reviewed decision-one
```

The signed receipt binds the assigned reviewer, review request, exact source, candidate, evaluation, authorization generation, outcome and rationale. The assignment expires after one day. An approval can be admitted for 15 minutes or until the request expires, whichever comes first. Rejection or a revision request blocks activation of that candidate. Evaluate a new proposal for reconsideration. The queue retains the latest outcome and `npm run evolution -- audit` shows recorded transitions. Existing unqueued local rehearsals still use the original command flow. The local OS account remains the administrator and there is no shared sign-in service.

## Restore a prior local release

Use the digest of a previously activated release in the same store. `npm run evolution -- status` shows the current digest, and `npm run evolution -- audit` shows recent admissions. A rollback is a new candidate on the current parent with the older configuration. It uses the pinned source revision and holdout, counts against the same evaluation budget, and must pass every protected case within the same per-case limit. Its comparison can show higher search cost than the current release. The stored result preserves both sets of counts.

```bash
npm run evolution -- evaluate-rollback restore-one HISTORICAL_DIGEST .proofshift/evolution-input/holdout.json
npm run evolution -- review-request restore-review ROLLBACK_CANDIDATE maintainer
npm run evolution -- decide ROLLBACK_CANDIDATE approve maintainer restore-decision \
  .proofshift/evolution-input/reviewer.pem .proofshift/evolution-input/rationale.txt
npm run evolution -- admit shift-restored restore-decision
```

Replace `ROLLBACK_CANDIDATE` with the digest printed by the first command. Review the paired results before approving. A successful admission creates a higher release version and preserves the configuration pinned to older shifts. `npm run evolution -- pause` can suspend admissions and resumed work while an incident is being investigated.

## Review from the workbench

Initialize and evaluate through the commands above. Configure distinct evidence and control tokens in `.env.local`. Open **Evolution**, load saved records with the evidence token, then use the control token to enroll reviewer public keys, assign a candidate, apply an emergency hold, revoke access, or admit an eligible release.

The reviewer creates a signed envelope on their local machine using their private key and rationale file.

```bash
npm run -s evolution -- sign-review CANDIDATE_DIGEST approve REVIEWER DECISION_ID PRIVATE_KEY RATIONALE_FILE
```

Copy the JSON envelope into **Submit a signed review**. The signing key remains with the reviewer. The store verifies the envelope, assignment, expiry, candidate bytes, revision, and authorization generation before recording a decision. The **Admit an approved release** action only accepts assigned signed approvals.

To bind a saved Omega worker campaign to the candidate, use the exact source checkout that produced it and index the worker archive first.

```bash
npm run evolution -- evaluate-linked investigation-one lost PATH_TO_PRIVATE_HOLDOUT RUN_ID SNAPSHOT_DIGEST
```

The paired evaluator still supplies the eligibility result. The candidate digest also binds the worker snapshot at the same source revision. The release controller verifies the original archive and its SQLite snapshot again while checking the signed review and on admission. Removing or altering the archive holds a linked candidate.
