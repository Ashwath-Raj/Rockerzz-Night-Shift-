# Branch consolidation

Audited 23 December 2026 before the submission changes. The inventory covered 18 local branches, 31 remote branches and PRs #1 through #32 at the time of the fetch.

| Branch family | Finding | Consolidation |
| --- | --- | --- |
| PRs #27–#32 and their local counterparts | The evidence index, signed local reviews, rollback, partition pool and Stripe reconciliation commits are ancestors of PR #32. | Started the submission branch at the exact PR #32 head. |
| Teammate `task/*` branches, PRs #1–#26, and older reconciliation, spike and recording branches | Teammate feature and recording code had reached `main`. The named remote critical-fixes branch below moved one commit after its original PR. | Retained the teammate branch names and existing implementation. |
| `origin/codex/critical-fixes-20261221` at `44210414de3cd7980897d4b94d5bcc2d65f7dffd` | Contains a distinct historical qualification handoff. | Merged the branch and archived its handoff under [history](history/QUALIFICATION_HANDOFF_2026-12-21.md). |
| Local `codex/preserve-refund-wip` at `f27f13742677eed61aff01b86d60a9df45eb9807` | An older draft of boundaries, review, verification, persistence and operator controls. Current versions already cover most of the draft. The draft's campaign-stop behavior was still useful. | Adapted operator stop to the current append-only evidence and worker lease mechanisms. Retained the original unique draft. |
| Local `evidence/readiness-50c9442` at `2b7817e504dd265145b95cea2ba52b367681bffa` | Unique dated measurements are tied to the retired `50c9442` release. No new feature commits. | Retained the worktree and historical receipts. They provide no qualification credit to the combined release. |

Cleanup is conditional on the corresponding branch tip being reachable from verified `main`. The [branch cleanup record](#redundant-remote-refs) gives the original tips so every confirmed deletion can be matched to its preserved commit. Existing local worktrees can retain their branches for private archived evidence.

## Redundant remote refs

| Branch | Original SHA |
| --- | --- |
| `codex/critical-fixes-20261221` | `44210414de3cd7980897d4b94d5bcc2d65f7dffd` |
| `codex/hosted-repair-handoff` | `ee5c79e5e05bfd04b422d32bf8f120bd20ee59e2` |
| `codex/recording-handoff` | `ae8a7245691e9416ef277fd78385f8f3f0c63df1` |
| `codex/platform-evidence-foundation` | `5831f550bd8298facd6d15fda73ab3de3f34b1c1` |
| `codex/local-review-queue` | `5100398c1694a877cce959584b7140ec3a0bbd83` |
| `codex/local-release-rollback` | `b72e0b0c5ad0cedfb45872bbe130bd535105c1f7` |
| `codex/partition-worker-recovery` | `606b5f681483d43377757331a4897eecb7426b4b` |
| `codex/stripe-sandbox-reconciliation` | `eb2270adf005f26540ce85a0f389fd73ad66e5a8` |
| `codex/platform-integration` | `4e0b3abfa0f9310e89e80c0ad4f437dfefcaba5e` |
