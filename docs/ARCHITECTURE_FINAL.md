# Architecture of the implemented platform

The [baseline](IMPLEMENTATION_BASELINE.md) describes the original system. The [traceability table](FEATURE_IMPLEMENTATION_TRACEABILITY.md) records the status of later requirements.

```mermaid
flowchart LR
    O[Omega and local workers] --> A[Saved run records]
    T[Tirion and independent replay] --> A
    W[Local partition workers] --> A
    S[SonarQube receipts] --> A
    P[Published qualification extract] --> V[Archive reconciliation]
    A --> C[Run verification and Git tree check]
    V --> DB[(Local SQLite evidence index)]
    C --> DB
    DB --> API[Read-only loopback search]
    API --> WB[Moth evidence search]
    A --> M[Run detail and Moth handover]
    E[Local review and rollback CLI] --> L[(Separate SQLite release store)]
    Pay[Stripe sandbox observations] --> SDB[(Local sandbox ledger)]
    SDB --> Oracle[Independent entitlement oracle]
```

`evidence_snapshots` holds a digest, run, revision, scope, observed time and indexed time. `evidence_nodes` stores allowlisted text and citations. `evidence_edges` stores validated links within each snapshot. `evidence_heads` selects the visible snapshot per run and scope. Each import validates the source before writing and uses one SQLite transaction for all index changes. Queries score exact terms and traverse related records with bounded fan-out. The index is a derived store. Original evidence and the release database stay independent.

The workbench keeps the existing per-run Moth report and dedicated fixture routes. The new search uses the separate durable index. Production identity, shared release orchestration, external graph storage and remote workers are tracked in the [remaining requirements](FEATURE_IMPLEMENTATION_TRACEABILITY.md).
