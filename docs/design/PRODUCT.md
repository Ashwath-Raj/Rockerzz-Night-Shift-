# Product

## Platform
ProofShift is a browser workbench for an engineer reviewing an autonomous reliability investigation after an overnight shift. It also supports a teammate observing a recovery drill on a phone.

## Stack
The workbench uses React and TypeScript on Vite. Its [typed demo records](../../src/data.ts) supply all seven views. The separate Node 24 engine runs the refund worker, independent oracle and local workflow checks.

## Users and purpose
A developer needs to identify the first incorrect business effect, understand whether a patch addresses it, and audit the work that survived a restart. The important distinction is between delivery identity and refund entitlement. A delayed acknowledgement can lead to two deliveries for one entitlement.

## Evidence on hand
The [refund demo](../../README.md#replay-the-refund-regression) and the browser example share a 1,000-cent capture, a 300-cent A and a 200-cent B. The incorrect ledger totals 800 cents and the corrected ledger totals 500. The browser groups the incident into eight records and selects `EV-06`. The engine emits individual events and detects the duplicate at zero-based index 8.

The [recorded recovery drill](../../runs/milestone/README.md) and [verification results](../history/STATE.md) are available separately. The workbench does not load those files or start agents. The [delivery plan](../history/PLAN.md) tracks remaining work on the evidence-backed handover.

## Operating constraints
Moth links back to the underlying records. A developer can record a local review preference. Merge, approval signing, activation, agent control and credential access remain outside this client. A local decision confers no authority. Follow [ADR 001](001-developer-controlled-evolution.md) for future integration.

## Product principles
Show the original and candidate at the same event. Label gaps in evidence. Use direct, addressable navigation, keyboard controls, readable text equivalents and user-controlled playback. Make the most frequent diagnostic task accessible in one screen.
