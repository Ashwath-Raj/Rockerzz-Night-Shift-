# First day on ProofShift

Your integration branch is **`feat/teammate-handoff`**. Start with **A01, Omega checkpoint validation**. The [roadmap](TEAMMATE_ROADMAP.md) supersedes earlier owner assignments. The baseline already has a working replay, independent oracle and recorded repair. Your first change should protect the handoff between tools and saved state.

## 1. Get the project

Use Bash on Linux, Git, Node 24 and npm. Use **one** route. Before remote publication, the bundle is the only standalone copy of the new branch.

**A. Local handoff bundle.** Place `ProofShift.bundle` and its supplied checksum file together in an empty folder. No access to the original developer’s home directory is required.

```sh
sha256sum --check ProofShift.bundle.sha256
git bundle list-heads ./ProofShift.bundle
git clone -o handoff -b feat/teammate-handoff ./ProofShift.bundle ProofShift
cd ProofShift
git branch --unset-upstream
git remote add origin https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git
git fetch origin
```

Expect `ProofShift.bundle: OK`, six branch refs and a checkout of the teammate branch. `handoff/main` is the prepared development baseline. `origin/main` reflects the actual server. Offline, defer only the fetch. Do not pull the old remote main into the handoff branch. The bundle includes separate archival refs for measurements and incomplete work. Keep them out of the integration history.

**B. After authorized publication, fresh clone.**

```sh
git clone -b feat/teammate-handoff https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git ProofShift
cd ProofShift
```

**C. Existing clean GitHub clone after publication.** Use this if you do not already have a local teammate branch.

```sh
git status --short --branch
git fetch origin
git switch --track origin/feat/teammate-handoff
```

If the remote branch is absent, use A in a fresh directory. Preserve any local changes. Do not reset an existing checkout.

## 2. Check the baseline

```sh
git branch --show-current
git status --porcelain
git log -2 --oneline
git merge-base --is-ancestor f79f96e0cf8b6fa17c34be9c46cab6423e8a6ec5 HEAD
git diff --name-status f79f96e..HEAD
```

At initial handoff expect `feat/teammate-handoff`, empty porcelain output, the handoff documentation commit followed by `f79f96e`, ancestry exit 0 and five added Markdown files. Future reviewed changes can extend the branch. Stop to inspect unexpected history or source differences.

## 3. Read the operating rules

```sh
cat HANDOFF.md
cat docs/BRANCH_HANDOFF.md
```

Pay particular attention to **WHAT NOT TO BREAK**. The original target branch, cloud and time evidence are distinct. Confirm that PR #1 is the earlier spike before interpreting its results.

## 4. Install from the lockfile

```sh
node --version
npm --version
test -x /usr/bin/flock
npm ci
if command -v google-chrome >/dev/null; then
  export CHROME_BIN="$(command -v google-chrome)"
else
  npx playwright install chromium
fi
```

Expected Node major is 24. The audit used npm 11.19.0. No keys, Ollama, Tirion or external agent service are required for the regression suite. Browser installation needs network access unless a compatible browser is present. Keep this shell for the tests.

## 5. Establish a passing reference

```sh
npm test
npm run spike:verify
npm run --silent demo:refunds | sha256sum
git status --porcelain
```

The initial suite builds the app, passes 17 refund and 26 night tests, then runs standalone and browser checks. Expect no failed or skipped cases, a consistent sponsor archive and no tracked changes. The demo hash measured on Node 24.21.0 is `7cbdb1c365c8e2ec927846e331a3ffa6c6773f9237f45b101c3eb9deb6989536`. If a check fails, keep the output and compare tool versions before changing code. Never edit a saved receipt to make a test pass.

## 6. Follow a recorded restart and the refund incident

```sh
grep -E 'edit.accepted|worker.exit|omega.resume|verification.passed|batch.completed' runs/milestone/events.jsonl
node --input-type=module <<'NODE'
import { readFileSync } from 'node:fs'
for (const file of ['before-kill', 'checkpoint']) {
  const c = JSON.parse(readFileSync('runs/milestone/' + file + '.json', 'utf8'))
  console.log(file, c.phase, c.completedNodeIds, c.nextNodeIds)
  console.log('plan', c.state.nodes.plan.agentId, c.state.nodes.plan.id)
}
NODE
npm run --silent demo:refunds
```

Two edits precede the kill. A new worker resumes at `verify`, then completes 3,354 schedules and 107,328 boundary histories. The completed checkpoint has no pending nodes. Observe that the logical key `plan` maps to Cartographer and a generated invocation ID. The independent demonstration produces 800 cents before, 500 after and two legitimate 250-cent refunds. Run `npm run dev` to inspect the labeled browser example, then stop the dev server with Ctrl+C.

## 7. Read the audit

```sh
cat docs/ASHWATH_CONTRIBUTION_REPORT.md
cat docs/TEAMMATE_ROADMAP.md
```

Review the original repair drill, [machine hold](../runs/launch/50c9442.md) and [qualification protocol](qualification.md). Keep the historical observations with their measured revisions. The existing suite passed even on a draft that rejected genuine Omega IDs.

## 8. Select A01

Use `runs/milestone/before-kill.json` and `runs/milestone/checkpoint.json` as **read-only** fixtures. Begin by testing the actual node shape, ownership and dependency order. Cover a failed tool with a successful-looking message, unknown decision, unexpected input, missing dependency and inconsistent final output. Reject these before any subsequent action. Do not use a model or regenerate the historic drill to get started.

Optional bundle-only comparison is `git diff f79f96e f27f137 -- engine/team.mjs`. The validator in that snapshot mistakes a runtime ID for a graph key. Avoid importing the whole patch. The task is fully defined without that snapshot.

## 9. Create a focused branch

```sh
git switch feat/teammate-handoff
git switch -c feat/omega-checkpoint-validation
git status --short --branch
```

Expect the new branch to be clean and based on the reviewed handoff tip. If returning later after other PRs land, fetch and fast-forward the integration branch first.

## 10. Implement and test independently

Use Tirion as the primary development tool and preserve evidence of its real work. Start with `tests/night/team.test.mjs` and `engine/team.mjs`. Touch callers only as needed. Keep the oracle and historical records unchanged. Run the following after adding the tests and implementation.

```sh
node --test tests/night/team.test.mjs
npm run test:night
npm test
npm run spike:verify
git diff --check
git status --short
git add -- engine/team.mjs tests/night/team.test.mjs
git diff --cached --check
git diff --cached --stat
```

Review and explicitly stage any necessary caller changes as well. Require both historical positive cases, the new negative cases, the existing suite and archive verifier to pass. After reviewing the staged patch, commit locally with `git commit -m "Validate Omega checkpoints before dispatch and restore"`.

## 11. Submit for review when authorized

Until the maintainer publishes the integration branch and grants permission for external writes, keep commits local. Once authorized, confirm the GitHub branch exists and contains the expected handoff. If it moved, reconcile the work with its owner before proceeding. Use an authenticated GitHub CLI or the equivalent GitHub UI.

```sh
git fetch origin
git merge-base --is-ancestor origin/feat/teammate-handoff HEAD &&
git push --set-upstream origin feat/omega-checkpoint-validation
```

After the push succeeds and PR creation is authorized, open the focused draft.

```sh
gh pr create --repo Ashwath-Raj/Rockerzz-Night-Shift- --draft \
  --base feat/teammate-handoff --head feat/omega-checkpoint-validation \
  --title "Validate Omega checkpoint ownership and completion" \
  --body "A01. Review genuine checkpoint compatibility, rejected mutations, preserved tool evidence and test results. No publication or activation logic."
```

Attach the actual commands, results and failure examples to your review. The later integrated refund PR into `main` is a separate operation. Leave all merges, release activation, qualification launches and final submission under explicit human control.
