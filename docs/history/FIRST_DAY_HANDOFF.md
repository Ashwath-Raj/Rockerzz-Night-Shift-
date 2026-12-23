# First day on ProofShift

**Start from the public default branch, `main`.** The first unfinished P0 task is **A01, Omega checkpoint validation**. Preserve the existing replay, independent oracle and recorded repair. No separate integration checkout, private archive, token or local draft is needed.

## 1. Clone or update the project

Use Bash on Linux with Git, Node 24 and npm. For a fresh clone run

```sh
git clone https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-.git
cd Rockerzz-Night-Shift-
git switch main
git pull --ff-only origin main
```

For an existing clone, check `git status --short --branch` and `git remote get-url origin`. Preserve local changes before switching. With a clean checkout and the same remote, run

```sh
git fetch origin
git switch main
git pull --ff-only origin main
```

If fast-forward fails, inspect the divergent history with Ashwath. Do not reset or force anything.

## 2. Check the baseline

```sh
git branch --show-current
git status --porcelain
git log -3 --oneline
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)"
git merge-base --is-ancestor f79f96e0cf8b6fa17c34be9c46cab6423e8a6ec5 HEAD
git merge-base --is-ancestor 4099acb103a2f807ba5130429f73e30793b13d8e HEAD
```

Expect `main`, empty porcelain output, matching local and remote tips and both ancestry checks exiting 0. Later reviewed work can extend this history. The completed implementation and handoff are already included.

## 3. Read the operating rules

```sh
cat docs/history/HANDOFF.md
cat docs/history/ASHWATH_CONTRIBUTION_REPORT.md
cat docs/history/TEAMMATE_ROADMAP.md
cat docs/history/FIRST_DAY_HANDOFF.md
cat docs/history/STATE.md
cat docs/history/PLAN.md
```

Start with **WHAT NOT TO BREAK**. Use the [branch history and review procedure](BRANCH_HANDOFF.md) to distinguish the historical spike from the PR for your task.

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

## 7. Check the audit before choosing work

Use the [contribution report](ASHWATH_CONTRIBUTION_REPORT.md) to identify completed work and the [roadmap](TEAMMATE_ROADMAP.md) to select only unfinished work. Review the original repair drill, [machine hold](../../runs/launch/50c9442.md) and [qualification protocol](../qualification.md). Keep the historical observations with their measured revisions. The existing suite passed even on a draft that rejected genuine Omega IDs.

## 8. Select A01

Use `runs/milestone/before-kill.json` and `runs/milestone/checkpoint.json` as **read-only** fixtures. Begin by testing the actual node shape, ownership and dependency order. Cover a failed tool with a successful-looking message, unknown decision, unexpected input, missing dependency and inconsistent final output. Reject these before any subsequent action. Do not use a model or regenerate the historic drill to get started.

The local preservation snapshot is excluded. Its validator mistakes a runtime ID for a graph key. The archived records above and the [file inventory](ASHWATH_CONTRIBUTION_REPORT.md#preserved-working-files) give you the context needed for A01.

## 9. Create a focused branch

```sh
git switch main
git pull --ff-only origin main
git switch -c feat/omega-checkpoint-validation
git status --short --branch
```

Expect the new branch to be clean and based on the latest reviewed main. Keep one task in progress.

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

## 11. Open a PR into main and wait for review

With repository write access, fetch the latest GitHub state and verify that your branch still contains the current main. If main changed, review the difference with Ashwath and rerun the affected checks before pushing.

```sh
git fetch origin
git merge-base --is-ancestor origin/main HEAD &&
git push --set-upstream origin feat/omega-checkpoint-validation
```

After the push succeeds, open a draft into `main` using the GitHub UI or an authenticated GitHub CLI.

```sh
gh pr create --repo Ashwath-Raj/Rockerzz-Night-Shift- --draft \
  --base main --head feat/omega-checkpoint-validation \
  --title "Validate Omega checkpoint ownership and completion" \
  --body "A01. Review genuine checkpoint compatibility, rejected mutations and preserved tool evidence."
```

Add the actual test commands, results, failure examples and check links. Mark it ready for review and request Ashwath’s review. Ashwath inspects the diff, independently verifies the tests and evidence, requests any fixes and decides whether to approve and merge. Never enable automatic merge.

Once Ashwath has merged the PR, run

```sh
git switch main
git pull --ff-only origin main
git status --short --branch
```

Only then choose the next unfinished task and branch from that updated main. Final review, qualification and submission follow the implementation work.
