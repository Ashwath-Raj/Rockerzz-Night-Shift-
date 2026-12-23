# ADR 001 • Developer-controlled evolution

**Status** Local implementation available for configuration changes. The [local runbook](../LOCAL_EVOLUTION.md) covers signed decisions and transactional admission. The [implementation audit](../IMPLEMENTATION_AUDIT.md#adr-001) tracks the remaining production controls.

**Current implementation.** The [workbench review](INTERACTION_SPEC.md#routes-and-control-behavior) stores a temporary local preference. The [refund drill](../../runs/milestone/README.md) saved a candidate and local verification results. Neither action merges code, signs an approval or activates a release. The revision checks in the [delivery plan](../history/PLAN.md) concern reproducible execution.

## Decision

Developers control two separate decisions. A **merge** integrates a reviewed source change. **Activation** selects the exact operating release for a new shift. A merge grants no activation authority. An activation receipt grants no repository write authority. Only an authorized human developer can make either decision.

For example, a developer may merge the refund repair and reject the proposal to test lost acknowledgements earlier. The service retains its repair. The crew continues with its existing search strategy. Unrelated work proceeds while the proposal awaits review.

## 1. Integration and activation

| Stage | Required evidence | Result |
| --- | --- | --- |
| Application integration | Tirion candidate, independent checks and a passing SonarQube analysis for the PR head | A developer merges through the protected repository. Store a merge record with reviewer, repository, PR, reviewed head, resulting commit, tree, time and check references |
| Release assembly | Protected-branch integration record for every source input, verified merged tree, approved configuration baseline and explicit proposed changes | An immutable candidate with a unique proposal ID and a comparison against its parent |
| Operating approval | Successful isolated evaluation and final evidence for the sealed candidate | The developer accepts or rejects the exact release. Store a separate signed decision receipt |
| Activation | Valid decision, matching parent, current permissions and intact artifacts | The publisher advances the release and pins it to a new shift in one transaction |

A changed PR head invalidates its prior checks and review. After merge, resolve the actual protected-branch commit and tree. Run trusted checks and obtain the cloud verdict for that revision. A squash, rebase or merge commit gets its own evidence even when the tree matches the old PR. A different tree also requires review of the resulting change. Unmerged, unverifiable or superseded inputs cannot enter activation. Bind each source input to its own repository and revision when the target service and crew live separately.

Configuration-only changes reuse a verified merged base and add an explicit, versioned configuration delta. The complete configuration becomes approved with the release. Keep unactivated operating changes out of the running crew by loading only a released manifest at admission. A new build or branch update cannot silently replace it.

## 2. Frozen release and artifact identity

| Scope | Writer | Lifetime |
| --- | --- | --- |
| Observations, replay traces, status and audit events | Controller after origin and schema checks | Append-only records scoped by revision and run |
| Remaining budget, open tasks and frontier | Omega within approved limits | Current campaign, including recovery |
| Proposed edits and skill changes | Tirion in an isolated workspace on an Omega request | Review artifacts only |
| Candidate assembly and evaluation evidence | Trusted builder and isolated evaluator, respectively | Immutable, versioned objects |
| Released operating behavior | Publisher consuming a valid developer decision | Future admissions until superseded |
| Trust roots, reviewer list, approval policy, runner privileges and emergency restrictions | Protected developer administration | Independently enforced controls |

Moth can cite a new incident immediately. Only released examples may influence future planning prompts, search ranking or tool selection. Within a campaign, agents may respond to new evidence under the existing playbook. Persistent behavior changes always require a release.

### CandidateRelease

A proposal describes one testable hypothesis, its motivating evidence, affected roles, expected benefit, risks and resource delta. The typed bundle is the review unit. Show each component's prior and proposed values, including additions and removals. Every component carries a schema version, immutable version identifier and content digest. Explicitly mark inapplicable components.

| Component | Frozen identity |
| --- | --- |
| Release and source | Repository, environment, proposal and release IDs, parent release digest, merged source revisions, tree digests, merge records, build artifact and CI and Sonar evidence |
| Runtime and environment | Omega and Tirion versions, runner environment and configuration digest, container image or host runtime digest, dependency lockfile digests |
| Skills and workflow | Skill manifest, skill and handoff schema versions, contracts, agent graph, compiled plan format and routing rules |
| Tools and access | Tool registry, individual implementation versions and digests, capability delta, credential reference IDs and versions |
| Models and prompts | Model identities and revisions, generation settings, permitted fallback routes, prompt manifest and templates |
| Retrieval and memory | Retrieval policy and filters, approved corpus snapshot, embedding model revision, chunking configuration and index generation |
| Resources and recovery | External ceilings, internal allocation, deadlines, retry policy and rollback target |
| Evaluation | Evaluator and oracle versions and implementation digests, test dataset and holdout digests, split and evaluation protocol, acceptance criteria, evaluation ID and sealed result artifacts |

Use a versioned canonical serialization with deterministic field ordering, explicit defaults, stable units and defined list ordering. Reject duplicate keys, unresolved references and mutable aliases. Hash the complete manifest including the digest of each referenced object. Keep raw credentials, session tokens and private keys out of manifests, diffs, logs and receipts. A credential reference permits lookup only through the current authorization policy.

Avoid circular identity. First freeze the executable inputs and evaluation specification as a payload. The evaluator binds its report to that payload digest and the parent. Then seal the **release digest** over the canonical payload and the evaluation artifact references. Store the decision outside the bundle. Changing any component or result creates a different candidate and invalidates the prior approval.

At admission, record the release ID and digest with the shift, source revision and initial budgets. Recovery uses the same versions and restores consumed budgets. Hold when a dependency cannot be resolved or verified. Emergency restrictions always take precedence.

## 3. Isolated evaluation

1. **Freeze the comparison.** Reserve incident families for either discovery or evaluation. Keep every related trace, reduction and synthetic variant in the same partition. Before running, pin the holdout, baseline, criteria, trial plan and resource limits. A changed holdout gets a new version, digest and evaluation identity. Rerun both sides.
2. **Protect the holdout.** Only the evaluation harness reads protected cases and labels. Exclude them from agent workspaces, retrieval, prompts, caches, logs and developer feedback sent back to authors. Run candidates with only the input needed for the current trial, isolated scratch state and no external writes. Deny and audit attempted access. Expose detailed failures to authorized reviewers through a separate view.
3. **Limit repeated submissions.** Proposed initial cap of three distinct candidate evaluations per improvement family and holdout generation. Reserve each slot durably before execution. Count failed submissions. Changing the proposal ID or branch cannot reset the budget. Recover retries against the same evaluation ID and reuse completed trials. On exhaustion, hold further submissions pending developer review and a fresh protected evaluation set.
4. **Compare fairly.** Use identical inputs and the same external ceilings for time, tokens, compute, tool calls and cost. Allow each strategy to allocate those resources differently. For stochastic work, start with five paired trials per case using common seeds where supported. Preserve trial settings, variation and failures. A deterministic replay requires a reproducible witness.
5. **Decide eligibility.** Preserve per-case wins, losses, ties, regressions, raw costs and uncertainty, grouped by independent family. Hold on a lost mandatory case, isolation failure, exhausted evaluation resources, insufficient evidence or failure to meet the declared objective. Require independent replay and the merged revision's cloud verdict for code. A pass only makes the sealed candidate eligible for review.

## 4. Human decision and signed receipt

The developer inspects the exact bundle, change summary, capability delta, evidence, counterexamples, costs and rollback target. The protected review service authenticates the human, verifies current allowlist membership for the repository and environment, and requires an explicit approve or reject action bound to the displayed candidate. A revision request creates a new proposal revision.

**The review service signs the receipt** using a dedicated decision-signing key isolated from agents, the publisher and generic service accounts. The signature attests to the authenticated human decision. The publisher accepts only this receipt type, an authorized signing key and a valid human authentication context. Chat messages, CI status, service-account assertions and elapsed time confer no approval.

The immutable signed fields include the receipt type and schema version, unique decision ID, authenticated human identity, authentication method and time, repository, environment, proposal ID, parent release digest, candidate release digest, evaluation artifact digest, approve or reject outcome, issue and expiry times, signing key ID and authorization generation. Retain rejected decisions and reasons. A rejection or revocation invalidates any pending approval for the same proposal. Reconsideration requires a fresh submission and decision.

## 5. Atomic activation and recovery

**Activation occurs at the next new shift's admission.** Approval queues a candidate for that boundary. It does not advance the release pointer. A resumed shift keeps its original release. A blocked candidate leaves the last eligible release available for a new admission, subject to emergency controls.

1. Stage all content-addressed artifacts in immutable storage before publication. Verify digests and durability, and pin referenced objects against deletion. Missing or changed data blocks activation. The artifact store lies outside the release database transaction.
2. Look up the decision ID. For an identical committed request return its original publication receipt. Reject a conflicting reuse. For new work verify the decision signature, human approval, current authority, expiry, revocation, repository, environment, parent, candidate, evidence, integrated source, applicable gates and exact bytes.
3. Within one release database transaction, serialize against reviewer revocation and emergency controls. Recheck decision validity, current authorization generation and restrictions. Compare-and-swap the repository and environment's current release from the reviewed parent to the candidate. Require exactly one matching row. Consume the decision under a unique decision ID constraint, record the publication receipt and audit event, and pin the new shift to the release. Enforce unique admission per shift ID. Commit all changes together or roll back all of them.
4. If concurrent requests race, reread the winner's receipt after a conflict. Return it for an identical decision. A different candidate with a stale parent requires a new comparison and approval. A crash before commit leaves the decision unconsumed. A crash after commit recovers the stored receipt without republishing.
5. Reconcile staged objects against committed references. Reclaim only unreferenced, unleased objects after a grace period. Hold affected work if a committed artifact becomes inaccessible. Deliver optional notifications from a committed outbox with deduplication by publication ID.

Observe the first new shift against the approved limits. A rollback follows the same protocol as a new release referencing prior content, with monotonically increasing release versions.

```mermaid
stateDiagram-v2
    [*] --> Proposed
    Proposed --> Frozen : merged source verified
    Frozen --> Shadow : evaluation slot reserved
    Shadow --> Held : failed or inconclusive
    Shadow --> AwaitingReview : bundle sealed
    AwaitingReview --> Rejected : developer rejects
    AwaitingReview --> Approved : service records developer approval
    AwaitingReview --> Stale : bundle changes
    Approved --> Stale : changed parent, expiry or revocation
    Approved --> Active : atomic new shift admission
    Active --> Paused : emergency restriction
```

## 6. Emergency controls

A protected administrative path lets an authorized developer immediately pause campaigns, revoke a tool credential, disable a worker, block external writes or invalidate pending decisions. Record actor, scope, reason, effective time and a new control generation. These operations tighten authority independently of the pinned release and require no candidate build.

Check the live restrictions at admission, dispatch, lease renewal, credential use, external write and recovery. Fence outdated workers, cancel affected work where possible and deny new affected actions if current policy cannot be checked. Reconcile external calls already accepted by a provider before any retry. Persist the stop across restart. Only an authorized administrator can clear it, within existing release permissions. Expanding behavior requires a reviewed release.

## 7. Acceptance tests

These are planned tests. Each should capture the inputs, expected transition, observed release pointer, audit records and external effect counts.

| Scenario | Required result |
| --- | --- |
| Merge a patch and leave activation pending or reject it | Separate merge record exists. Current operating release stays pinned |
| Change a PR head or squash, rebase or merge to a new commit | Old checks cannot qualify the new SHA. Reverify the final tree and revision |
| Submit a release with an unmerged revision or mismatched tree | Block approval and activation. The publisher cannot merge |
| Change one byte, parent, environment or evaluation artifact | Old decision cannot publish the new bundle |
| Independently change evaluator, oracle, registry, tool implementation, embedding model or index generation | Each variant invalidates the candidate identity and requires fresh evaluation and approval |
| Author requests holdout data or a related trace crosses partitions | Deny and audit access. Reject a contaminated comparison |
| Resubmit under a new ID after the evaluation cap or change the holdout | Enforce the family cap. New holdout requires new evaluation identity and paired baseline |
| Reallocate an equal external budget or lose one mandatory case despite average gains | Allow reallocation. Preserve variation and block the regressing candidate |
| Present a fake chat approval, bot identity, generic service signature, missing signature, unrelated key, rejection or expired receipt | Deny activation and audit the reason |
| Revoke reviewer access or invalidate a decision after approval and before admission | Reject activation, including after recovery |
| Race reviewer revocation and publication | Serialize decisions. A revocation committed first blocks publication |
| Submit one decision concurrently, then race different decisions for one parent | One advancement and audit event per winning parent. Identical callers recover the same receipt |
| Kill publisher before commit, including after artifact staging | Zero partial advancements. Retry safely and reconcile abandoned artifacts |
| Kill publisher after commit before acknowledgment | Recover original receipt and shift pin. No duplicate release |
| Remove or corrupt a staged artifact | Block admission of the candidate and flag the missing evidence |
| Pause a running campaign, revoke a credential, disable a worker or block writes | Block every further affected operation across restart and reconcile in-flight calls |
| Resume an old shift after activation and admit a fresh shift | Old shift retains its pin and live restrictions. New shift uses the activated release |
| Promote an unapproved observation or leave proposals pending overnight | Planning memory and tool selection stay within the approved release. Unrelated work reaches handover |

## Consequences and delivery order

Group duplicate proposals by component and change. Show raw outcomes and costs alongside ranking. Preserve rejected proposals and require new evidence before repeating them. The additional custody and evaluation work buys a reviewable boundary between overnight investigation and persistent authority.

Prioritize the frozen manifest, immutable artifacts, isolated evaluation, authenticated decisions, atomic admission and crash reconciliation. Exercise bypass and emergency tests at each boundary before expanding the registry, search strategies or workbench.
