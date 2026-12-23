# ProofShift team handoff

The consolidated checkout brings together persistent Moth evidence search, assigned local approvals, reviewed local rollback, worker recovery and a Stripe sandbox reconciliation adapter. The baseline and evidence notes identify which pieces were exercised. [Implementation traceability](FEATURE_IMPLEMENTATION_TRACEABILITY.md) · [Verification](TEST_EVIDENCE.md)

## Try the workbench on Windows, macOS or Linux

Use Git and Node.js 24.21.0. Use GitHub `main` after the consolidation PR merges. Reviewers can use the PR head before that point.

```sh
git clone --branch main --single-branch https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git ProofShift
cd ProofShift
npm ci --ignore-scripts
npm run evidence
npm run platform:evidence -- index --public
npm run build
```

[Configure the local token and start the workbench](DEPLOYMENT_GUIDE.md). Search for `simulated refund histories` and follow the cited result. This uses the historical archive and requires no Gemini key.

## Run the other checks

- [Worker rehearsal](PARTITION_WORKERS.md) covers a two-process refund partition run and recovery after a worker is killed. The worker command uses Linux, including WSL2 and the macOS Linux VM.
- [Local review and rollback](LOCAL_EVOLUTION.md) covers reviewer enrollment, exact candidate decisions and versioned admission. Use a private local test store.
- [Stripe sandbox](STRIPE_SANDBOX.md) covers offline adapter tests and verification using an authorized sandbox account.
- [Recording and qualification](RECORDING.md) describes the separate hosted repair recording workflow. [Qualification protocol](qualification.md) applies when a new qualification is explicitly approved.

Keep private archives, tokens and provider credentials local. Share the tested commit, command, OS, result, and any sanitized logs needed to reproduce a finding. Escalate failed checks with the exact source citation or test name.
