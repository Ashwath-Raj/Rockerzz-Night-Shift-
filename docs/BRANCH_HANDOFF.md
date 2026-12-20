# Branch handoff · 21 December 2026

**Local main is `f79f96e0cf8b6fa17c34be9c46cab6423e8a6ec5`.** This is Ashwath’s finished development baseline. The teammate starts on `feat/teammate-handoff`. Its first commit after the baseline adds the five handoff documents only. Resolve that document commit with `git log -1 --format=%H -- HANDOFF.md` in the supplied checkout. No remote ref or pull request was changed.

[Start here](../HANDOFF.md) · [First day](FIRST_DAY_HANDOFF.md) · [Contribution and tests](ASHWATH_CONTRIBUTION_REPORT.md) · [Roadmap](TEAMMATE_ROADMAP.md)

## What was verified

The [public repository](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-) reported creation on 20 December 2026 at 09:00:12 UTC and default branch `main`. The local clone has full history. The audit compared local heads and tracking refs with live Git advertisements and the GitHub list of PRs in all states. The only PR found was [#1](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/1), open, non-draft, unmerged, from `spike/sonar-verdict` to `main`. There was no refund PR. Branches are snapshots and must be checked again before publication.

| Ref | Before locally | Live GitHub at inspection | Local disposition |
| --- | --- | --- | --- |
| `main` | `6e2cc82e1cc9e911ec7bf97e32f7d6e2fcdcf2fa` | Same | Fast-forwarded to `f79f96e`, 13 ahead |
| `milestone/refund-replay` | `f79f96e0cf8b6fa17c34be9c46cab6423e8a6ec5` | `cfe7314eec3b938b8bcef45bccd2d082dff52a34` | Keep frozen, five ahead |
| `spike/sonar-verdict` | `cd1c26cadbf81b98597e4a09ec29bfe1ae95c7ec` | Same, also PR #1 head | Experimental, superseded as a development base. Keep for PR history |
| `evidence/readiness-50c9442` | `f0e3867` at first inspection, advanced independently to `2b7817e504dd265145b95cea2ba52b367681bffa` | Absent | Preserve the separate evidence checkout unchanged |
| `codex/preserve-refund-wip` | Created locally | Absent | Unfinished snapshot `f27f13742677eed61aff01b86d60a9df45eb9807`. Reference only |
| `feat/teammate-handoff` | Created locally from the fast-forwarded main | Absent | Teammate integration target with tracked handoff docs |

The original worktree had **13 modified and five untracked files**, no staged changes and no stash. Exactly these paths were hashed, explicitly staged on the new preservation branch and checked against the hashes after the snapshot commit. See the [file inventory](ASHWATH_CONTRIBUTION_REPORT.md#preserved-working-files). Ignored credentials, model installations, private state and local runs stay outside Git. Do not merge the snapshot wholesale. Its proposed checkpoint validator rejects an actual archived Omega record.

The evidence branch diverged at `50c9442`. Its three subsequent commits `281f764`, `f0e3867` and `2b7817e` record additional measurements against that earlier release. Its PLAN, STATE and readiness narrative differ from the milestone. The baseline retains its own launch records. Compare the two histories directly without replacing either archive.

```sh
git show 2b7817e:runs/qualification/README.md
git diff --stat f79f96e f27f137
git diff f79f96e f27f137 -- engine/team.mjs
```

These optional objects travel in the local bundle. They may be absent in a GitHub-only clone. The reports here summarize the findings needed for development.

## Fast-forward record

The existing main was the exact merge base. `git rev-list --left-right --count main...milestone/refund-replay` gave **0 13** before integration. The equivalent comparison from the remote milestone gave **0 5**. After securing the draft, the local operation was `git switch main`, `git merge --ff-only milestone/refund-replay`, then `git switch -c feat/teammate-handoff`. No conflicts, invented merge commit, history edits or branch deletions. Main’s final tree is `042b710562913def45be2565b42484b9da1a2e99`. The change relative to the old main spans 76 files.

| Commit in order | Contribution | Already on remote milestone at inspection |
| --- | --- | --- |
| `25e5163` | Check analyzed main and the corresponding GitHub result | Yes |
| `7726173` | Constrain API requests and error logging after a failed gate | Yes |
| `cd1c26c` | Restrict workers, evidence paths and Tirion tools | Yes |
| `c15155d` | Add refund exploration, independent verification and Omega repair | Yes |
| `1d90d6b` | Use order plus entitlement and add the Tirion regression | Yes |
| `7a63291` | Expand seeded events and audit observed ledger effects | Yes |
| `b8ba7a1` | Add the runner, contracts and archived repair | Yes |
| `cfe7314` | Record state, schedule and recovery instructions | Yes |
| `c0ebbaa` | Require explicit campaign passes, release identity, isolation and PR evidence | No |
| `d32e10a` | Record machine blockers and recovery limits | No |
| `bc402cb` | Validate complete traces and bind PR analysis, check and revision | No |
| `50c9442` | Record checks and recovery for `bc402cb` | No |
| `f79f96e` | Record authentication diagnosis, repair rehearsal and launch hold for `50c9442` | No |

## Publication runbook for the authorized maintainer

These commands were **not executed**. Use the original checkout with the local branches above. Publication requires explicit authorization. The old push example in `runs/launch/50c9442.md` deliberately omits later work. Do not use it for this handoff.

First compare the live tips with the table. Stop on new commits, an unexpected branch, changed visibility or a changed PR. Never force an update. Run from a clean shell with normal GitHub permissions.

```sh
git status --short --branch
git remote get-url origin
git fetch origin
git ls-remote --symref origin HEAD 'refs/heads/*' 'refs/pull/*/head'
git log --oneline --reverse origin/main..main
git diff --name-status main..feat/teammate-handoff
git merge-base --is-ancestor origin/main main
git merge-base --is-ancestor origin/milestone/refund-replay milestone/refund-replay
git merge-base --is-ancestor main feat/teammate-handoff
```

At handoff the three ancestry checks exit 0, the local main range lists the 13 commits above and the final diff lists only the five handoff files. To publish **only the teammate branch** after approval, leaving remote main and the milestone untouched, run this guarded command.

```sh
test "$(git rev-parse main)" = f79f96e0cf8b6fa17c34be9c46cab6423e8a6ec5 &&
test "$(git rev-parse feat/teammate-handoff^)" = "$(git rev-parse main)" &&
test -z "$(git ls-remote --heads origin refs/heads/feat/teammate-handoff)" &&
git push --set-upstream origin refs/heads/feat/teammate-handoff:refs/heads/feat/teammate-handoff
```

An optional, separately authorized update of the historic milestone is a fast-forward to a fixed SHA.

```sh
test "$(git rev-parse origin/milestone/refund-replay)" = cfe7314eec3b938b8bcef45bccd2d082dff52a34 &&
git push origin f79f96e0cf8b6fa17c34be9c46cab6423e8a6ec5:refs/heads/milestone/refund-replay
```

**Preferred main publication path.** Publish the integration branch, review task PRs into it, then open one separately authorized draft from the integration branch into the live main. Keep it open for the candidate-specific Sonar check. GitHub CLI must be authenticated by the maintainer. Never queue automatic merge.

```sh
gh pr create --repo Ashwath-Raj/Rockerzz-Night-Shift- --draft \
  --base main --head feat/teammate-handoff \
  --title "Review ProofShift refund replay, recovery and handoff" \
  --body "Review the exact head and current main base. Require independent replay, matching SonarQube analysis and GitHub check. See HANDOFF.md for qualification status and remaining work. No release activation."
```

The spike head is already an ancestor of the baseline. Publishing a main containing it may change PR #1’s status on GitHub. Review that consequence with the owner first. There is no need to merge the spike separately. A task PR targeting `feat/teammate-handoff` cannot supply the verifier’s required main-targeting PR verdict.

**Only if explicitly instructed to publish the exact baseline directly** and repository policy, human review and required checks permit it, the non-forced command below advances old main to the milestone alone. It leaves the five documents on the teammate branch. This is an alternative to integrating that history via PR. It would change the base for any open candidate, which requires a new verdict.

```sh
git fetch origin &&
test "$(git rev-parse origin/main)" = 6e2cc82e1cc9e911ec7bf97e32f7d6e2fcdcf2fa &&
test "$(git rev-parse main)" = f79f96e0cf8b6fa17c34be9c46cab6423e8a6ec5 &&
git merge-base --is-ancestor origin/main main &&
git push origin f79f96e0cf8b6fa17c34be9c46cab6423e8a6ec5:refs/heads/main
```

After any approved main change, fetch again and run `npm run spike:sonar -- "$(git rev-parse origin/main)"`. Reconcile the local branch with the reviewed remote history before further work. Never publish the preservation or measurement branches by wildcard. Publication, PR creation, human merge, release activation and submission are separate decisions.
